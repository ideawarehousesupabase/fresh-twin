/**
 * CSV import: column specs, header matching, and row validation against the live workspace.
 * Every row is checked before anything is written; only valid rows are imported.
 */
import { parseCsv } from "@/lib/csv";
import { ASSET_DEFAULTS, isCompatible } from "./engine";
import {
  ASSET_TYPES,
  CATEGORIES,
  CHECK_RESULTS,
  CHECK_TYPES,
  DAY,
  SITE_STATUSES,
  SITE_TYPES,
  type TwinState,
} from "./types";
import type { NewAsset, NewBatch, NewCheck, NewReading, NewSite } from "./store";

export type ImportKind = "sites" | "assets" | "batches" | "readings" | "checks";

interface Column {
  key: string;
  required: boolean;
  aliases: string[];
  help: string;
}

export interface ImportSpec {
  kind: ImportKind;
  label: string;
  description: string;
  columns: Column[];
}

const col = (key: string, required: boolean, help: string, aliases: string[] = []): Column => ({
  key,
  required,
  help,
  aliases,
});

export const SPECS: Record<ImportKind, ImportSpec> = {
  sites: {
    kind: "sites",
    label: "Sites",
    description: "Stores, warehouses and kitchens. Import these first.",
    columns: [
      col("name", true, "Unique site name", ["site", "site_name", "store", "store_name"]),
      col("type", true, SITE_TYPES.join(" / "), ["site_type"]),
      col("location", true, "Address or town", ["address", "city", "town"]),
      col("status", false, `${SITE_STATUSES.join(" / ")} (default Operational)`),
    ],
  },
  assets: {
    kind: "assets",
    label: "Assets",
    description: "Fridges, freezers, cabinets and cold rooms, each at an existing site.",
    columns: [
      col("name", true, "Unique name within its site", [
        "asset",
        "asset_name",
        "unit",
        "unit_name",
      ]),
      col("type", true, ASSET_TYPES.join(" / "), ["asset_type", "unit_type"]),
      col("site", true, "Existing site name", ["site_name", "store"]),
      col("setpoint", false, "°C (defaults by type)", ["setpoint_c", "target", "target_temp"]),
      col("min_temp", false, "°C (defaults by type)", ["min", "min_temp_c", "minimum"]),
      col("max_temp", false, "°C (defaults by type)", ["max", "max_temp_c", "maximum"]),
    ],
  },
  batches: {
    kind: "batches",
    label: "Stock",
    description: "Batches of perishable product received into an asset.",
    columns: [
      col("product", true, "Product name", ["product_name", "item", "item_name", "description"]),
      col("category", true, CATEGORIES.join(" / "), ["product_category"]),
      col("asset", true, "Existing asset name", ["asset_name", "stored_in", "unit"]),
      col("site", false, "Site name, if asset names repeat across sites", ["site_name", "store"]),
      col("quantity", true, "Units on hand", ["qty", "units", "quantity_units"]),
      col("unit_price", true, "Price per unit (£)", ["price", "unit_cost", "price_per_unit"]),
      col("daily_sales", true, "Expected units sold per day", [
        "sales_per_day",
        "avg_daily_sales",
        "rate_of_sale",
      ]),
      col("received_date", false, "Defaults to now", [
        "received",
        "received_at",
        "delivery_date",
        "delivered",
      ]),
      col("label_expiry", true, "Use-by / best-before date", [
        "expiry",
        "expiry_date",
        "use_by",
        "best_before",
        "label_date",
      ]),
    ],
  },
  readings: {
    kind: "readings",
    label: "Temperature readings",
    description:
      "Data-logger exports or daily check sheets. Re-importing the same file adds nothing twice.",
    columns: [
      col("asset", true, "Existing asset name (or choose one below)", [
        "asset_name",
        "unit",
        "sensor",
        "sensor_name",
        "device",
      ]),
      col("site", false, "Site name, if asset names repeat across sites", ["site_name", "store"]),
      col("timestamp", true, "Date and time of the reading", [
        "time_stamp",
        "datetime",
        "date_time",
        "recorded_at",
        "date",
        "reading_time",
      ]),
      col("time", false, "Time, if the date is in its own column", ["reading_time_of_day", "hour"]),
      col("temperature_c", true, "°C", [
        "temperature",
        "temp",
        "temp_c",
        "value",
        "reading",
        "celsius",
      ]),
    ],
  },
  checks: {
    kind: "checks",
    label: "Compliance checks",
    description: "Historic audits, HACCP reviews and inspections for the audit trail.",
    columns: [
      col("site", true, "Existing site name", ["site_name", "store"]),
      col("check", true, CHECK_TYPES.join(" / "), ["check_type", "type", "audit"]),
      col("result", true, CHECK_RESULTS.join(" / "), ["outcome", "status"]),
      col("date", false, "Defaults to now", ["at", "timestamp", "checked_at", "date_time"]),
      col("by", false, "Defaults to you", ["recorded_by", "checked_by", "inspector", "user"]),
      col("notes", false, "Findings and corrective actions", ["note", "comments", "comment"]),
    ],
  },
};

