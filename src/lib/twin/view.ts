import { useMemo } from "react";
import {
  assetStatus,
  history,
  predict,
  type AssetStatus,
  type Prediction,
  type Risk,
} from "./engine";
import { useNow, useTwinState } from "./store";
import {
  DAY,
  HOUR,
  type Asset,
  type Batch,
  type Category,
  type Site,
  type TwinState,
  CATEGORIES,
} from "./types";

export interface AssetView extends Asset {
  site?: Site;
  status: AssetStatus;
  nextInspection?: Asset["inspections"][number];
}

export interface BatchView extends Batch {
  asset?: Asset;
  site?: Site;
  p: Prediction;
}

export interface SiteView extends Site {
  assets: AssetView[];
  batches: BatchView[];
  valueAtRisk: number;
  highRisk: number;
  worstHealth: AssetStatus["health"] | "No assets";
}

export interface Alert {
  id: string;
  severity: "high" | "medium";
  title: string;
  detail: string;
  to: "/assets" | "/inventory" | "/fefo";
  search: { id: string };
}

export interface TwinView {
  now: number;
  state: TwinState;
  sites: SiteView[];
  assets: AssetView[];
  batches: BatchView[];
  alerts: Alert[];
  kpis: {
    sites: number;
    assets: number;
    assetsHealthy: number;
    units: number;
    skus: number;
    highRisk: number;
    mediumRisk: number;
    expired: number;
    valueAtRisk: number;
    saved30d: number;
    waste30d: number;
    hiddenRisk: number;
    avgScore: number;
    tempCompliance7d: number | null;
    checkPassRate30d: number | null;
    auditReadiness: number | null;
    operationalReadiness: number | null;
    complianceScore: number | null;
    actionsToday: number;
    readings24h: number;
    assetsNoData: number;
  };
  byRisk: Record<Risk, number>;
  byCategory: { category: Category; units: number; valueAtRisk: number; avgScore: number }[];
  dailyTrend: {
    day: string;
    excursionHours: number;
    actions: number;
    tempCompliance: number | null;
  }[];
}

const riskOrder: Record<Risk, number> = { Expired: 0, High: 1, Medium: 2, Low: 3 };
export const sortByUrgency = (a: BatchView, b: BatchView) =>
  riskOrder[a.p.risk] - riskOrder[b.p.risk] ||
  a.p.effectiveRemainingDays - b.p.effectiveRemainingDays;

