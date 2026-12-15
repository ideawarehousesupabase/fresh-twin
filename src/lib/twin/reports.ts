import { fmtDays } from "./engine";
import { gbp, pct, type TwinView } from "./view";
import { DAY } from "./types";

export const REPORT_IDS = ["waste", "asset", "shelf", "compliance"] as const;
export type ReportId = (typeof REPORT_IDS)[number];

export interface Report {
  id: ReportId;
  title: string;
  desc: string;
  metric: string;
  kpis: {
    label: string;
    value: string;
    tone?: "default" | "success" | "warning" | "danger" | "info";
  }[];
  chart: {
    title: string;
    data: Record<string, string | number | null>[];
    x: string;
    series: { key: string; color: string }[];
    kind: "bar" | "line";
  };
  insights: string[];
  rows: Record<string, string | number>[];
}

export function buildReport(id: ReportId, t: TwinView): Report {
  const k = t.kpis;
  switch (id) {
    case "waste": {
      const recent = t.state.ledger.filter((l) => l.at >= t.now - 30 * DAY);
      const byWeek = [3, 2, 1, 0].map((w) => {
        const from = t.now - (w + 1) * 7 * DAY;
        const to = t.now - w * 7 * DAY;
        const inWeek = recent.filter((l) => l.at > from && l.at <= to);
        return {
          week: w === 0 ? "This week" : `${w}w ago`,
          Protected: Math.round(
            inWeek.filter((l) => l.kind === "saved").reduce((s, l) => s + l.amount, 0),
          ),
          Wasted: Math.round(
            inWeek.filter((l) => l.kind === "waste").reduce((s, l) => s + l.amount, 0),
          ),
        };
      });
      const ratio =
        k.saved30d + k.waste30d > 0
          ? Math.round((k.saved30d / (k.saved30d + k.waste30d)) * 100)
          : 0;
      const worstCat = [...t.byCategory].sort((a, b) => b.valueAtRisk - a.valueAtRisk)[0];
      return {
        id,
        title: "Waste Reduction Report",
        desc: "Value protected by rotation actions versus stock written off, and what is still at risk.",
        metric: `${gbp(k.saved30d)} protected`,
        kpis: [
          { label: "Protected (30d)", value: gbp(k.saved30d), tone: "success" },
          { label: "Written off (30d)", value: gbp(k.waste30d), tone: "danger" },
          { label: "Prevention ratio", value: pct(ratio), tone: "info" },
          { label: "Still at risk", value: gbp(k.valueAtRisk), tone: "warning" },
        ],
        chart: {
          title: "Weekly outcomes (£)",
          data: byWeek,
          x: "week",
          kind: "bar",
          series: [
            { key: "Protected", color: "var(--color-chart-2)" },
            { key: "Wasted", color: "var(--color-chart-5)" },
          ],
        },
        insights: [
          `${ratio}% of at-risk value was rescued rather than binned over the last 30 days.`,
          worstCat && worstCat.valueAtRisk > 0
            ? `${worstCat.category} carries the most value still at risk (${gbp(worstCat.valueAtRisk)}).`
            : "No category currently has stock forecast to go unsold.",
          `${t.batches.filter((b) => b.p.action !== "Continue Monitoring").length} rotation actions are open; completing them is the fastest lever on waste.`,
          `${k.hiddenRisk} batches will spoil before their label date and would be missed by date-only checks.`,
        ],
        rows: recent.map((l) => ({
          date: new Date(l.at).toISOString().slice(0, 10),
          outcome: l.kind === "saved" ? "Protected" : "Wasted",
          product: l.product,
          action: l.note,
          value_gbp: l.amount,
        })),
      };
    }
    case "asset": {
      const data = t.assets.map((a) => ({
        asset: a.name.length > 16 ? `${a.name.slice(0, 15)}…` : a.name,
        "Excursion hours (7d)": a.status.excursionHours7d,
      }));
      const worst = [...t.assets].sort(
        (a, b) => b.status.excursionHours7d - a.status.excursionHours7d,
      )[0];
      const overdueMaint = t.assets.filter(
        (a) => !a.lastMaintenance || a.lastMaintenance < t.now - 60 * DAY,
      ).length;
      return {
        id,
        title: "Asset Health Report",
        desc: "Refrigeration performance, temperature excursions and maintenance status per unit.",
        metric: `${k.assetsHealthy}/${k.assets} healthy`,
        kpis: [
          { label: "Assets", value: String(k.assets) },
          { label: "Healthy", value: String(k.assetsHealthy), tone: "success" },
          { label: "In range (7d)", value: pct(k.tempCompliance7d), tone: "info" },
          {
            label: "Need attention",
            value: String(t.assets.filter((a) => a.status.health === "Attention Required").length),
            tone: "danger",
          },
        ],
        chart: {
          title: "Excursion hours per asset (7 days)",
          data,
          x: "asset",
          kind: "bar",
          series: [{ key: "Excursion hours (7d)", color: "var(--color-chart-5)" }],
        },
        insights: [
          worst && worst.status.excursionHours7d > 0
            ? `${worst.name} (${worst.site?.name}) spent ${worst.status.excursionHours7d}h out of range this week.`
            : "No asset left its safe range in the logged readings this week.",
          k.assetsNoData
            ? `${k.assetsNoData} units have no temperature logged in the last 12 hours, so their stock is scored on label dates only.`
            : "Every unit has a temperature reading from the last 12 hours.",
          `${overdueMaint} units have no passed inspection in the last 60 days.`,
        ],
        rows: t.assets.map((a) => ({
          asset: a.name,
          type: a.type,
          site: a.site?.name ?? "",
          last_temp_c: a.status.currentTemp ?? "",
          last_reading: a.status.lastReadingAt
            ? new Date(a.status.lastReadingAt).toISOString()
            : "",
          safe_range_c: `${a.minTemp} to ${a.maxTemp}`,
          excursion_hours_7d: a.status.excursionHours7d,
          in_range_pct_7d: a.status.inRangePct7d ?? "",
          data_coverage_pct_7d: a.status.coveragePct7d,
          health: a.status.health,
          last_maintenance: a.lastMaintenance
            ? new Date(a.lastMaintenance).toISOString().slice(0, 10)
            : "",
        })),
      };
    }
    case "shelf": {
      const gaps = t.batches.filter((b) => b.p.hiddenRisk && b.p.risk !== "Expired");
      return {
        id,
        title: "Shelf-Life Report",
        desc: "Shelf-life scores by category and the gap between printed dates and predicted spoilage.",
        metric: `Avg score ${k.avgScore}`,
        kpis: [
          { label: "Average score", value: String(k.avgScore) },
          { label: "Batches scored", value: String(t.batches.length), tone: "info" },
          { label: "Hidden risk", value: String(gaps.length), tone: "danger" },
          { label: "High / expired", value: String(k.highRisk), tone: "warning" },
        ],
        chart: {
          title: "Average shelf-life score by category",
          data: t.byCategory
            .filter((c) => c.units > 0)
            .map((c) => ({ category: c.category, "Avg score": c.avgScore })),
          x: "category",
          kind: "bar",
          series: [{ key: "Avg score", color: "var(--color-chart-1)" }],
        },
        insights: [
          gaps.length
            ? `${gaps.length} batches will spoil before their label date, by ${fmtDays(gaps.reduce((s, b) => s + b.p.gapDays, 0) / gaps.length)} on average.`
            : "Every batch is predicted to last until its label date.",
          `Well-run cold rooms add life: ${t.batches.filter((b) => b.p.gapDays < -0.5).length} batches are predicted to outlast their label.`,
          `${t.batches.filter((b) => b.p.unsoldAtExpiry > 0).length} batches will have units left unsold at expiry at current sales rates.`,
        ],
        rows: t.batches.map((b) => ({
          batch: b.id,
          product: b.product,
          category: b.category,
          site: b.site?.name ?? "",
          quantity: b.quantity,
          label_days_left: Math.round(b.p.labelRemainingDays * 10) / 10,
          predicted_days_left: Math.round(b.p.predictedRemainingDays * 10) / 10,
          gap_days: Math.round(b.p.gapDays * 10) / 10,
          score: b.p.score,
          risk: b.p.risk,
          action: b.p.action,
          value_at_risk_gbp: b.p.valueAtRisk,
        })),
      };
    }
    case "compliance": {
      const recent = t.state.checks.filter((c) => c.at >= t.now - 30 * DAY);
      const site = (id: string) =>
        t.state.sites.find((s) => s.id === id)?.name ??
        t.state.checks.find((c) => c.siteId === id)?.siteName ??
        "Deleted site";
      return {
        id,
        title: "Compliance Report",
        desc: "Audit readiness, temperature monitoring and recorded checks across the network.",
        metric: k.complianceScore === null ? "No data yet" : `${k.complianceScore}% compliant`,
        kpis: [
          { label: "Compliance score", value: pct(k.complianceScore), tone: "success" },
          { label: "Temp in range (7d)", value: pct(k.tempCompliance7d), tone: "info" },
          { label: "Check pass rate (30d)", value: pct(k.checkPassRate30d) },
          { label: "Audit readiness", value: pct(k.auditReadiness), tone: "warning" },
        ],
        chart: {
          title: "Daily temperature compliance (%)",
          data: t.dailyTrend.map((d) => ({ day: d.day, "In range": d.tempCompliance })),
          x: "day",
          kind: "line",
          series: [{ key: "In range", color: "var(--color-chart-2)" }],
        },
        insights: [
          `${recent.length} checks recorded in the last 30 days; ${recent.filter((c) => c.result !== "Pass").length} needed corrective action.`,
          `${t.state.sites.filter((s) => !t.state.checks.some((c) => c.siteId === s.id && c.at >= t.now - 7 * DAY)).length} sites have no check logged this week.`,
          `${k.readings24h.toLocaleString()} temperature readings were logged or imported in the last 24 hours.`,
        ],
        rows: recent.map((c) => ({
          date: new Date(c.at).toISOString(),
          site: site(c.siteId),
          check: c.check,
          result: c.result,
          recorded_by: c.by,
          notes: c.notes ?? "",
        })),
      };
    }
  }
}
