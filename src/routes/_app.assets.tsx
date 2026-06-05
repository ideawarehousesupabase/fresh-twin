import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Thermometer, CheckCircle2, AlertCircle, AlertTriangle } from "lucide-react";
import { PageHeader, StatusBadge, KpiCard } from "@/components/ui-kit";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { assets } from "@/lib/mock-data";

export const Route = createFileRoute("/_app/assets")({
  head: () => ({ meta: [{ title: "Assets – FreshTwin" }] }),
  component: AssetsPage,
});

function AssetsPage() {
  const [selected, setSelected] = useState<typeof assets[number] | null>(null);

  const healthy = assets.filter((a) => a.health === "Healthy").length;
  const warning = assets.filter((a) => a.health === "Warning").length;
  const attention = assets.filter((a) => a.health === "Attention Required").length;

  return (
    <div className="space-y-6">
      <PageHeader title="Cold-Chain Assets" description="Refrigeration, freezer, display and storage units across all sites." />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Total Assets" value={assets.length} icon={Thermometer} />
        <KpiCard label="Healthy" value={healthy} icon={CheckCircle2} tone="success" />
        <KpiCard label="Warning" value={warning} icon={AlertCircle} tone="warning" />
        <KpiCard label="Attention Required" value={attention} icon={AlertTriangle} tone="danger" />
      </div>

      <div>
        <h3 className="font-display font-semibold mb-3">Featured assets</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {assets.slice(0, 4).map((a) => (
            <button key={a.id} onClick={() => setSelected(a)} className="text-left rounded-xl border border-border bg-card p-5 hover:border-primary/40 hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Thermometer className="h-5 w-5" />
                </div>
                <StatusBadge status={a.health} />
              </div>
              <div className="mt-4 font-medium">{a.name}</div>
              <div className="text-xs text-muted-foreground">{a.type} · {a.site}</div>
              <div className="mt-3 font-display text-xl font-semibold">{a.temp}</div>
              <div className="text-xs text-muted-foreground">Current temperature</div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border"><h3 className="font-display font-semibold">All assets</h3></div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium">Asset</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Site</th>
              <th className="px-4 py-3 font-medium">Temperature</th>
              <th className="px-4 py-3 font-medium">Health</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {assets.map((a) => (
              <tr key={a.id} className="hover:bg-muted/40 cursor-pointer" onClick={() => setSelected(a)}>
                <td className="px-4 py-3">
                  <div className="font-medium">{a.name}</div>
                  <div className="text-xs text-muted-foreground">{a.id}</div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{a.type}</td>
                <td className="px-4 py-3 text-muted-foreground">{a.site}</td>
                <td className="px-4 py-3 tabular-nums">{a.temp}</td>
                <td className="px-4 py-3"><StatusBadge status={a.health} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Sheet open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-md">
          {selected && (
            <>
              <SheetHeader><SheetTitle>{selected.name}</SheetTitle></SheetHeader>
              <div className="mt-6 space-y-4">
                <div className="rounded-lg border border-border p-4">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Current temperature</div>
                  <div className="font-display text-3xl font-semibold mt-1">{selected.temp}</div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Detail label="Type" value={selected.type} />
                  <Detail label="Site" value={selected.site} />
                  <Detail label="Asset ID" value={selected.id} />
                  <Detail label="Health" value={selected.health} />
                </div>
                <div className="rounded-lg border border-border p-4">
                  <div className="text-sm font-medium mb-2">Recent inspection notes</div>
                  <ul className="text-xs text-muted-foreground space-y-1.5">
                    <li>• Temperature stability within tolerance over the last 24h.</li>
                    <li>• Door-open events: 14 today (normal range).</li>
                    <li>• Last maintenance: 12 days ago.</li>
                  </ul>
                </div>
                <Button className="w-full">Schedule inspection</Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm font-medium mt-1">{value}</div>
    </div>
  );
}
