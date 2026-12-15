import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, StatusBadge, ScorePill, EmptyRow, TableWrap } from "@/components/ui-kit";
import { BatchDetail } from "@/components/BatchDetail";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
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
import { act } from "@/lib/twin/act";
import { twin } from "@/lib/twin/store";
import { useTwin, fmtDate, gbp, DAY } from "@/lib/twin/view";
import { CATEGORY_PROFILES, fmtDays, isCompatible } from "@/lib/twin/engine";
import { idSearch } from "@/lib/twin/search";
import { CATEGORIES, type Category } from "@/lib/twin/types";

export const Route = createFileRoute("/_app/inventory")({
  head: () => ({ meta: [{ title: "Inventory – FreshTwin" }] }),
  validateSearch: idSearch,
  component: InventoryPage,
});

function InventoryPage() {
  const t = useTwin();
  const { id } = Route.useSearch();
  const navigate = useNavigate({ from: "/inventory" });
  const [q, setQ] = useState("");
  const [site, setSite] = useState("all");
  const [cat, setCat] = useState("all");
  const [risk, setRisk] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const select = (batchId?: string) =>
    navigate({ search: batchId ? { id: batchId } : {}, replace: true });

  const filtered = useMemo(
    () =>
      t.batches.filter((b) => {
        const needle = q.toLowerCase();
        return (
          (b.product.toLowerCase().includes(needle) || b.id.toLowerCase().includes(needle)) &&
          (site === "all" || b.site?.id === site) &&
          (cat === "all" || b.category === cat) &&
          (risk === "all" || b.p.risk === risk)
        );
      }),
    [t.batches, q, site, cat, risk],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitored Inventory"
        description="Every perishable batch, scored live by the shelf-life twin from the temperature history of the unit it's stored in."
        actions={
          <Button onClick={() => setAddOpen(true)} disabled={!t.assets.length}>
            <Plus className="h-4 w-4 mr-2" /> Receive stock
          </Button>
        }
      />

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 flex flex-wrap gap-3 border-b border-border">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              className="pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select value={site} onValueChange={setSite}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sites</SelectItem>
              {t.sites.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className="w-[170px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={risk} onValueChange={setRisk}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All risk</SelectItem>
              {["Low", "Medium", "High", "Expired"].map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <TableWrap>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Qty</th>
                <th className="px-4 py-3 font-medium">Label expiry</th>
                <th className="px-4 py-3 font-medium">Predicted life</th>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((b) => (
                <tr
                  key={b.id}
                  className="hover:bg-muted/40 cursor-pointer"
                  onClick={() => select(b.id)}
                >
                  <td className="px-4 py-3">
                    <div className="font-medium">{b.product}</div>
                    <div className="text-xs text-muted-foreground">{b.category}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-muted-foreground">{b.site?.name}</div>
                    <div className="text-xs text-muted-foreground">{b.asset?.name}</div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{b.quantity}</td>
                  <td className="px-4 py-3 text-muted-foreground tabular-nums whitespace-nowrap">
                    {fmtDate(b.labelExpiry)}
                  </td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                    {b.p.effectiveRemainingDays > 0 ? fmtDays(b.p.effectiveRemainingDays) : "—"}
                    {b.p.hiddenRisk && b.p.risk !== "Expired" && (
                      <span className="ml-1.5 text-xs text-destructive">
                        ({fmtDays(b.p.gapDays)} early)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <ScorePill score={b.p.score} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.p.risk} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <EmptyRow cols={7}>
                  {t.batches.length
                    ? "No batches match your filters."
                    : t.assets.length
                      ? "No stock yet. Receive a delivery, or import stock from CSV on the Data Import page."
                      : "Add your sites and cold-chain assets first, then receive stock into them."}
                </EmptyRow>
              )}
            </tbody>
          </table>
        </TableWrap>
        <div className="px-4 py-3 border-t border-border text-xs text-muted-foreground">
          {filtered.length} batches ·{" "}
          {filtered.reduce((s, b) => s + b.quantity, 0).toLocaleString()} units ·{" "}
          {gbp(filtered.reduce((s, b) => s + b.p.valueAtRisk, 0))} at risk of going unsold
        </div>
      </div>

      <BatchDetail
        batch={id ? t.batches.find((b) => b.id === id) : undefined}
        onClose={() => select()}
      />
      <ReceiveDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}

const toDateInput = (t: number) =>
  new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function ReceiveDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useTwin();
  const [form, setForm] = useState({
    product: "",
    category: "Dairy" as Category,
    assetId: "",
    quantity: "50",
    unitPrice: "1.50",
    dailySales: "10",
    labelExpiry: toDateInput(Date.now() + 10 * DAY),
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const assets = t.assets.filter((a) => isCompatible(form.category, a.type));

  const submit = async () => {
    const quantity = Number(form.quantity);
    const unitPrice = Number(form.unitPrice);
    const dailySales = Number(form.dailySales);
    const expiry = new Date(`${form.labelExpiry}T23:59:00`).getTime();
    if (!form.product.trim()) return toast.error("Product name is required");
    if (!form.assetId) return toast.error("Choose where the stock is stored");
    if (!(quantity > 0) || !(unitPrice >= 0) || !(dailySales > 0))
      return toast.error("Quantity, price and sales rate must be positive numbers");
    if (!(expiry > Date.now())) return toast.error("Label expiry must be in the future");
    const ok = await act(
      twin.addBatch({
        product: form.product.trim(),
        category: form.category,
        assetId: form.assetId,
        quantity,
        unitPrice,
        dailySales,
        receivedAt: Date.now(),
        labelExpiry: expiry,
      }),
      `${quantity} × ${form.product.trim()} received`,
    );
    if (!ok) return;
    set({ product: "" });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Receive stock</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2 col-span-2">
            <Label>Product</Label>
            <Input
              value={form.product}
              onChange={(e) => set({ product: e.target.value })}
              placeholder="e.g. Semi-Skimmed Milk 1L"
            />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={form.category}
              onValueChange={(v) => {
                const c = v as Category;
                set({
                  category: c,
                  assetId: "",
                  labelExpiry: toDateInput(Date.now() + CATEGORY_PROFILES[c].defaultLifeDays * DAY),
                });
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Stored in</Label>
            <Select value={form.assetId} onValueChange={(v) => set({ assetId: v })}>
              <SelectTrigger>
                <SelectValue placeholder={assets.length ? "Choose unit" : "No suitable unit"} />
              </SelectTrigger>
              <SelectContent>
                {assets.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name} · {a.site?.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Quantity (units)</Label>
            <Input
              type="number"
              min={1}
              value={form.quantity}
              onChange={(e) => set({ quantity: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Unit price (£)</Label>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={form.unitPrice}
              onChange={(e) => set({ unitPrice: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Expected sales / day</Label>
            <Input
              type="number"
              min={0.1}
              step="0.5"
              value={form.dailySales}
              onChange={(e) => set({ dailySales: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Label expiry</Label>
            <Input
              type="date"
              value={form.labelExpiry}
              onChange={(e) => set({ labelExpiry: e.target.value })}
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          The twin assumes the label life holds at {CATEGORY_PROFILES[form.category].refTemp}°C and
          adjusts it using the unit's live temperature.
        </p>
        <DialogFooter>
          <Button onClick={submit}>Receive</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
