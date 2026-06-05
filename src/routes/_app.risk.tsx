import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, TrendingDown, DollarSign, ShieldCheck } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { PageHeader, KpiCard, StatusBadge, ScorePill } from "@/components/ui-kit";
import { riskKpis, riskDistribution, riskTrend, riskTable } from "@/lib/mock-data";

export const Route = createFileRoute("/_app/risk")({
  head: () => ({ meta: [{ title: "Risk Center – FreshTwin" }] }),
  component: RiskPage,
});

function RiskPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Risk Center" description="Spoilage risk surveillance and margin protection across the cold-chain network." />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="High Risk Products" value={riskKpis.high} icon={AlertTriangle} tone="danger" />
        <KpiCard label="Medium Risk Products" value={riskKpis.medium} icon={TrendingDown} tone="warning" />
        <KpiCard label="Margin At Risk" value={riskKpis.marginAtRisk} icon={DollarSign} tone="info" />
        <KpiCard label="Spoilage Events Prevented" value={riskKpis.prevented} icon={ShieldCheck} tone="success" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-display font-semibold mb-1">Risk Distribution</h3>
          <p className="text-xs text-muted-foreground mb-4">Active SKUs by risk tier</p>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={riskDistribution} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={3}>
                {riskDistribution.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-display font-semibold mb-1">Risk Trend (4 weeks)</h3>
          <p className="text-xs text-muted-foreground mb-4">High and medium risk counts</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={riskTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="week" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Legend />
              <Bar dataKey="high" stackId="a" fill="var(--color-chart-5)" radius={[0, 0, 0, 0]} name="High" />
              <Bar dataKey="medium" stackId="a" fill="var(--color-chart-4)" radius={[6, 6, 0, 0]} name="Medium" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border"><h3 className="font-display font-semibold">Top at-risk products</h3></div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Risk Score</th>
              <th className="px-4 py-3 font-medium">Margin Impact</th>
              <th className="px-4 py-3 font-medium">Recommended Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {riskTable.map((r) => (
              <tr key={r.product} className="hover:bg-muted/40">
                <td className="px-4 py-3 font-medium">{r.product}</td>
                <td className="px-4 py-3"><ScorePill score={r.score} /></td>
                <td className="px-4 py-3 tabular-nums text-destructive font-medium">{r.margin}</td>
                <td className="px-4 py-3"><StatusBadge status={r.action} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
