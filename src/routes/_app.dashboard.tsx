import { createFileRoute } from "@tanstack/react-router";
import {
  Building2, Thermometer, Package, AlertTriangle, Leaf, ShieldCheck,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from "recharts";
import { KpiCard, PageHeader } from "@/components/ui-kit";
import {
  kpis, spoilageRiskTrend, inventoryHealth, categoryBreakdown, recentActivity,
} from "@/lib/mock-data";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard – FreshTwin" }] }),
  component: Dashboard,
});

function Dashboard() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Overview"
        description="High-level health of cold-chain infrastructure, perishable inventory and compliance across all sites."
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard label="Total Sites" value={kpis.totalSites} icon={Building2} tone="info" delta="+4 this quarter" />
        <KpiCard label="Refrigeration Assets" value={kpis.refrigerationAssets.toLocaleString()} icon={Thermometer} tone="default" delta="98.2% online" />
        <KpiCard label="Products Monitored" value={kpis.productsMonitored.toLocaleString()} icon={Package} tone="default" delta="Live SKUs" />
        <KpiCard label="High Risk Products" value={kpis.highRiskProducts} icon={AlertTriangle} tone="danger" delta="↓ 12% vs last week" />
        <KpiCard label="Waste Prevented" value={kpis.wastePrevented} icon={Leaf} tone="success" delta="This month" />
        <KpiCard label="Compliance Score" value={`${kpis.complianceScore}%`} icon={ShieldCheck} tone="success" delta="Audit-ready" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-display font-semibold">Spoilage Risk Trend</h3>
              <p className="text-xs text-muted-foreground">7-day risk vs prevention events</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={spoilageRiskTrend}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-chart-5)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--color-chart-5)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-chart-2)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--color-chart-2)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Area type="monotone" dataKey="risk" stroke="var(--color-chart-5)" fill="url(#g1)" strokeWidth={2} name="Risk Events" />
              <Area type="monotone" dataKey="prevented" stroke="var(--color-chart-2)" fill="url(#g2)" strokeWidth={2} name="Prevented" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-display font-semibold">Inventory Health</h3>
          <p className="text-xs text-muted-foreground mb-4">Distribution across all SKUs</p>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={inventoryHealth} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={4}>
                {inventoryHealth.map((e, i) => (<Cell key={i} fill={e.color} />))}
              </Pie>
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {inventoryHealth.map((i) => (
              <div key={i.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} />
                  {i.name}
                </div>
                <span className="font-medium tabular-nums">{i.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-6">
          <h3 className="font-display font-semibold mb-1">Product Category Breakdown</h3>
          <p className="text-xs text-muted-foreground mb-4">Monitored SKUs by category</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={categoryBreakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="category" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Bar dataKey="count" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-display font-semibold mb-4">Recent Activity</h3>
          <ul className="space-y-4">
            {recentActivity.map((a) => (
              <li key={a.id} className="flex gap-3">
                <div className={`mt-1 h-2 w-2 rounded-full ${
                  a.type === "risk" ? "bg-destructive" :
                  a.type === "fefo" ? "bg-warning" :
                  a.type === "compliance" ? "bg-info" : "bg-success"
                }`} />
                <div className="flex-1">
                  <div className="text-sm">{a.title}</div>
                  <div className="text-xs text-muted-foreground">{a.time}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
