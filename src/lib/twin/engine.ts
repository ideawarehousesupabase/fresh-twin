/**
 * FreshTwin shelf-life engine.
 *
 * Every product batch gets a "digital twin": we replay the temperature history of the
 * asset it sits in and integrate how fast it has been spoiling. Chilled food uses the
 * Ratkowsky square-root model from predictive microbiology:
 *
 *     relative spoilage rate = ((T - Tmin) / (Tref - Tmin))^2
 *
 * so a product labelled with L days of life at Tref consumes 1/L of its life per day at
 * Tref, faster when warmer and slower when colder. Frozen food uses an exponential (Q10)
 * model with a steep penalty if it thaws.
 *
 * From that we predict when the batch will actually spoil, compare it with the printed
 * label date (the "Shelf-Life Gap"), estimate how many units will be left unsold, and
 * choose the next rotation action.
 */
import {
  DAY,
  HOUR,
  type Asset,
  type AssetType,
  type Batch,
  type Category,
  type Reading,
} from "./types";

export type { Reading };

export interface CategoryProfile {
  /** Temperature the label life assumes (°C). */
  refTemp: number;
  /** Theoretical minimum growth temperature (°C) for the square-root model. */
  tMin: number;
  /** Safe storage range used for compliance (°C). */
  safeMin: number;
  safeMax: number;
  frozen: boolean;
  defaultLifeDays: number;
}

export const CATEGORY_PROFILES: Record<Category, CategoryProfile> = {
  Dairy: { refTemp: 4, tMin: -5, safeMin: 0, safeMax: 5, frozen: false, defaultLifeDays: 10 },
  Meat: { refTemp: 4, tMin: -4, safeMin: 0, safeMax: 4, frozen: false, defaultLifeDays: 7 },
  Produce: { refTemp: 5, tMin: -2, safeMin: 1, safeMax: 8, frozen: false, defaultLifeDays: 6 },
  Deli: { refTemp: 4, tMin: -4, safeMin: 0, safeMax: 5, frozen: false, defaultLifeDays: 14 },
  "Frozen Foods": {
    refTemp: -18,
    tMin: -40,
    safeMin: -25,
    safeMax: -15,
    frozen: true,
    defaultLifeDays: 365,
  },
};

export const ASSET_DEFAULTS: Record<
  AssetType,
  { setpoint: number; minTemp: number; maxTemp: number }
> = {
  "Cold Storage": { setpoint: 2, minTemp: 0, maxTemp: 5 },
  "Display Cabinet": { setpoint: 3, minTemp: 0, maxTemp: 5 },
  "Refrigeration Unit": { setpoint: 2.5, minTemp: 0, maxTemp: 5 },
  "Freezer Unit": { setpoint: -18, minTemp: -25, maxTemp: -15 },
};

export function isCompatible(category: Category, assetType: AssetType) {
  return CATEGORY_PROFILES[category].frozen === (assetType === "Freezer Unit");
}

/** Spoilage rate relative to the label's reference temperature (1 = nominal). */
export function spoilageRate(category: Category, temp: number): number {
  const p = CATEGORY_PROFILES[category];
  if (p.frozen) {
    if (temp > -5) return 40; // thawed: behaves like chilled food burning through frozen life
    return Math.max(0.5, Math.pow(2, (temp - p.refTemp) / 10));
  }
  const x = Math.max(0, temp - p.tMin) / (p.refTemp - p.tMin);
  return Math.max(0.25, x * x);
}

// ---------- Temperature series from logged readings ------------------------------------
// Readings come from manual logs or CSV imports (data-logger exports). Between two readings
// up to READING_VALID_MS apart we interpolate; otherwise a reading is held for that long.
// Outside that we have no data, and the engine falls back to the label's assumption.

export const READING_VALID_MS = 12 * HOUR;

/** Index of the last reading at or before t, or -1. Series must be sorted by time. */
function lastAtOrBefore(series: Reading[], t: number) {
  let lo = 0;
  let hi = series.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (series[mid].t <= t) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
}

/** Best estimate of an asset's temperature at time t, or undefined if there is no data. */
export function tempAt(series: Reading[], t: number): number | undefined {
  const i = lastAtOrBefore(series, t);
  const prev = i >= 0 ? series[i] : undefined;
  const next = series[i + 1];
  if (prev && next && next.t - prev.t <= READING_VALID_MS) {
    const f = (t - prev.t) / Math.max(1, next.t - prev.t);
    return Math.round((prev.temp + (next.temp - prev.temp) * f) * 10) / 10;
  }
  if (prev && t - prev.t <= READING_VALID_MS) return prev.temp;
  return undefined;
}

export interface HistoryPoint {
  t: number;
  temp: number | null;
}

