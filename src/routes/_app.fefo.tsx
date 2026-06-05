import { createFileRoute } from "@tanstack/react-router";
import { ArrowRightLeft, Clock, Flame, CheckCircle2 } from "lucide-react";
import { PageHeader, StatusBadge, KpiCard } from "@/components/ui-kit";
import { fefoRecommendations } from "@/lib/mock-data";

export const Route = createFileRoute("/_app/fefo")({
  head: () => ({ meta: [{ title: "FEFO Recommendations – FreshTwin" }] }),
  component: FEFOPage,
});

function FEFOPage() {
  const highPriority = fefoRecommendations.filter((f) => f.priority === "High");
  return (
    <div className="space-y-6">
      <PageHeader title="FEFO Recommendations" description="First Expired, First Out — automated rotation guidance to maximize sell-through." />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Active Recommendations" value={fefoRecommendations.length} icon={ArrowRightLeft} />
        <KpiCard label="High Priority" value={highPriority.length} icon={Flame} tone="danger" />
        <KpiCard label="Expiring This Week" value={4} icon={Clock} tone="warning" />
        <KpiCard label="Completed Today" value={29} icon={CheckCircle2} tone="success" />
      </div>

      <div>
        <h3 className="font-display font-semibold mb-3">Priority recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {highPriority.map((f) => (
            <div key={f.product} className="rounded-xl border border-border bg-card p-5 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-destructive" />
              <StatusBadge status={f.priority} />
              <div className="mt-3 font-display text-lg font-semibold">{f.product}</div>
              <div className="text-xs text-muted-foreground mt-1">Expires {f.expiry}</div>
              <div className="mt-4 rounded-lg bg-destructive/10 text-destructive p-3 text-sm font-medium">{f.action}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border"><h3 className="font-display font-semibold">All FEFO recommendations</h3></div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Expiry Date</th>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">Recommended Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {fefoRecommendations.map((f) => (
              <tr key={f.product} className="hover:bg-muted/40">
                <td className="px-4 py-3 font-medium">{f.product}</td>
                <td className="px-4 py-3 tabular-nums text-muted-foreground">{f.expiry}</td>
                <td className="px-4 py-3"><StatusBadge status={f.priority} /></td>
                <td className="px-4 py-3 text-muted-foreground">{f.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
