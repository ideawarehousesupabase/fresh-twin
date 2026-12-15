import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, TrendingDown, PoundSterling, ShieldCheck } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  PageHeader,
  KpiCard,
  StatusBadge,
  ScorePill,
  Panel,
  EmptyRow,
  TableWrap,
  tooltipStyle,
} from "@/components/ui-kit";
import { BatchActions } from "@/components/BatchDetail";
import { useTwin, gbp } from "@/lib/twin/view";

export const Route = createFileRoute("/_app/risk")({
  head: () => ({ meta: [{ title: "Risk Center – FreshTwin" }] }),
  component: RiskPage,
});

const COLORS = {
  Low: "var(--color-chart-2)",
  Medium: "var(--color-chart-4)",
  High: "var(--color-chart-5)",
  Expired: "var(--color-muted-foreground)",
};

function RiskPage() {
  const t = useTwin();
  const dist = (["Low", "Medium", "High", "Expired"] as const)
    .map((r) => ({ name: r, value: t.byRisk[r], color: COLORS[r] }))
    .filter((d) => d.value);
  const bySite = t.sites
    .map((s) => ({
      site: s.name.split(" ").slice(0, 2).join(" "),
      "Value at risk": Math.round(s.valueAtRisk),
      "High-risk batches": s.highRisk,
    }))
    .filter((s) => s["Value at risk"] > 0 || s["High-risk batches"] > 0)
    .sort((a, b) => b["Value at risk"] - a["Value at risk"]);
  const top = t.batches.filter((b) => b.p.risk !== "Low").slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Risk Center"
        description="Where spoilage and margin loss will happen next, and the cheapest action to stop it."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          label="High Risk / Expired"
          value={t.kpis.highRisk}
          icon={AlertTriangle}
          tone="danger"
          delta={`${t.kpis.expired} already expired`}
        />
        <KpiCard label="Medium Risk" value={t.kpis.mediumRisk} icon={TrendingDown} tone="warning" />
        <KpiCard
          label="Value At Risk"
          value={gbp(t.kpis.valueAtRisk)}
          icon={PoundSterling}
          tone="info"
          delta="Stock forecast to go unsold"
        />
        <KpiCard
          label="Value Protected (30d)"
          value={gbp(t.kpis.saved30d)}
          icon={ShieldCheck}
          tone="success"
          delta={`vs ${gbp(t.kpis.waste30d)} written off`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel title="Risk Distribution" description="Batches by risk tier">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={dist}
                dataKey="value"
                nameKey="name"
                innerRadius={60}
                outerRadius={95}
                paddingAngle={3}
              >
                {dist.map((e) => (
                  <Cell key={e.name} fill={e.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Panel>
        <Panel
          title="Exposure by Site"
          description="Value forecast to go unsold, and high-risk batch count"
        >
          {bySite.length === 0 ? (
            <p className="text-sm text-muted-foreground py-16 text-center">
              No site has stock at risk.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={bySite}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="site"
                  stroke="var(--color-muted-foreground)"
                  fontSize={11}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={50}
                />
                <YAxis
                  yAxisId="v"
                  stroke="var(--color-muted-foreground)"
                  fontSize={12}
                  tickFormatter={(v) => `£${v}`}
                />
                <YAxis
                  yAxisId="n"
                  orientation="right"
                  stroke="var(--color-muted-foreground)"
                  fontSize={12}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar
                  yAxisId="v"
                  dataKey="Value at risk"
                  fill="var(--color-chart-5)"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  yAxisId="n"
                  dataKey="High-risk batches"
                  fill="var(--color-chart-4)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="font-display font-semibold">Top at-risk batches</h3>
        </div>
        <TableWrap>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium">Margin impact</th>
                <th className="px-4 py-3 font-medium">Why</th>
                <th className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {top.map((b) => (
                <tr key={b.id} className="hover:bg-muted/40 align-top">
                  <td className="px-4 py-3">
                    <Link
                      to="/inventory"
                      search={{ id: b.id }}
                      className="font-medium hover:text-primary"
                    >
                      {b.product}
                    </Link>
                    <div className="text-xs text-muted-foreground">{b.site?.name}</div>
                  </td>
                  <td className="px-4 py-3">
                    <ScorePill score={b.p.score} />
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {b.p.risk === "Expired" ? (
                      <span className="text-destructive font-medium">
                        {gbp(b.quantity * b.unitPrice, 2)}
                      </span>
                    ) : b.p.valueAtRisk > 0 ? (
                      <span className="text-destructive font-medium">
                        {gbp(b.p.valueAtRisk, 2)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Quality risk</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground max-w-xs">{b.p.reason}</td>
                  <td className="px-4 py-3">
                    <div className="mb-2">
                      <StatusBadge status={b.p.action} />
                    </div>
                    <BatchActions batch={b} compact />
                  </td>
                </tr>
              ))}
              {top.length === 0 && (
                <EmptyRow cols={5}>Nothing at risk. Every batch is on track.</EmptyRow>
              )}
            </tbody>
          </table>
        </TableWrap>
      </div>
    </div>
  );
}