export const IMPORT_ORDER: ImportKind[] = ["sites", "assets", "batches", "readings", "checks"];

export function templateCsv(kind: ImportKind) {
  return (
    SPECS[kind].columns
      .filter((c) => c.key !== "time")
      .map((c) => c.key)
      .join(",") + "\r\n"
  );
}

// ---------- Parsing helpers ------------------------------------------------------------------

const norm = (h: string) =>
  h
    .toLowerCase()
    .replace(/\(.*?\)|°c|°/g, " ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** "4.5", "4,5", "4.5°C", "£1,250.00" → number; undefined when blank or invalid. */
export function parseNumber(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  let s = raw
    .trim()
    .replace(/°?\s*c$/i, "")
    .replace(/^[£$€]/, "")
    .trim();
  if (!s) return undefined;
  if (/^-?\d+,\d{1,2}$/.test(s)) s = s.replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Dates as ISO (2026-12-15, 2026-12-15T08:30, 2026-12-15 08:30:00, with optional Z/offset) or
 * UK day-first (15/12/2026, 15-12-2026 08:30). Times without an offset are local.
 */
export function parseDate(raw: string | undefined): { t: number; hasTime: boolean } | undefined {
  const s = raw?.trim();
  if (!s) return undefined;
  let y: number, mo: number, d: number;
  let h = 0,
    mi = 0,
    se = 0,
    hasTime = false;
  const iso = s.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i,
  );
  const uk = s.match(
    /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ T,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (iso) {
    if (iso[7]) {
      const t = Date.parse(s.replace(" ", "T"));
      return Number.isFinite(t) ? { t, hasTime: true } : undefined;
    }
    [y, mo, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    if (iso[4] !== undefined)
      [h, mi, se, hasTime] = [Number(iso[4]), Number(iso[5]), Number(iso[6] ?? 0), true];
  } else if (uk) {
    [d, mo, y] = [Number(uk[1]), Number(uk[2]), Number(uk[3])];
    if (uk[4] !== undefined)
      [h, mi, se, hasTime] = [Number(uk[4]), Number(uk[5]), Number(uk[6] ?? 0), true];
  } else return undefined;
  const date = new Date(y, mo - 1, d, h, mi, se);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== mo - 1 ||
    date.getDate() !== d ||
    h > 23 ||
    mi > 59 ||
    se > 59
  )
    return undefined;
  return { t: date.getTime(), hasTime };
}

const matchOption = <T extends string>(options: readonly T[], raw: string | undefined) =>
  options.find((o) => key(o) === key(raw ?? ""));

// ---------- Validation -----------------------------------------------------------------------

export interface RowResult {
  line: number;
  values: Record<string, string>;
  error?: string;
}

export type ImportPayload =
  | { kind: "sites"; items: NewSite[] }
  | { kind: "assets"; items: NewAsset[] }
  | { kind: "batches"; items: NewBatch[] }
  | { kind: "readings"; items: NewReading[] }
  | { kind: "checks"; items: NewCheck[] };

export interface ImportPlan {
  kind: ImportKind;
  /** Problem with the file as a whole (no rows, missing required columns). */
  fileError?: string;
  columns: string[];
  rows: RowResult[];
  payload: ImportPayload;
  /** For readings with no asset column: the caller must pick the asset. */
  needsAsset?: boolean;
}

export const MAX_ROWS = 50_000;

export function planImport(
  kind: ImportKind,
  text: string,
  state: TwinState,
  opts: { by: string; defaultAssetId?: string; now?: number },
): ImportPlan {
  const now = opts.now ?? Date.now();
  const spec = SPECS[kind];
  const empty = { kind, items: [] } as ImportPayload;
  const grid = parseCsv(text);
  if (grid.length < 2)
    return {
      kind,
      columns: [],
      rows: [],
      payload: empty,
      fileError: "The file needs a header row and at least one data row.",
    };
  if (grid.length - 1 > MAX_ROWS)
    return {
      kind,
      columns: [],
      rows: [],
      payload: empty,
      fileError: `Too many rows (${(grid.length - 1).toLocaleString()}). Split the file into parts of up to ${MAX_ROWS.toLocaleString()} rows.`,
    };

  // Map each spec column to a header index (exact key first, then aliases).
  const headers = grid[0].map(norm);
  const index: Record<string, number> = {};
  for (const c of spec.columns) {
    let i = headers.indexOf(c.key);
    if (i < 0) i = headers.findIndex((h) => c.aliases.includes(h));
    if (i >= 0) index[c.key] = i;
  }
  const needsAsset = kind === "readings" && index.asset === undefined;
  const missing = spec.columns.filter(
    (c) => c.required && index[c.key] === undefined && !(needsAsset && c.key === "asset"),
  );
  const columns = spec.columns.filter((c) => index[c.key] !== undefined).map((c) => c.key);
  if (missing.length)
    return {
      kind,
      columns,
      rows: [],
      payload: empty,
      fileError: `Missing required column${missing.length > 1 ? "s" : ""}: ${missing.map((c) => c.key).join(", ")}. Found: ${grid[0].join(", ")}.`,
    };
  if (needsAsset && !opts.defaultAssetId)
    return { kind, columns, rows: [], payload: empty, needsAsset };

  // Lookups against the live workspace.
  const siteByName = new Map(state.sites.map((s) => [key(s.name), s]));
  const assetsByName = new Map<string, typeof state.assets>();
  for (const a of state.assets) {
    const list = assetsByName.get(key(a.name)) ?? [];
    list.push(a);
    assetsByName.set(key(a.name), list);
  }
  const findSite = (name: string) => siteByName.get(key(name));
  const findAsset = (name: string, siteName?: string) => {
    const list = assetsByName.get(key(name)) ?? [];
    if (siteName) {
      const site = findSite(siteName);
      if (!site) return { error: `Unknown site "${siteName}"` };
      const a = list.find((x) => x.siteId === site.id);
      return a ? { asset: a } : { error: `No asset "${name}" at ${site.name}` };
    }
    if (list.length === 1) return { asset: list[0] };
    if (list.length > 1) return { error: `"${name}" exists at several sites; add a site column` };
    return { error: `Unknown asset "${name}". Add it on the Assets page or import assets first` };
  };

  const seen = new Set<string>();
  const rows: RowResult[] = [];
  const items: unknown[] = [];

  for (let r = 1; r < grid.length; r++) {
    const cells = grid[r];
    const values: Record<string, string> = {};
    for (const c of spec.columns)
      if (index[c.key] !== undefined) values[c.key] = (cells[index[c.key]] ?? "").trim();
    const fail = (error: string) => rows.push({ line: r + 1, values, error });
    const missingVal = spec.columns.find(
      (c) => c.required && index[c.key] !== undefined && !values[c.key],
    );
    if (missingVal) {
      fail(`${missingVal.key} is empty`);
      continue;
    }

    switch (kind) {
      case "sites": {
        const type = matchOption(SITE_TYPES, values.type);
        const status = values.status ? matchOption(SITE_STATUSES, values.status) : "Operational";
        const k = key(values.name);
        if (!type) {
          fail(`type must be one of: ${SITE_TYPES.join(", ")}`);
          continue;
        }
        if (!status) {
          fail(`status must be one of: ${SITE_STATUSES.join(", ")}`);
          continue;
        }
        if (siteByName.has(k)) {
          fail(`Site "${values.name}" already exists`);
          continue;
        }
        if (seen.has(k)) {
          fail("Duplicate of an earlier row");
          continue;
        }
        seen.add(k);
        items.push({
          name: values.name,
          type,
          location: values.location,
          status,
        } satisfies NewSite);
        break;
      }
      case "assets": {
        const type = matchOption(ASSET_TYPES, values.type);
        if (!type) {
          fail(`type must be one of: ${ASSET_TYPES.join(", ")}`);
          continue;
        }
        const site = findSite(values.site);
        if (!site) {
          fail(`Unknown site "${values.site}". Add it on the Sites page or import sites first`);
          continue;
        }
        const d = ASSET_DEFAULTS[type];
        const num = (k: string, def: number) => (values[k] ? parseNumber(values[k]) : def);
        const setpoint = num("setpoint", d.setpoint);
        const minTemp = num("min_temp", d.minTemp);
        const maxTemp = num("max_temp", d.maxTemp);
        if (setpoint === undefined || minTemp === undefined || maxTemp === undefined) {
          fail("setpoint, min_temp and max_temp must be numbers");
          continue;
        }
        if (!(minTemp < maxTemp)) {
          fail("min_temp must be below max_temp");
          continue;
        }
        const k = `${site.id}|${key(values.name)}`;
        if (state.assets.some((a) => a.siteId === site.id && key(a.name) === key(values.name))) {
          fail(`"${values.name}" already exists at ${site.name}`);
          continue;
        }
        if (seen.has(k)) {
          fail("Duplicate of an earlier row");
          continue;
        }
        seen.add(k);
        items.push({
          name: values.name,
          type,
          siteId: site.id,
          setpoint,
          minTemp,
          maxTemp,
        } satisfies NewAsset);
        break;
      }
      case "batches": {
        const category = matchOption(CATEGORIES, values.category);
        if (!category) {
          fail(`category must be one of: ${CATEGORIES.join(", ")}`);
          continue;
        }
        const found = findAsset(values.asset, values.site || undefined);
        if (!found.asset) {
          fail(found.error!);
          continue;
        }
        if (!isCompatible(category, found.asset.type)) {
          fail(
            category === "Frozen Foods"
              ? `${found.asset.name} is not a freezer`
              : `${found.asset.name} is a freezer; ${category} needs chilled storage`,
          );
          continue;
        }
        const quantity = parseNumber(values.quantity);
        const unitPrice = parseNumber(values.unit_price);
        const dailySales = parseNumber(values.daily_sales);
        if (quantity === undefined || !Number.isInteger(quantity) || quantity <= 0) {
          fail("quantity must be a whole number above 0");
          continue;
        }
        if (unitPrice === undefined || unitPrice < 0) {
          fail("unit_price must be a number of 0 or more");
          continue;
        }
        if (dailySales === undefined || dailySales <= 0) {
          fail("daily_sales must be above 0");
          continue;
        }
        const expiry = parseDate(values.label_expiry);
        if (!expiry) {
          fail(
            `label_expiry "${values.label_expiry}" is not a date (use 2026-12-31 or 31/12/2026)`,
          );
          continue;
        }
        const labelExpiry = expiry.hasTime ? expiry.t : expiry.t + DAY - 60_000; // end of the day
        let receivedAt = now;
        if (values.received_date) {
          const rec = parseDate(values.received_date);
          if (!rec) {
            fail(`received_date "${values.received_date}" is not a date`);
            continue;
          }
          receivedAt = rec.t;
        }
        if (receivedAt > now + 60_000) {
          fail("received_date is in the future");
          continue;
        }
        if (labelExpiry <= receivedAt) {
          fail("label_expiry must be after received_date");
          continue;
        }
        items.push({
          product: values.product,
          category,
          assetId: found.asset.id,
          quantity,
          unitPrice,
          dailySales,
          receivedAt,
          labelExpiry,
        } satisfies NewBatch);
        break;
      }
      case "readings": {
        let assetId = opts.defaultAssetId;
        if (!needsAsset) {
          const found = findAsset(values.asset, values.site || undefined);
          if (!found.asset) {
            fail(found.error!);
            continue;
          }
          assetId = found.asset.id;
        }
        const stampRaw =
          values.time && !/\d:\d/.test(values.timestamp)
            ? `${values.timestamp} ${values.time}`
            : values.timestamp;
        const when = parseDate(stampRaw);
        if (!when) {
          fail(`timestamp "${stampRaw}" is not a date and time`);
          continue;
        }
        if (!when.hasTime) {
          fail("timestamp needs a time of day, e.g. 2026-12-15 08:30");
          continue;
        }
        if (when.t > now + 5 * 60_000) {
          fail("timestamp is in the future");
          continue;
        }
        if (when.t < now - 30 * DAY) {
          fail("Older than 30 days, outside the analysis window");
          continue;
        }
        const temp = parseNumber(values.temperature_c);
        if (temp === undefined) {
          fail(`temperature "${values.temperature_c}" is not a number`);
          continue;
        }
        if (temp < -40 || temp > 40) {
          fail("temperature must be between -40°C and 40°C");
          continue;
        }
        items.push({ assetId: assetId!, t: when.t, temp } satisfies NewReading);
        break;
      }
      case "checks": {
        const site = findSite(values.site);
        if (!site) {
          fail(`Unknown site "${values.site}"`);
          continue;
        }
        const check = matchOption(CHECK_TYPES, values.check);
        if (!check) {
          fail(`check must be one of: ${CHECK_TYPES.join(", ")}`);
          continue;
        }
        const result = matchOption(CHECK_RESULTS, values.result);
        if (!result) {
          fail(`result must be one of: ${CHECK_RESULTS.join(", ")}`);
          continue;
        }
        let at = now;
        if (values.date) {
          const d = parseDate(values.date);
          if (!d) {
            fail(`date "${values.date}" is not a date`);
            continue;
          }
          at = d.hasTime ? d.t : d.t + 12 * 60 * 60_000;
        }
        if (at > now + 60_000) {
          fail("date is in the future");
          continue;
        }
        items.push({
          siteId: site.id,
          siteName: site.name,
          check,
          result,
          at,
          by: values.by || opts.by,
          notes: values.notes || undefined,
        } satisfies NewCheck);
        break;
      }
    }
    rows.push({ line: r + 1, values });
  }

  return { kind, columns, rows, payload: { kind, items } as ImportPayload, needsAsset };
}
