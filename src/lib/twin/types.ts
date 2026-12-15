export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

export const SITE_TYPES = [
  "Grocery Store",
  "Convenience Store",
  "Hospitality Location",
  "Dark Kitchen",
] as const;
export const SITE_STATUSES = ["Operational", "Maintenance", "Offline"] as const;
export const ASSET_TYPES = [
  "Cold Storage",
  "Display Cabinet",
  "Refrigeration Unit",
  "Freezer Unit",
] as const;
export const CATEGORIES = ["Dairy", "Meat", "Produce", "Deli", "Frozen Foods"] as const;
export const CHECK_TYPES = [
  "Temperature Audit",
  "FEFO Compliance",
  "Asset Health Inspection",
  "Storage Conditions",
  "HACCP Review",
  "Cleaning & Hygiene",
] as const;
export const CHECK_RESULTS = ["Pass", "Action Required", "Fail"] as const;

export type SiteType = (typeof SITE_TYPES)[number];
export type SiteStatus = (typeof SITE_STATUSES)[number];
export type AssetType = (typeof ASSET_TYPES)[number];
export type Category = (typeof CATEGORIES)[number];
export type CheckType = (typeof CHECK_TYPES)[number];
export type CheckResult = (typeof CHECK_RESULTS)[number];

export interface Site {
  id: string;
  name: string;
  type: SiteType;
  location: string;
  status: SiteStatus;
}

export interface Inspection {
  id: string;
  scheduledFor: number;
  notes: string;
  status: "Scheduled" | "Completed";
  completedAt?: number;
}

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  siteId: string;
  setpoint: number;
  minTemp: number;
  maxTemp: number;
  inspections: Inspection[];
  /** Set by a passed inspection; unknown until one is recorded. */
  lastMaintenance?: number;
}

/** A batch (lot) of one product sitting in one asset. */
export interface Batch {
  id: string;
  product: string;
  category: Category;
  assetId: string;
  quantity: number;
  unitPrice: number;
  /** Baseline units sold per day. */
  dailySales: number;
  receivedAt: number;
  labelExpiry: number;
  movedToFront?: boolean;
  discounted?: boolean;
  reviewedAt?: number;
}

/** One temperature reading, entered manually or imported from CSV. */
export interface Reading {
  t: number;
  temp: number;
}

export interface ComplianceCheck {
  id: string;
  siteId: string;
  /** Site name at the time of the check, so the audit trail survives a site being deleted. */
  siteName?: string;
  check: CheckType;
  result: CheckResult;
  at: number;
  by: string;
  notes?: string;
}

export type ActivityType = "risk" | "fefo" | "asset" | "compliance" | "inventory" | "site";

export interface Activity {
  id: string;
  at: number;
  type: ActivityType;
  title: string;
  by?: string;
}

/** Money outcomes: value protected by actions, or written off as waste. */
export interface LedgerEntry {
  id: string;
  at: number;
  kind: "saved" | "waste";
  amount: number;
  product: string;
  note: string;
}

export interface TwinState {
  /** Firestore workspace id derived from the company name. */
  companyId: string;
  companyName: string;
  /** True once every collection has delivered its first snapshot. */
  ready: boolean;
  error?: string;
  sites: Site[];
  assets: Asset[];
  batches: Batch[];
  /** Readings per asset id, sorted by time (last 30 days). */
  readings: Record<string, Reading[]>;
  checks: ComplianceCheck[];
  activity: Activity[];
  ledger: LedgerEntry[];
  prefs: { notifications: boolean };
}
