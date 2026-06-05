import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, ClipboardCheck, Thermometer, Activity } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { PageHeader, KpiCard, StatusBadge } from "@/components/ui-kit";
import { complianceKpis, complianceTrend, recentChecks } from "@/lib/mock-data";

export const Route = createFileRoute("/_app/compliance")({
  head: () => ({ meta: [{ title: "Compliance Center – FreshTwin" }] }),
  component: CompliancePage,
});

function CompliancePage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Compliance Center" description="Operational readiness, food-safety monitoring and audit posture across all sites." />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Compliance Score" value={`${complianceKpis.score}%`} icon={ShieldCheck} tone="success" />
        <KpiCard label="Audit Readiness" value={`${complianceKpis.auditReadiness}%`} icon={ClipboardCheck} tone="info" />
        <KpiCard label="Temp Checks Completed" value={complianceKpis.tempChecks.toLocaleString()} icon={Thermometer} />
        <KpiCard label="Operational Readiness" value={`${complianceKpis.operationalReadiness}%`} icon={Activity} tone="success" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-6">
          <h3 className="font-display font-semibold mb-1">Compliance Trend</h3>
          <p className="text-xs text-muted-foreground mb-4">Score over the last 6 months</p>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={complianceTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis domain={[80, 100]} stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Line type="monotone" dataKey="score" stroke="var(--color-chart-2)" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-display font-semibold mb-4">Compliance Summary</h3>
          <ul className="space-y-4 text-sm">
            <SummaryRow label="HACCP processes" status="Compliant" />
            <SummaryRow label="Temperature logs" status="Compliant" />
            <SummaryRow label="Asset inspections" status="Action Required" />
            <SummaryRow label="Staff training" status="Compliant" />
            <SummaryRow label="Incident response" status="Compliant" />
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border"><h3 className="font-display font-semibold">Recent Checks</h3></div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium">Site</th>
              <th className="px-4 py-3 font-medium">Check</th>
              <th className="px-4 py-3 font-medium">Result</th>
              <th className="px-4 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {recentChecks.map((c) => (
              <tr key={c.id} className="hover:bg-muted/40">
                <td className="px-4 py-3 font-medium">{c.site}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.check}</td>
                <td className="px-4 py-3"><StatusBadge status={c.result} /></td>
                <td className="px-4 py-3 text-muted-foreground">{c.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SummaryRow({ label, status }: { label: string; status: string }) {
  return (
    <li className="flex items-center justify-between">
      <span>{label}</span>
      <StatusBadge status={status} />
    </li>
  );
}