export function history(
  series: Reading[],
  now: number,
  hours: number,
  stepHours = 1,
): HistoryPoint[] {
  const out: HistoryPoint[] = [];
  const end = Math.floor(now / HOUR) * HOUR;
  for (let t = end - hours * HOUR; t <= end; t += stepHours * HOUR)
    out.push({ t, temp: tempAt(series, t) ?? null });
  return out;
}

export type Health = "Healthy" | "Warning" | "Attention Required" | "No Data";

export interface AssetStatus {
  /** Latest logged temperature, if any. */
  currentTemp?: number;
  lastReadingAt?: number;
  health: Health;
  excursionHours24: number;
  excursionHours7d: number;
  /** Share of covered hours in range over 7 days; undefined if no data at all. */
  inRangePct7d?: number;
  /** Share of the last 7 days covered by readings. */
  coveragePct7d: number;
  readings24h: number;
}

export function assetStatus(asset: Asset, series: Reading[], now: number): AssetStatus {
  const last = series[lastAtOrBefore(series, now)];
  const week = history(series, now, 24 * 7);
  const covered = week.filter((r) => r.temp !== null);
  const out = (r: HistoryPoint) =>
    r.temp !== null && (r.temp > asset.maxTemp || r.temp < asset.minTemp);
  const excursionHours24 = week.slice(-24).filter(out).length;
  const excursionHours7d = week.filter(out).length;
  const readings24h = series.filter((r) => r.t > now - DAY && r.t <= now).length;

  let health: Health = "No Data";
  if (last && now - last.t <= READING_VALID_MS) {
    const over = Math.max(last.temp - asset.maxTemp, asset.minTemp - last.temp);
    health = "Healthy";
    if (over > 1.5 || excursionHours24 >= 6) health = "Attention Required";
    else if (over > 0 || excursionHours24 >= 2) health = "Warning";
  }
  return {
    currentTemp: last?.temp,
    lastReadingAt: last?.t,
    health,
    excursionHours24,
    excursionHours7d,
    inRangePct7d: covered.length
      ? Math.round(((covered.length - excursionHours7d) / covered.length) * 1000) / 10
      : undefined,
    coveragePct7d: Math.round((covered.length / week.length) * 100),
    readings24h,
  };
}

// ---------- Batch prediction -------------------------------------------------------------

export type Risk = "Low" | "Medium" | "High" | "Expired";

export type Action =
  | "Remove From Sale"
  | "Immediate Review"
  | "Discount & Sell Today"
  | "Move To Front"
  | "Donate Surplus"
  | "Prioritize Rotation"
  | "Continue Monitoring";

export interface Prediction {
  labelLifeDays: number;
  consumedFraction: number;
  currentRate: number;
  /** Days until the label date. */
  labelRemainingDays: number;
  /** Days until predicted spoilage given current conditions. */
  predictedRemainingDays: number;
  /** What actually limits sale: the earlier of label and predicted spoilage. */
  effectiveRemainingDays: number;
  predictedExpiry: number;
  /** label − predicted. Positive = will spoil before the printed date. */
  gapDays: number;
  /** Gap is big enough to matter (≥ 12h and ≥ 15% of label life): the label date can't be trusted. */
  hiddenRisk: boolean;
  effectiveDailySales: number;
  unsoldAtExpiry: number;
  valueAtRisk: number;
  score: number;
  risk: Risk;
  action: Action;
  /** Short human-readable reason for the action. */
  reason: string;
  /** Share of this batch's storage time covered by temperature readings (0–1). */
  coverage: number;
}

/** Readings older than this are not replayed; earlier storage is assumed nominal. */
const HISTORY_WINDOW = 30 * DAY;

export function effectiveDailySales(b: Batch) {
  return b.dailySales * (b.movedToFront ? 1.4 : 1) * (b.discounted ? 2.2 : 1);
}