function derive(state: TwinState, now: number): TwinView {
  const siteById = new Map(state.sites.map((s) => [s.id, s]));
  const assets: AssetView[] = state.assets.map((a) => ({
    ...a,
    site: siteById.get(a.siteId),
    status: assetStatus(a, state.readings[a.id] ?? [], now),
    nextInspection: a.inspections
      .filter((i) => i.status === "Scheduled")
      .sort((x, y) => x.scheduledFor - y.scheduledFor)[0],
  }));
  const assetById = new Map(assets.map((a) => [a.id, a]));

  const batches: BatchView[] = state.batches
    .map((b) => {
      const asset = assetById.get(b.assetId);
      return { ...b, asset, site: asset?.site, p: predict(b, state.readings[b.assetId], now) };
    })
    .sort(sortByUrgency);

  const sites: SiteView[] = state.sites.map((s) => {
    const sa = assets.filter((a) => a.siteId === s.id);
    const sb = batches.filter((b) => b.site?.id === s.id);
    const worst = sa.some((a) => a.status.health === "Attention Required")
      ? "Attention Required"
      : sa.some((a) => a.status.health === "Warning")
        ? "Warning"
        : sa.some((a) => a.status.health === "No Data")
          ? "No Data"
          : sa.length
            ? "Healthy"
            : "No assets";
    return {
      ...s,
      assets: sa,
      batches: sb,
      valueAtRisk: sb.reduce((t, b) => t + b.p.valueAtRisk, 0),
      highRisk: sb.filter((b) => b.p.risk === "High" || b.p.risk === "Expired").length,
      worstHealth: worst,
    };
  });

  const byRisk: Record<Risk, number> = { Low: 0, Medium: 0, High: 0, Expired: 0 };
  for (const b of batches) byRisk[b.p.risk]++;

  const byCategory = CATEGORIES.map((category) => {
    const cb = batches.filter((b) => b.category === category);
    return {
      category,
      units: cb.reduce((t, b) => t + b.quantity, 0),
      valueAtRisk: Math.round(cb.reduce((t, b) => t + b.p.valueAtRisk, 0)),
      avgScore: cb.length ? Math.round(cb.reduce((t, b) => t + b.p.score, 0) / cb.length) : 0,
    };
  });

  // 7-day daily trend from logged readings + the activity log.
  const dailyTrend: TwinView["dailyTrend"] = [];
  const weekHist = state.assets.map((a) => ({
    a,
    h: history(state.readings[a.id] ?? [], now, 24 * 7),
  }));
  let inRange = 0;
  let total = 0;
  for (let d = 6; d >= 0; d--) {
    const from = now - (d + 1) * DAY;
    const to = now - d * DAY;
    let exc = 0;
    let n = 0;
    for (const { a, h } of weekHist) {
      for (const r of h) {
        if (r.t <= from || r.t > to || r.temp === null) continue;
        n++;
        if (r.temp > a.maxTemp || r.temp < a.minTemp) exc++;
      }
    }
    inRange += n - exc;
    total += n;
    const actions =
      state.activity.filter((e) => e.type === "fefo" && e.at > from && e.at <= to).length +
      state.ledger.filter((l) => l.kind === "saved" && l.at > from && l.at <= to).length;
    dailyTrend.push({
      day: new Date(to).toLocaleDateString("en-GB", { weekday: "short" }),
      excursionHours: exc,
      actions,
      tempCompliance: n ? Math.round(((n - exc) / n) * 1000) / 10 : null,
    });
  }

  const thirtyDaysAgo = now - 30 * DAY;
  const recentChecks = state.checks.filter((c) => c.at >= thirtyDaysAgo);
  const tempCompliance7d = total ? Math.round((inRange / total) * 1000) / 10 : null;
  const checkPassRate30d = recentChecks.length
    ? Math.round(
        (recentChecks.filter((c) => c.result === "Pass").length / recentChecks.length) * 1000,
      ) / 10
    : null;
  const auditReadiness = state.sites.length
    ? Math.round(
        (state.sites.filter((s) =>
          state.checks.some((c) => c.siteId === s.id && c.at >= now - 7 * DAY),
        ).length /
          state.sites.length) *
          100,
      )
    : null;
  const monitored = assets.filter((a) => a.status.health !== "No Data");
  const operationalReadiness = monitored.length
    ? Math.round(
        (monitored.filter((a) => a.status.health !== "Attention Required").length /
          monitored.length) *
          100,
      )
    : null;
  // Weighted score over whichever components have data.
  const parts: [number | null, number][] = [
    [tempCompliance7d, 0.4],
    [checkPassRate30d, 0.3],
    [auditReadiness, 0.15],
    [operationalReadiness, 0.15],
  ];
  const known = parts.filter((x): x is [number, number] => x[0] !== null);
  const weight = known.reduce((t, [, w]) => t + w, 0);
  const complianceScore = weight
    ? Math.round((known.reduce((t, [v, w]) => t + v * w, 0) / weight) * 10) / 10
    : null;

  const alerts: Alert[] = [];
  for (const a of assets) {
    if (a.status.health === "Healthy") continue;
    const noData = a.status.health === "No Data";
    alerts.push({
      id: `asset-${a.id}`,
      severity: a.status.health === "Attention Required" ? "high" : "medium",
      title: noData
        ? `No recent temperature for ${a.name}`
        : `${a.name} at ${a.status.currentTemp}°C`,
      detail: noData
        ? `${a.site?.name ?? ""} · ${a.status.lastReadingAt ? `last reading ${timeAgo(a.status.lastReadingAt, now)}` : "never logged"} · log a reading or import a CSV`
        : `${a.site?.name ?? ""} · safe range ${a.minTemp}°C to ${a.maxTemp}°C · ${a.status.excursionHours24}h out of range today`,
      to: "/assets",
      search: { id: a.id },
    });
  }
  for (const b of batches) {
    if (b.p.risk === "Expired" || b.p.risk === "High") {
      alerts.push({
        id: `batch-${b.id}`,
        severity: "high",
        title: `${b.product}: ${b.p.action}`,
        detail: `${b.site?.name ?? ""} · ${b.p.reason}`,
        to: "/fefo",
        search: { id: b.id },
      });
    }
  }
  for (const a of assets) {
    const due = a.nextInspection;
    if (due && due.scheduledFor < now) {
      alerts.push({
        id: `insp-${due.id}`,
        severity: "medium",
        title: `Inspection overdue: ${a.name}`,
        detail: `${a.site?.name ?? ""} · was due ${new Date(due.scheduledFor).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}`,
        to: "/assets",
        search: { id: a.id },
      });
    }
  }
  alerts.sort((x, y) => (x.severity === y.severity ? 0 : x.severity === "high" ? -1 : 1));

  const startOfToday = new Date(now).setHours(0, 0, 0, 0);
  const sum = (kind: "saved" | "waste") =>
    Math.round(
      state.ledger
        .filter((l) => l.kind === kind && l.at >= thirtyDaysAgo)
        .reduce((t, l) => t + l.amount, 0) * 100,
    ) / 100;

  return {
    now,
    state,
    sites,
    assets,
    batches,
    alerts,
    byRisk,
    byCategory,
    dailyTrend,
    kpis: {
      sites: state.sites.length,
      assets: assets.length,
      assetsHealthy: assets.filter((a) => a.status.health === "Healthy").length,
      units: batches.reduce((t, b) => t + b.quantity, 0),
      skus: new Set(batches.map((b) => b.product)).size,
      highRisk: byRisk.High + byRisk.Expired,
      mediumRisk: byRisk.Medium,
      expired: byRisk.Expired,
      valueAtRisk: Math.round(batches.reduce((t, b) => t + b.p.valueAtRisk, 0) * 100) / 100,
      saved30d: sum("saved"),
      waste30d: sum("waste"),
      hiddenRisk: batches.filter((b) => b.p.hiddenRisk && b.p.risk !== "Expired").length,
      avgScore: batches.length
        ? Math.round(batches.reduce((t, b) => t + b.p.score, 0) / batches.length)
        : 0,
      tempCompliance7d,
      checkPassRate30d,
      auditReadiness,
      operationalReadiness,
      complianceScore,
      actionsToday: state.activity.filter((e) => e.type === "fefo" && e.at >= startOfToday).length,
      readings24h: assets.reduce((t, a) => t + a.status.readings24h, 0),
      assetsNoData: assets.length - monitored.length,
    },
  };
}

