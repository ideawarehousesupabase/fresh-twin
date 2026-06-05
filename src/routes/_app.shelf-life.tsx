import { createFileRoute } from "@tanstack/react-router";
import { Sparkles, TrendingUp, AlertTriangle, Zap } from "lucide-react";
import { PageHeader, StatusBadge, ScorePill, KpiCard } from "@/components/ui-kit";
import { shelfLifeFlagship } from "@/lib/mock-data";

export const Route = createFileRoute("/_app/shelf-life")({
  head: () => ({ meta: [{ title: "Shelf-Life Intelligence – FreshTwin" }] }),
  component: ShelfLifePage,
});

function ShelfLifePage() {
  const avg = Math.round(shelfLifeFlagship.reduce((a, b) => a + b.score, 0) / shelfLifeFlagship.length);
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border p-8 gradient-brand text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.2),transparent_60%)]" />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> Flagship intelligence
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold">Shelf-Life Intelligence</h1>
          <p className="mt-2 text-white/85 max-w-xl">
            Per-SKU freshness scoring that anticipates spoilage, protects margin and powers FEFO decisions
            across every site in your network.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Avg Shelf-Life Score" value={avg} icon={Sparkles} tone="default" />
        <KpiCard label="Trending Up" value={142} icon={TrendingUp} tone="success" delta="SKUs improving" />
        <KpiCard label="At-Risk SKUs" value={shelfLifeFlagship.filter((s) => s.risk === "High").length} icon={AlertTriangle} tone="danger" />
        <KpiCard label="Auto-Actions Today" value={48} icon={Zap} tone="info" />
      </div>

      <div>
        <h3 className="font-display font-semibold mb-3">Live recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {shelfLifeFlagship.map((s) => (
            <div key={s.product} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between">
                <div className="font-medium">{s.product}</div>
                <ScorePill score={s.score} />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Risk</span>
                <StatusBadge status={s.risk} />
              </div>
              <div className="mt-4 rounded-lg bg-muted/60 p-3">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Recommendation</div>
                <div className="text-sm font-medium mt-1">{s.action}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border"><h3 className="font-display font-semibold">All scored SKUs</h3></div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Shelf-Life Score</th>
              <th className="px-4 py-3 font-medium">Risk Level</th>
              <th className="px-4 py-3 font-medium">Recommended Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {shelfLifeFlagship.map((s) => (
              <tr key={s.product} className="hover:bg-muted/40">
                <td className="px-4 py-3 font-medium">{s.product}</td>
                <td className="px-4 py-3"><ScorePill score={s.score} /></td>
                <td className="px-4 py-3"><StatusBadge status={s.risk} /></td>
                <td className="px-4 py-3 text-muted-foreground">{s.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
