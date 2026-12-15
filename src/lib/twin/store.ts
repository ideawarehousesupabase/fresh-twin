/**
 * Live twin store backed by Firestore, shared by everyone in the same company.
 *
 *   companies/{companyId}/sites|assets|batches|checks|activity|ledger/{id}
 *   companies/{companyId}/readings/{assetId}_{yyyy-mm-dd}  { assetId, day, points: [{t, temp}] }
 *
 * Readings are bucketed per asset per day so a CSV of thousands of logger rows costs a
 * handful of documents. Pages read through `useTwin()` (./view.ts) and write through `twin.*`.
 */
import { useSyncExternalStore } from "react";
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Query,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getSession, type SessionUser } from "@/lib/auth";
import { predict, type Action } from "./engine";
import {
  DAY,
  type Activity,
  type ActivityType,
  type Asset,
  type Batch,
  type CheckResult,
  type CheckType,
  type ComplianceCheck,
  type Inspection,
  type LedgerEntry,
  type Reading,
  type Site,
  type TwinState,
} from "./types";

export const READINGS_WINDOW_DAYS = 30;

export function companySlug(name: string) {
  const s = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return s || "default";
}

const EMPTY: TwinState = {
  companyId: "",
  companyName: "",
  ready: false,
  sites: [],
  assets: [],
  batches: [],
  readings: {},
  checks: [],
  activity: [],
  ledger: [],
  prefs: { notifications: true },
};

let state: TwinState = EMPTY;
let unsubs: Unsubscribe[] = [];
let userId = "";
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}
function patch(p: Partial<TwinState>) {
  state = { ...state, ...p };
  emit();
}

const col = (name: string) => collection(db, "companies", state.companyId, name);
const ref = (name: string, id: string) => doc(db, "companies", state.companyId, name, id);
const prefsKey = (uid: string) => `freshtwin_prefs:${uid}`;

export function dayKey(t: number) {
  return new Date(t).toISOString().slice(0, 10);
}