let cache: { state: TwinState; now: number; view: TwinView } | null = null;

/** The whole derived twin: assets with live status, batches with predictions, KPIs and alerts. */
export function useTwin(): TwinView {
  const state = useTwinState();
  const now = useNow();
  return useMemo(() => {
    if (cache && cache.state === state && cache.now === now) return cache.view;
    const view = derive(state, now);
    cache = { state, now, view };
    return view;
  }, [state, now]);
}

export const gbp = (n: number, digits = 0) =>
  n.toLocaleString("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

export const fmtDate = (t: number) =>
  new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const fmtDateTime = (t: number) =>
  new Date(t).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export function timeAgo(t: number, now = Date.now()) {
  const s = Math.round((now - t) / 1000);
  if (s < -120) {
    const h = Math.round(-s / 3600);
    return h < 1 ? "in <1h" : h < 48 ? `in ${h}h` : `in ${Math.round(h / 24)}d`;
  }
  if (s < 60) return "just now"; // includes small clock skew between devices
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

export { HOUR, DAY };

/** Percentage for display; "—" when there is no data to compute it from. */
export const pct = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : `${n}%`;

/** Value for <input type="datetime-local"> in the user's timezone. */
export function toLocalInput(t: number) {
  const d = new Date(t - new Date(t).getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}
