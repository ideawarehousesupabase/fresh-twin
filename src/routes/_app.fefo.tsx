import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { ArrowRightLeft, Clock, Flame, CheckCircle2, Shuffle } from "lucide-react";
import { PageHeader, StatusBadge, KpiCard, EmptyRow, TableWrap } from "@/components/ui-kit";
import { BatchActions, BatchDetail } from "@/components/BatchDetail";
import { useTwin, fmtDate, type BatchView } from "@/lib/twin/view";
import { fmtDays, type Risk } from "@/lib/twin/engine";
import { idSearch } from "@/lib/twin/search";

export const Route = createFileRoute("/_app/fefo")({
  head: () => ({ meta: [{ title: "FEFO Recommendations – FreshTwin" }] }),
  validateSearch: idSearch,
  component: FEFOPage,
});

const priorityOf = (r: Risk) =>
  r === "High" || r === "Expired" ? "High" : r === "Medium" ? "Medium" : "Low";

function FEFOPage() {
  const t = useTwin();
  const { id } = Route.useSearch();
  const navigate = useNavigate({ from: "/fefo" });
  const select = (batchId?: string) =>
    navigate({ search: batchId ? { id: batchId } : {}, replace: true });

  const queue = t.batches.filter((b) => b.p.action !== "Continue Monitoring");
  const high = queue.filter((b) => priorityOf(b.p.risk) === "High");
  const thisWeek = t.batches.filter(
    (b) => b.p.effectiveRemainingDays > 0 && b.p.effectiveRemainingDays <= 7,
  ).length;

  // Dynamic FEFO: where the same product sits in several batches at one site, sell in order of
  // *predicted* expiry. Flag groups where that differs from the printed-date order.
  const reorders = useMemo(() => {
    const groups = new Map<string, BatchView[]>();
    for (const b of t.batches) {
      if (b.p.risk === "Expired") continue;
      const key = `${b.site?.id}|${b.product.toLowerCase()}`;
      groups.set(key, [...(groups.get(key) ?? []), b]);
    }
    const out: { product: string; site: string; byLabel: BatchView[]; byTwin: BatchView[] }[] = [];
    for (const g of groups.values()) {
      if (g.length < 2) continue;
      const byLabel = [...g].sort((a, b) => a.labelExpiry - b.labelExpiry);
      const byTwin = [...g].sort((a, b) => a.p.effectiveRemainingDays - b.p.effectiveRemainingDays);
      if (byLabel[0].id !== byTwin[0].id)
        out.push({ product: g[0].product, site: g[0].site?.name ?? "", byLabel, byTwin });
    }
    return out;
  }, [t.batches]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="FEFO Recommendations"
        description="First Expired, First Out, using the twin's predicted expiry rather than the printed date. Mark actions done as staff complete them."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Open Actions" value={queue.length} icon={ArrowRightLeft} />
        <KpiCard label="High Priority" value={high.length} icon={Flame} tone="danger" />
        <KpiCard label="Sellable Life ≤ 7 days" value={thisWeek} icon={Clock} tone="warning" />
        <KpiCard
          label="Completed Today"
          value={t.kpis.actionsToday}
          icon={CheckCircle2}
          tone="success"
        />
      </div>

      {reorders.length > 0 && (
        <div>
          <h3 className="font-display font-semibold mb-1 flex items-center gap-2">
            <Shuffle className="h-4 w-4 text-primary" /> Rotation order changed by the twin
          </h3>
          <p className="text-xs text-muted-foreground mb-3">
            Same product, same site: a newer-dated batch will spoil first because of how it was
            stored. Sell it first.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reorders.map((r) => (
              <div
                key={r.product + r.site}
                className="rounded-xl border border-primary/30 bg-primary/5 p-5"
              >
                <div className="font-display font-semibold">{r.product}</div>
                <div className="text-xs text-muted-foreground">{r.site}</div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="uppercase tracking-wider text-muted-foreground mb-1">
                      By label date
                    </div>
                    <ol className="space-y-1 list-decimal list-inside">
                      {r.byLabel.map((b) => (
                        <li key={b.id}>
                          {b.asset?.name} · {fmtDate(b.labelExpiry)}
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <div className="uppercase tracking-wider text-primary mb-1">
                      By twin (sell in this order)
                    </div>
                    <ol className="space-y-1 list-decimal list-inside font-medium">
                      {r.byTwin.map((b) => (
                        <li key={b.id}>
                          <button className="hover:underline" onClick={() => select(b.id)}>
                            {b.asset?.name} · {fmtDays(b.p.effectiveRemainingDays)} left
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="font-display font-semibold mb-3">Priority actions</h3>
        {high.length === 0 ? (
          <p className="text-sm text-muted-foreground rounded-xl border border-dashed border-border p-6 text-center">
            No high-priority actions. Nice work.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {high.slice(0, 6).map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-border bg-card p-5 relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-destructive" />
                <div className="flex items-center justify-between">
                  <StatusBadge status={b.p.risk === "Expired" ? "Expired" : "High"} />
                  <button
                    className="text-xs text-primary hover:underline"
                    onClick={() => select(b.id)}
                  >
                    Details
                  </button>
                </div>
                <div className="mt-3 font-display text-lg font-semibold">{b.product}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {b.site?.name} · {b.asset?.name}
                </div>
                <div className="text-xs text-muted-foreground">
                  {b.p.effectiveRemainingDays > 0
                    ? `Sellable for ${fmtDays(b.p.effectiveRemainingDays)}`
                    : "No sellable life left"}{" "}
                  · {b.quantity} units
                </div>
                <div className="mt-4 rounded-lg bg-destructive/10 text-destructive p-3 text-sm">
                  <div className="font-medium">{b.p.action}</div>
                  <div className="text-xs mt-0.5 opacity-90">{b.p.reason}</div>
                </div>
                <div className="mt-4">
                  <BatchActions batch={b} compact />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="font-display font-semibold">Rotation queue ({queue.length})</h3>
        </div>
        <TableWrap>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Sell within</th>
                <th className="px-4 py-3 font-medium">Priority</th>
                <th className="px-4 py-3 font-medium">Recommended action</th>
                <th className="px-4 py-3 font-medium text-right">Mark done</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {queue.map((b) => (
                <tr key={b.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <button
                      className="font-medium hover:text-primary text-left"
                      onClick={() => select(b.id)}
                    >
                      {b.product}
                    </button>
                    <div className="text-xs text-muted-foreground">
                      {b.site?.name} · {b.asset?.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {b.p.effectiveRemainingDays > 0
                      ? fmtDays(b.p.effectiveRemainingDays)
                      : "Expired"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={priorityOf(b.p.risk)} />
                  </td>
                  <td className="px-4 py-3">
                    <div>{b.p.action}</div>
                    <div className="text-xs text-muted-foreground">{b.p.reason}</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <BatchActions batch={b} compact />
                  </td>
                </tr>
              ))}
              {queue.length === 0 && (
                <EmptyRow cols={5}>Queue is empty. All stock is on track.</EmptyRow>
              )}
            </tbody>
          </table>
        </TableWrap>
      </div>

      <BatchDetail
        batch={id ? t.batches.find((b) => b.id === id) : undefined}
        onClose={() => select()}
      />
    </div>
  );
}
