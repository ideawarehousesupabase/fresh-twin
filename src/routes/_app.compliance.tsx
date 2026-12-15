import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ShieldCheck, ClipboardCheck, Thermometer, Activity, Plus, Download } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { toast } from "sonner";
import {
  PageHeader,
  KpiCard,
  StatusBadge,
  Panel,
  EmptyRow,
  TableWrap,
  tooltipStyle,
} from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { twin } from "@/lib/twin/store";
import { act } from "@/lib/twin/act";
import { useTwin, fmtDateTime, timeAgo, pct, DAY } from "@/lib/twin/view";
import { downloadFile, stamp, toCsv } from "@/lib/csv";
import { CHECK_RESULTS, CHECK_TYPES, type CheckResult, type CheckType } from "@/lib/twin/types";

export const Route = createFileRoute("/_app/compliance")({
  head: () => ({ meta: [{ title: "Compliance Center – FreshTwin" }] }),
  component: CompliancePage,
});

function CompliancePage() {
  const t = useTwin();
  const k = t.kpis;
  const [logOpen, setLogOpen] = useState(false);
  const [siteFilter, setSiteFilter] = useState("all");
  const siteName = (id: string) =>
    t.state.sites.find((s) => s.id === id)?.name ??
    t.state.checks.find((c) => c.siteId === id)?.siteName ??
    "Deleted site";

  const summary = useMemo(() => {
    const overdue = t.assets.filter(
      (a) => a.nextInspection && a.nextInspection.scheduledFor < t.now,
    ).length;
    const attention = t.assets.filter((a) => a.status.health === "Attention Required").length;
    const haccpSites = new Set(
      t.state.checks
        .filter((c) => c.check === "HACCP Review" && c.at >= t.now - 30 * DAY)
        .map((c) => c.siteId),
    ).size;
    return [
      {
        label: "Temperature logs",
        status:
          k.tempCompliance7d === null
            ? "No Data"
            : k.tempCompliance7d >= 95
              ? "Compliant"
              : "Action Required",
        note:
          k.tempCompliance7d === null
            ? "No temperatures logged in the last 7 days"
            : `${k.tempCompliance7d}% of logged asset-hours in range (7d)`,
      },
      {
        label: "Asset inspections",
        status: overdue || attention ? "Action Required" : "Compliant",
        note: `${attention} units need attention · ${overdue} overdue`,
      },
      {
        label: "FEFO rotation",
        status: k.expired ? "Action Required" : "Compliant",
        note: k.expired ? `${k.expired} expired batches still on hand` : "No expired stock on hand",
      },
      {
        label: "HACCP reviews",
        status: haccpSites >= t.state.sites.length ? "Compliant" : "Watch",
        note: `${haccpSites}/${t.state.sites.length} sites reviewed (30d)`,
      },
      {
        label: "Audit coverage",
        status: (k.auditReadiness ?? 0) >= 75 ? "Compliant" : "Watch",
        note: `${pct(k.auditReadiness)} of sites checked this week`,
      },
    ];
  }, [t, k]);

  const checks = t.state.checks.filter((c) => siteFilter === "all" || c.siteId === siteFilter);

  const exportLog = () => {
    const rows = t.state.checks.map((c) => ({
      id: c.id,
      date: new Date(c.at).toISOString(),
      site: siteName(c.siteId),
      check: c.check,
      result: c.result,
      recorded_by: c.by,
      notes: c.notes ?? "",
    }));
    const temps = t.assets.map((a) => ({
      asset: a.name,
      site: a.site?.name ?? "",
      last_temp_c: a.status.currentTemp ?? "",
      last_reading: a.status.lastReadingAt ? new Date(a.status.lastReadingAt).toISOString() : "",
      safe_range_c: `${a.minTemp} to ${a.maxTemp}`,
      excursion_hours_24h: a.status.excursionHours24,
      in_range_pct_7d: a.status.inRangePct7d ?? "",
      health: a.status.health,
    }));
    downloadFile(`freshtwin-audit-log-${stamp()}.csv`, `${toCsv(rows)}\r\n\r\n${toCsv(temps)}`);
    toast.success("Audit log exported");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compliance Center"
        description="Food-safety posture from your logged temperatures plus the checks your teams record. Export it as an audit trail any time."
        actions={
          <>
            <Button variant="outline" onClick={exportLog}>
              <Download className="h-4 w-4 mr-2" /> Export audit log
            </Button>
            <Button onClick={() => setLogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" /> Log check
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          label="Compliance Score"
          value={pct(k.complianceScore)}
          icon={ShieldCheck}
          tone={(k.complianceScore ?? 0) >= 90 ? "success" : "warning"}
          delta="40% temp · 30% checks · 30% readiness"
        />
        <KpiCard
          label="Audit Readiness"
          value={pct(k.auditReadiness)}
          icon={ClipboardCheck}
          tone="info"
          delta="Sites checked in last 7 days"
        />
        <KpiCard
          label="Temp Readings (24h)"
          value={k.readings24h.toLocaleString()}
          icon={Thermometer}
          delta={`${pct(k.tempCompliance7d)} in range (7d)`}
        />
        <KpiCard
          label="Operational Readiness"
          value={pct(k.operationalReadiness)}
          icon={Activity}
          tone={(k.operationalReadiness ?? 0) >= 90 ? "success" : "warning"}
          delta="Assets not needing attention"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel
          className="lg:col-span-2"
          title="Temperature Compliance"
          description="Share of asset-hours inside safe range, per day (target 95%)"
        >
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={t.dailyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis
                domain={[(min: number) => Math.min(80, Math.floor(min)), 100]}
                stroke="var(--color-muted-foreground)"
                fontSize={12}
                unit="%"
              />
              <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${v}%`} />
              <ReferenceLine y={95} stroke="var(--color-chart-4)" strokeDasharray="4 4" />
              <Line
                type="monotone"
                dataKey="tempCompliance"
                name="In range"
                stroke="var(--color-chart-2)"
                strokeWidth={3}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Compliance Summary">
          <ul className="space-y-4 text-sm">
            {summary.map((r) => (
              <li key={r.label} className="flex items-start justify-between gap-3">
                <div>
                  <div>{r.label}</div>
                  <div className="text-xs text-muted-foreground">{r.note}</div>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-semibold">Check log</h3>
          <Select value={siteFilter} onValueChange={setSiteFilter}>
            <SelectTrigger className="w-[220px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sites</SelectItem>
              {t.state.sites.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <TableWrap>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-medium">Site</th>
                <th className="px-4 py-3 font-medium">Check</th>
                <th className="px-4 py-3 font-medium">Result</th>
                <th className="px-4 py-3 font-medium">Recorded</th>
                <th className="px-4 py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {checks.slice(0, 50).map((c) => (
                <tr key={c.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3 font-medium">{siteName(c.siteId)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.check}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.result} />
                  </td>
                  <td
                    className="px-4 py-3 text-muted-foreground whitespace-nowrap"
                    title={fmtDateTime(c.at)}
                  >
                    {timeAgo(c.at, t.now)} · {c.by}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs">{c.notes}</td>
                </tr>
              ))}
              {checks.length === 0 && <EmptyRow cols={5}>No checks recorded.</EmptyRow>}
            </tbody>
          </table>
        </TableWrap>
      </div>

      <LogCheckDialog open={logOpen} onOpenChange={setLogOpen} />
    </div>
  );
}

function LogCheckDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useTwin();
  const [siteId, setSiteId] = useState("");
  const [check, setCheck] = useState<CheckType>("Temperature Audit");
  const [result, setResult] = useState<CheckResult>("Pass");
  const [notes, setNotes] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log compliance check</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Site</Label>
            <Select value={siteId} onValueChange={setSiteId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a site" />
              </SelectTrigger>
              <SelectContent>
                {t.state.sites.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Check</Label>
              <Select value={check} onValueChange={(v) => setCheck(v as CheckType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHECK_TYPES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Result</Label>
              <Select value={result} onValueChange={(v) => setResult(v as CheckResult)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHECK_RESULTS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Findings, corrective actions, readings taken..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            onClick={async () => {
              if (!siteId) return toast.error("Choose a site");
              if (result !== "Pass" && !notes.trim())
                return toast.error("Describe the issue and corrective action");
              const ok = await act(
                twin.addCheck({ siteId, check, result, notes: notes.trim() || undefined }),
                "Check logged",
              );
              if (ok) {
                setNotes("");
                onOpenChange(false);
              }
            }}
          >
            Save check
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
