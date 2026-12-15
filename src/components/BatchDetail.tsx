import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, PackageX, ShoppingCart, XCircle, Pencil } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field, ScorePill, StatusBadge } from "@/components/ui-kit";
import { fmtDays } from "@/lib/twin/engine";
import { act } from "@/lib/twin/act";
import { twin, type BatchOutcome } from "@/lib/twin/store";
import { fmtDate, gbp, type BatchView } from "@/lib/twin/view";

export function BatchActions({ batch, compact }: { batch: BatchView; compact?: boolean }) {
  const [busy, setBusy] = useState(false);
  const run = async (o: BatchOutcome) => {
    setBusy(true);
    await act(twin.applyBatchAction(batch.id, o), (msg) => msg);
    setBusy(false);
  };
  const size = compact ? "sm" : "default";
  if (batch.p.action === "Immediate Review") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button size={size} disabled={busy} onClick={() => run("Passed QC")}>
          <CheckCircle2 className="h-4 w-4 mr-1.5" /> Passed QC
        </Button>
        <Button size={size} variant="destructive" disabled={busy} onClick={() => run("Failed QC")}>
          <XCircle className="h-4 w-4 mr-1.5" /> Failed, remove
        </Button>
      </div>
    );
  }
  if (batch.p.action === "Continue Monitoring")
    return compact ? <span className="text-xs text-muted-foreground">No action</span> : null;
  return (
    <Button
      size={size}
      variant={batch.p.action === "Remove From Sale" ? "destructive" : "default"}
      disabled={busy}
      onClick={() => run(batch.p.action)}
    >
      <CheckCircle2 className="h-4 w-4 mr-1.5" /> Done: {batch.p.action}
    </Button>
  );
}

export function BatchDetail({ batch, onClose }: { batch?: BatchView; onClose: () => void }) {
  const [shown, setShown] = useState(batch);
  useEffect(() => {
    if (batch) setShown(batch);
  }, [batch]);
  const b = batch ?? shown;
  const p = b?.p;
  const lifeUsed = useMemo(
    () => (p ? Math.min(100, Math.max(0, Math.round(p.consumedFraction * 100))) : 0),
    [p],
  );

  const [editing, setEditing] = useState(false);
  const [count, setCount] = useState({ quantity: "", dailySales: "" });
  useEffect(() => {
    setEditing(false);
  }, [batch?.id]);

  const run = async (o: BatchOutcome) => {
    if (!b) return;
    const ok = await act(twin.applyBatchAction(b.id, o), (msg) => msg);
    if (ok && (o === "Sold Out" || o === "Remove From Sale")) onClose();
  };

  const saveCount = async () => {
    if (!b) return;
    const quantity = Number(count.quantity);
    const dailySales = Number(count.dailySales);
    if (count.quantity.trim() === "" || !Number.isInteger(quantity) || quantity < 0)
      return toast.error("Units on hand must be a whole number");
    if (!(dailySales > 0)) return toast.error("Daily sales must be above zero");
    if (quantity === 0) {
      if (await act(twin.applyBatchAction(b.id, "Sold Out"), (msg) => msg)) onClose();
      return;
    }
    if (await act(twin.updateBatch(b.id, { quantity, dailySales }), "Stock count updated"))
      setEditing(false);
  };

  return (
    <Dialog open={!!batch} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        {b && p && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                {b.product} <ScorePill score={p.score} />
              </DialogTitle>
              <DialogDescription>
                {b.category} ·{" "}
                {b.asset ? (
                  <Link
                    to="/assets"
                    search={{ id: b.asset.id }}
                    className="text-primary hover:underline"
                  >
                    {b.asset.name}
                  </Link>
                ) : (
                  "Unknown asset"
                )}{" "}
                · {b.site?.name}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Shelf-life twin
                </div>
                <StatusBadge status={p.risk} />
              </div>
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Life used: {lifeUsed}%</span>
                  <span>Spoiling at {p.currentRate.toFixed(2)}× nominal speed now</span>
                </div>
                <Progress value={lifeUsed} />
              </div>
              {p.coverage < 0.5 && (
                <p className="text-xs text-warning">
                  Only {Math.round(p.coverage * 100)}% of this batch's time in storage has logged
                  temperatures; gaps are assumed to be at label conditions. Log more readings for a
                  sharper prediction.
                </p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <Field
                  label="Label says"
                  value={
                    p.labelRemainingDays > 0
                      ? `${fmtDays(p.labelRemainingDays)} left · ${fmtDate(b.labelExpiry)}`
                      : `Expired ${fmtDate(b.labelExpiry)}`
                  }
                />
                <Field
                  label="Twin predicts"
                  value={
                    <span className={p.hiddenRisk ? "text-destructive" : undefined}>
                      {p.predictedRemainingDays > 0
                        ? `${fmtDays(p.predictedRemainingDays)} left`
                        : "Spoiled"}
                    </span>
                  }
                />
                <Field
                  label="Shelf-Life Gap"
                  value={
                    p.hiddenRisk ? (
                      <span className="text-destructive">Spoils {fmtDays(p.gapDays)} early</span>
                    ) : p.gapDays < 0 ? (
                      "None (stored well)"
                    ) : (
                      "Negligible"
                    )
                  }
                />
                <Field
                  label="On hand"
                  value={`${b.quantity} units · ${gbp(b.quantity * b.unitPrice, 2)}`}
                />
                <Field
                  label="Selling"
                  value={`${p.effectiveDailySales.toFixed(1)}/day${b.movedToFront ? " · front" : ""}${b.discounted ? " · discounted" : ""}`}
                />
                <Field
                  label="Unsold at expiry"
                  value={
                    p.unsoldAtExpiry ? (
                      <span className="text-destructive">
                        {p.unsoldAtExpiry} units · {gbp(p.valueAtRisk, 2)}
                      </span>
                    ) : (
                      "None"
                    )
                  }
                />
              </div>
            </div>

            <div className="rounded-lg border border-border p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                Recommendation
              </div>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge status={p.action} />
              </div>
              <p className="text-sm mt-2">{p.reason}</p>
              <div className="mt-4">
                <BatchActions batch={b} />
              </div>
            </div>

            {editing && (
              <div className="rounded-lg border border-border p-4">
                <div className="text-sm font-medium mb-3">Update stock count</div>
                <div className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
                  <div className="space-y-1">
                    <Label className="text-xs">Units on hand</Label>
                    <Input
                      type="number"
                      min={0}
                      value={count.quantity}
                      onChange={(e) => setCount({ ...count, quantity: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Expected sales / day</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.5"
                      value={count.dailySales}
                      onChange={(e) => setCount({ ...count, dailySales: e.target.value })}
                    />
                  </div>
                  <Button onClick={saveCount}>Save</Button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  The twin recalculates unsold units and value at risk immediately. Setting units to
                  0 marks the batch as sold out.
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              {!editing && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCount({ quantity: String(b.quantity), dailySales: String(b.dailySales) });
                    setEditing(true);
                  }}
                >
                  <Pencil className="h-4 w-4 mr-1.5" /> Update count
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => run("Sold Out")}>
                <ShoppingCart className="h-4 w-4 mr-1.5" /> Sold out
              </Button>
              {p.action !== "Remove From Sale" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => run("Remove From Sale")}
                >
                  <PackageX className="h-4 w-4 mr-1.5" /> Write off
                </Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