/** Subscribe to the signed-in user's company workspace. Safe to call repeatedly. */
export function initTwin(user: SessionUser) {
  const companyId = companySlug(user.company);
  if (state.companyId === companyId && userId === user.id && unsubs.length) return;
  for (const u of unsubs) u();
  unsubs = [];
  userId = user.id;
  let prefs = { notifications: true };
  try {
    prefs = { ...prefs, ...JSON.parse(localStorage.getItem(prefsKey(user.id)) ?? "{}") };
  } catch {
    /* ignore */
  }
  state = { ...EMPTY, companyId, companyName: user.company, prefs };
  emit();

  const pending = new Set([
    "sites",
    "assets",
    "batches",
    "readings",
    "checks",
    "activity",
    "ledger",
  ]);
  const listen = <T>(
    name: string,
    q: Query<DocumentData>,
    apply: (rows: T[]) => Partial<TwinState>,
  ) => {
    unsubs.push(
      onSnapshot(
        q,
        (snap) => {
          const rows = snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
          pending.delete(name);
          patch({ ...apply(rows), ready: pending.size === 0, error: undefined });
        },
        (err) => {
          pending.delete(name);
          patch({
            ready: true,
            error:
              err.code === "permission-denied"
                ? "Firestore denied access to your company workspace. Update your Firestore security rules to allow the companies collection."
                : `Could not load live data: ${err.message}`,
          });
        },
      ),
    );
  };

  listen<Site>("sites", query(col("sites")), (sites) => ({
    sites: sites.sort((a, b) => a.name.localeCompare(b.name)),
  }));
  listen<Asset>("assets", query(col("assets")), (assets) => ({
    assets: assets
      .map((a) => ({ ...a, inspections: a.inspections ?? [] }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }));
  listen<Batch>("batches", query(col("batches")), (batches) => ({ batches }));
  listen<{ assetId: string; points: Reading[] }>(
    "readings",
    query(col("readings"), where("day", ">=", dayKey(Date.now() - READINGS_WINDOW_DAYS * DAY))),
    (buckets) => {
      const readings: Record<string, Reading[]> = {};
      for (const b of buckets) (readings[b.assetId] ??= []).push(...(b.points ?? []));
      for (const k of Object.keys(readings)) readings[k].sort((a, b) => a.t - b.t);
      return { readings };
    },
  );
  listen<ComplianceCheck>(
    "checks",
    query(col("checks"), orderBy("at", "desc"), limit(500)),
    (checks) => ({ checks }),
  );
  listen<Activity>(
    "activity",
    query(col("activity"), orderBy("at", "desc"), limit(100)),
    (activity) => ({ activity }),
  );
  listen<LedgerEntry>(
    "ledger",
    query(col("ledger"), where("at", ">=", Date.now() - 90 * DAY), orderBy("at", "desc")),
    (ledger) => ({ ledger }),
  );
}

export function stopTwin() {
  for (const u of unsubs) u();
  unsubs = [];
  state = EMPTY;
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useTwinState(): TwinState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}

// ---------- Clock: re-evaluates predictions as time passes -------------------------------

const TICK_MS = 30_000;
let now = Date.now();
const clockListeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribeClock(l: () => void) {
  clockListeners.add(l);
  if (!timer && typeof window !== "undefined") {
    timer = setInterval(() => {
      now = Date.now();
      for (const c of clockListeners) c();
    }, TICK_MS);
  }
  return () => {
    clockListeners.delete(l);
    if (clockListeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export function useNow() {
  return useSyncExternalStore(
    subscribeClock,
    () => now,
    () => now,
  );
}

function touchClock() {
  now = Date.now();
  for (const c of clockListeners) c();
}

// ---------- Writes -------------------------------------------------------------------------

const who = () => getSession()?.fullName ?? "Unknown";

function log(type: ActivityType, title: string) {
  return addDoc(col("activity"), { type, title, at: Date.now(), by: who() });
}

function ledger(entry: Omit<LedgerEntry, "id" | "at">) {
  if (entry.amount <= 0) return Promise.resolve();
  return addDoc(col("ledger"), {
    ...entry,
    amount: Math.round(entry.amount * 100) / 100,
    at: Date.now(),
  });
}

type Op = (b: ReturnType<typeof writeBatch>) => void;

/** Run many writes in Firestore batches of up to 450 operations. */
async function commitOps(ops: Op[]) {
  for (let i = 0; i < ops.length; i += 450) {
    const b = writeBatch(db);
    for (const op of ops.slice(i, i + 450)) op(b);
    await b.commit();
  }
  touchClock();
}

/** Points grouped into per-asset, per-day bucket writes. */
function readingOps(points: { assetId: string; t: number; temp: number }[]): Op[] {
  const buckets = new Map<string, { assetId: string; day: string; points: Reading[] }>();
  for (const p of points) {
    const day = dayKey(p.t);
    const key = `${p.assetId}_${day}`;
    const b = buckets.get(key) ?? { assetId: p.assetId, day, points: [] };
    b.points.push({ t: p.t, temp: Math.round(p.temp * 10) / 10 });
    buckets.set(key, b);
  }
  return [...buckets.entries()].map(
    ([id, b]) =>
      (wb) =>
        wb.set(
          ref("readings", id),
          { assetId: b.assetId, day: b.day, points: arrayUnion(...b.points) },
          { merge: true },
        ),
  );
}

function readingBucketIds(assetId: string) {
  const days = new Set((state.readings[assetId] ?? []).map((r) => dayKey(r.t)));
  return [...days].map((d) => `${assetId}_${d}`);
}

export type BatchOutcome = Action | "Passed QC" | "Failed QC" | "Sold Out";

export type NewSite = Omit<Site, "id">;
export type NewAsset = Omit<Asset, "id" | "inspections" | "lastMaintenance">;
export type NewBatch = Omit<Batch, "id">;
export type NewCheck = Omit<ComplianceCheck, "id">;
export type NewReading = { assetId: string; t: number; temp: number };

export const twin = {
  setNotifications(on: boolean) {
    patch({ prefs: { ...state.prefs, notifications: on } });
    localStorage.setItem(prefsKey(userId), JSON.stringify(state.prefs));
  },

  // Sites
  async addSite(input: NewSite) {
    await addDoc(col("sites"), input);
    await log("site", `Site added: ${input.name}`);
  },
  async updateSite({ id, ...rest }: Site) {
    await updateDoc(ref("sites", id), rest);
    await log("site", `Site updated: ${rest.name}`);
  },
  async deleteSite(id: string) {
    const site = state.sites.find((s) => s.id === id);
    const assets = state.assets.filter((a) => a.siteId === id);
    const assetIds = new Set(assets.map((a) => a.id));
    const ops: Op[] = [(b) => b.delete(ref("sites", id))];
    for (const a of assets) {
      ops.push((b) => b.delete(ref("assets", a.id)));
      for (const r of readingBucketIds(a.id)) ops.push((b) => b.delete(ref("readings", r)));
    }
    for (const bt of state.batches.filter((x) => assetIds.has(x.assetId)))
      ops.push((b) => b.delete(ref("batches", bt.id)));
    await commitOps(ops);
    await log("site", `Site removed: ${site?.name ?? id}`);
  },

  // Assets
  async addAsset(input: NewAsset) {
    await addDoc(col("assets"), { ...input, inspections: [] });
    await log("asset", `Asset added: ${input.name}`);
  },
  async updateAsset(id: string, p: Partial<NewAsset>) {
    await updateDoc(ref("assets", id), p);
    await log("asset", `Asset updated: ${p.name ?? state.assets.find((a) => a.id === id)?.name}`);
  },
  async deleteAsset(id: string) {
    const a = state.assets.find((x) => x.id === id);
    const ops: Op[] = [(b) => b.delete(ref("assets", id))];
    for (const r of readingBucketIds(id)) ops.push((b) => b.delete(ref("readings", r)));
    for (const bt of state.batches.filter((x) => x.assetId === id))
      ops.push((b) => b.delete(ref("batches", bt.id)));
    await commitOps(ops);
    await log("asset", `Asset removed: ${a?.name ?? id}`);
  },
  async scheduleInspection(assetId: string, when: number, notes: string) {
    const a = state.assets.find((x) => x.id === assetId);
    if (!a) return;
    const insp: Inspection = {
      id: crypto.randomUUID(),
      scheduledFor: when,
      notes,
      status: "Scheduled",
    };
    await updateDoc(ref("assets", assetId), { inspections: [...a.inspections, insp] });
    await log("asset", `Inspection scheduled for ${a.name}`);
  },
  async completeInspection(
    assetId: string,
    inspectionId: string | null,
    result: CheckResult,
    notes: string,
  ) {
    const a = state.assets.find((x) => x.id === assetId);
    if (!a) return;
    const t = Date.now();
    // Complete the scheduled inspection, or record an unscheduled one.
    const inspections: Inspection[] = inspectionId
      ? a.inspections.map((i) =>
          i.id === inspectionId
            ? { ...i, status: "Completed" as const, completedAt: t, notes: notes || i.notes }
            : i,
        )
      : [
          ...a.inspections,
          {
            id: crypto.randomUUID(),
            scheduledFor: t,
            completedAt: t,
            status: "Completed",
            notes: `${result}${notes ? `: ${notes}` : ""}`,
          },
        ];
    await updateDoc(ref("assets", assetId), {
      inspections,
      ...(result === "Pass" ? { lastMaintenance: t } : {}),
    });
    await addDoc(col("checks"), {
      siteId: a.siteId,
      siteName: state.sites.find((x) => x.id === a.siteId)?.name,
      check: "Asset Health Inspection",
      result,
      at: t,
      by: who(),
      notes: notes || a.name,
    } satisfies NewCheck);
    await log("asset", `Inspection of ${a.name}: ${result}`);
  },

  // Temperature readings
  async addReadings(points: NewReading[], source: "manual" | "csv") {
    if (!points.length) return;
    await commitOps(readingOps(points));
    const assets = new Set(points.map((p) => p.assetId)).size;
    await log(
      "asset",
      source === "csv"
        ? `Imported ${points.length} temperature readings for ${assets} asset${assets === 1 ? "" : "s"}`
        : `Logged ${points.length} temperature reading${points.length === 1 ? "" : "s"}`,
    );
  },

  // Inventory
  async addBatch(input: NewBatch) {
    await addDoc(col("batches"), input);
    await log("inventory", `Received ${input.quantity} × ${input.product}`);
  },
  async updateBatch(id: string, p: Partial<NewBatch>) {
    await updateDoc(ref("batches", id), p);
    touchClock();
  },
  /** Apply a rotation action (or QC outcome) to a batch and book the value it protected or lost. */
  async applyBatchAction(batchId: string, outcome: BatchOutcome) {
    const b = state.batches.find((x) => x.id === batchId);
    if (!b || outcome === "Continue Monitoring") return "";
    const t = Date.now();
    const series = state.readings[b.assetId];
    const before = predict(b, series, t);
    const savedBy = (changes: Partial<Batch>) =>
      before.valueAtRisk - predict({ ...b, ...changes }, series, t).valueAtRisk;
    let message = "";
    switch (outcome) {
      case "Move To Front":
      case "Prioritize Rotation":
        await updateDoc(ref("batches", b.id), { movedToFront: true });
        await ledger({
          kind: "saved",
          amount: savedBy({ movedToFront: true }),
          product: b.product,
          note: "Moved to front",
        });
        message = `${b.product} moved to front of shelf`;
        break;
      case "Discount & Sell Today":
        await updateDoc(ref("batches", b.id), { discounted: true });
        await ledger({
          kind: "saved",
          amount: savedBy({ discounted: true }),
          product: b.product,
          note: "Discounted",
        });
        message = `${b.product} marked down for quick sale`;
        break;
      case "Immediate Review":
      case "Passed QC":
        await updateDoc(ref("batches", b.id), { reviewedAt: t });
        message = `${b.product} passed quality review`;
        break;
      case "Failed QC":
      case "Remove From Sale":
        await ledger({
          kind: "waste",
          amount: b.quantity * b.unitPrice,
          product: b.product,
          note: outcome === "Failed QC" ? "Failed QC" : "Removed from sale",
        });
        await commitOps([(wb) => wb.delete(ref("batches", b.id))]);
        message = `${b.quantity} × ${b.product} removed from sale`;
        break;
      case "Donate Surplus":
        await ledger({
          kind: "saved",
          amount: b.quantity * b.unitPrice,
          product: b.product,
          note: "Donated surplus",
        });
        await commitOps([(wb) => wb.delete(ref("batches", b.id))]);
        message = `${b.quantity} × ${b.product} donated`;
        break;
      case "Sold Out":
        await commitOps([(wb) => wb.delete(ref("batches", b.id))]);
        message = `${b.product} sold through`;
        break;
    }
    await log(outcome === "Failed QC" || outcome === "Remove From Sale" ? "risk" : "fefo", message);
    touchClock();
    return message;
  },

  // Compliance
  async addCheck(input: Omit<NewCheck, "at" | "by">) {
    const site = state.sites.find((x) => x.id === input.siteId);
    await addDoc(col("checks"), { ...input, siteName: site?.name, at: Date.now(), by: who() });
    await log("compliance", `${input.check} at ${site?.name ?? input.siteId}: ${input.result}`);
  },

  // Bulk CSV import (rows are already validated)
  async importRows(
    kind: "sites" | "assets" | "batches" | "checks",
    rows: (NewSite | NewAsset | NewBatch | NewCheck)[],
  ) {
    const ops: Op[] = rows.map((r) => (b) => {
      const extra = kind === "assets" ? { inspections: [] } : {};
      b.set(doc(col(kind)), { ...r, ...extra });
    });
    await commitOps(ops);
    const label = {
      sites: "sites",
      assets: "assets",
      batches: "stock batches",
      checks: "compliance checks",
    }[kind];
    await log(
      kind === "batches"
        ? "inventory"
        : kind === "checks"
          ? "compliance"
          : kind === "sites"
            ? "site"
            : "asset",
      `Imported ${rows.length} ${label} from CSV`,
    );
  },
};
