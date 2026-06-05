import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PageHeader, StatusBadge, ScorePill } from "@/components/ui-kit";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inventory } from "@/lib/mock-data";

export const Route = createFileRoute("/_app/inventory")({
  head: () => ({ meta: [{ title: "Inventory – FreshTwin" }] }),
  component: InventoryPage,
});

function InventoryPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [risk, setRisk] = useState("all");
  const [selected, setSelected] = useState<typeof inventory[number] | null>(null);

  const filtered = useMemo(() => inventory.filter((p) => {
    return (
      p.product.toLowerCase().includes(q.toLowerCase()) &&
      (cat === "all" || p.category === cat) &&
      (risk === "all" || p.risk === risk)
    );
  }), [q, cat, risk]);

  return (
    <div className="space-y-6">
      <PageHeader title="Monitored Inventory" description="Perishable SKU intelligence across categories with live shelf-life scoring." />

      <div className="rounded-xl border border-border bg-card">
        <div className="p-4 flex flex-wrap gap-3 border-b border-border">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search products..." className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {["Dairy", "Meat", "Produce", "Frozen Foods", "Deli"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={risk} onValueChange={setRisk}>
            <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All risk</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="High">High</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Qty</th>
              <th className="px-4 py-3 font-medium">Expiry</th>
              <th className="px-4 py-3 font-medium">Shelf-Life</th>
              <th className="px-4 py-3 font-medium">Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-muted/40 cursor-pointer" onClick={() => setSelected(p)}>
                <td className="px-4 py-3 font-medium">{p.product}</td>
                <td className="px-4 py-3 text-muted-foreground">{p.category}</td>
                <td className="px-4 py-3 tabular-nums">{p.quantity}</td>
                <td className="px-4 py-3 text-muted-foreground tabular-nums">{p.expiry}</td>
                <td className="px-4 py-3"><ScorePill score={p.score} /></td>
                <td className="px-4 py-3"><StatusBadge status={p.risk} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader><DialogTitle>{selected.product}</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 gap-3">
                <Cell label="Category" value={selected.category} />
                <Cell label="Quantity" value={String(selected.quantity)} />
                <Cell label="Expiry" value={selected.expiry} />
                <Cell label="Shelf-Life Score" value={String(selected.score)} />
                <Cell label="Risk" value={selected.risk} />
                <Cell label="SKU" value={selected.id} />
              </div>
              <div className="rounded-lg border border-border p-4 mt-2">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Recommendation</div>
                <div className="mt-1 text-sm">
                  {selected.risk === "High" ? "Immediate review – rotate or discount within 24 hours."
                    : selected.risk === "Medium" ? "Prioritize this SKU for front-of-shelf placement."
                    : "Continue monitoring under standard FEFO rotation."}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm font-medium mt-1">{value}</div>
    </div>
  );
}