export function predict(batch: Batch, series: Reading[] | undefined, now: number): Prediction {
  const L = Math.max(0.5, (batch.labelExpiry - batch.receivedAt) / DAY);
  const temps = series ?? [];

  // Integrate consumed life hour by hour. Hours without a reading use the label's own
  // assumption (rate 1), so missing data never invents risk.
  let consumedDays = 0;
  const windowStart = Math.max(batch.receivedAt, now - HISTORY_WINDOW);
  consumedDays += Math.max(0, windowStart - batch.receivedAt) / DAY;
  let recentRateSum = 0;
  let recentRateN = 0;
  let knownHours = 0;
  let totalHours = 0;
  for (let t = windowStart; t < now; t += HOUR) {
    const dt = Math.min(HOUR, now - t);
    const temp = tempAt(temps, t + dt / 2);
    const r = temp === undefined ? 1 : spoilageRate(batch.category, temp);
    consumedDays += (r * dt) / DAY;
    totalHours += dt / HOUR;
    if (temp !== undefined) knownHours += dt / HOUR;
    if (temp !== undefined && now - t <= 6 * HOUR) {
      recentRateSum += r;
      recentRateN++;
    }
  }
  // Project forward at recent conditions; with no recent data, assume label conditions.
  const currentRate = recentRateN ? recentRateSum / recentRateN : 1;
  const coverage = totalHours ? knownHours / totalHours : 0;

  const consumedFraction = consumedDays / L;
  const labelRemainingDays = (batch.labelExpiry - now) / DAY;
  const predictedRemainingDays = ((1 - consumedFraction) * L) / currentRate;
  const effectiveRemainingDays = Math.min(labelRemainingDays, predictedRemainingDays);
  const gapDays = labelRemainingDays - predictedRemainingDays;
  const hiddenRisk = gapDays >= Math.max(0.5, 0.15 * L);

  const sales = effectiveDailySales(batch);
  const sellable = Math.max(0, effectiveRemainingDays) * sales;
  const unsoldAtExpiry = Math.max(0, Math.round(batch.quantity - sellable));
  const valueAtRisk = Math.round(unsoldAtExpiry * batch.unitPrice * 100) / 100;

  // Score: 50% freshness left, 50% chance of selling through, minus temperature-abuse penalty.
  const freshness = Math.min(1, Math.max(0, effectiveRemainingDays / L));
  const daysToSell = batch.quantity / Math.max(0.1, sales);
  const sellThrough = Math.min(1, Math.max(0, effectiveRemainingDays) / Math.max(0.1, daysToSell));
  const abusePenalty =
    batch.reviewedAt || !hiddenRisk ? 0 : Math.min(40, 80 * Math.max(0, gapDays / L));
  let score = Math.round(100 * (0.5 * Math.sqrt(freshness) + 0.5 * sellThrough) - abusePenalty);
  score = Math.max(0, Math.min(100, score));

  let risk: Risk;
  if (effectiveRemainingDays <= 0) {
    risk = "Expired";
    score = 0;
  } else if (score < 60 || effectiveRemainingDays < 1) risk = "High";
  else if (score < 80 || effectiveRemainingDays < 3) risk = "Medium";
  else risk = "Low";

  let action: Action;
  let reason: string;
  if (risk === "Expired") {
    action = "Remove From Sale";
    reason =
      labelRemainingDays <= 0
        ? "Past its label date."
        : "Predicted spoiled after temperature abuse.";
  } else if (hiddenRisk && !batch.reviewedAt) {
    action = "Immediate Review";
    reason = `Temperature abuse: predicted to spoil ${fmtDays(gapDays)} before its label date.`;
  } else if (unsoldAtExpiry > 0 && effectiveRemainingDays <= 2 && !batch.discounted) {
    action = "Discount & Sell Today";
    reason = `${unsoldAtExpiry} units won't sell at the current rate before expiry.`;
  } else if (unsoldAtExpiry > 0 && !batch.movedToFront) {
    action = "Move To Front";
    reason = `${unsoldAtExpiry} units at risk; front-of-shelf placement lifts sell-through.`;
  } else if (unsoldAtExpiry > 0 && !batch.discounted) {
    action = "Discount & Sell Today";
    reason = `Still ${unsoldAtExpiry} units over forecast after moving to front.`;
  } else if (unsoldAtExpiry > 0 && effectiveRemainingDays <= 1) {
    action = "Donate Surplus";
    reason = `${unsoldAtExpiry} units will remain; redistribute before expiry.`;
  } else if (risk !== "Low") {
    action = "Prioritize Rotation";
    reason = "Sell ahead of newer stock of the same product.";
  } else {
    action = "Continue Monitoring";
    reason = "On track to sell through fresh.";
  }

  return {
    labelLifeDays: L,
    consumedFraction,
    currentRate,
    labelRemainingDays,
    predictedRemainingDays,
    effectiveRemainingDays,
    predictedExpiry: now + effectiveRemainingDays * DAY,
    gapDays,
    hiddenRisk,
    effectiveDailySales: sales,
    unsoldAtExpiry,
    valueAtRisk,
    score,
    risk,
    action,
    reason,
    coverage,
  };
}

/** What-if: how much label life is left after `hours` at `temp`, then stored at the label temperature. */
export function simulateExposure(
  category: Category,
  lifeDays: number,
  temp: number,
  hours: number,
) {
  const rate = spoilageRate(category, temp);
  const consumed = (rate * hours) / 24;
  const remaining = Math.max(0, lifeDays - consumed);
  const nominalRemaining = Math.max(0, lifeDays - hours / 24);
  return {
    rate,
    consumedDays: consumed,
    remainingDays: remaining,
    lostDays: nominalRemaining - remaining,
  };
}

export function fmtDays(d: number) {
  const a = Math.abs(d);
  if (a < 1) return `${Math.max(1, Math.round(a * 24))}h`;
  return `${a < 10 ? a.toFixed(1) : Math.round(a)}d`;
}
