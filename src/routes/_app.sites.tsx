import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, StatusBadge, EmptyRow, TableWrap, ScorePill } from "@/components/ui-kit";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { act } from "@/lib/twin/act";
import { twin } from "@/lib/twin/store";
import { useTwin, gbp, type SiteView } from "@/lib/twin/view";
import { idSearch } from "@/lib/twin/search";
import { SITE_STATUSES, SITE_TYPES, type Site } from "@/lib/twin/types";

export const Route = createFileRoute("/_app/sites")({
  head: () => ({ meta: [{ title: "Sites – FreshTwin" }] }),
  validateSearch: idSearch,
  component: SitesPage,
});

const EMPTY: Omit<Site, "id"> = {
  name: "",
  type: "Grocery Store",
  location: "",
  status: "Operational",
};

function SitesPage() {
  const t = useTwin();
  const { id } = Route.useSearch();
  const navigate = useNavigate({ from: "/sites" });
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [form, setForm] = useState<{ open: boolean; site: Omit<Site, "id"> & { id?: string } }>({
    open: false,
    site: EMPTY,
  });
  const [confirmDelete, setConfirmDelete] = useState<SiteView | null>(null);

  const viewSite = id ? t.sites.find((s) => s.id === id) : undefined;
  const setView = (siteId?: string) =>
    navigate({ search: siteId ? { id: siteId } : {}, replace: true });

  const filtered = useMemo(
    () =>
      t.sites.filter((s) => {
        const needle = q.toLowerCase();
        const matches =
          s.name.toLowerCase().includes(needle) ||
          s.location.toLowerCase().includes(needle) ||
          s.id.toLowerCase().includes(needle);
        return matches && (type === "all" || s.type === type);
      }),
    [t.sites, q, type],
  );

  const save = async () => {
    const s = form.site;
    if (!s.name.trim() || !s.location.trim())
      return toast.error("Site name and location are required");
    const data = { ...s, name: s.name.trim(), location: s.location.trim() };
    const ok = s.id
      ? await act(twin.updateSite(data as Site), "Site updated")
      : await act(
          twin.addSite({
            name: data.name,
            location: data.location,
            type: data.type,
            status: data.status,
          }),
          "Site added",
        );
    if (ok) setForm({ open: false, site: EMPTY });
  };

  return (
    <div>
      <PageHeader
        title="Sites"
        description="Grocery, convenience, hospitality and dark-kitchen locations, with live cold-chain health rolled up from their assets."
        actions={
          <Button onClick={() => setForm({ open: true, site: EMPTY })}>
            <Plus className="h-4 w-4 mr-2" /> Add Site
          </Button>
        }
      />
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 flex flex-wrap gap-3 border-b border-border">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search sites..."
              className="pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {SITE_TYPES.map((x) => (
                <SelectItem key={x} value={x}>
                  {x}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <TableWrap>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-medium">Site</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Cold-chain</th>
                <th className="px-4 py-3 font-medium">Value at risk</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {s.assets.length} assets · {s.batches.length} batches
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{s.type}</td>
                  <td className="px-4 py-3 text-muted-foreground">{s.location}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.worstHealth} />
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {s.valueAtRisk > 0 ? (
                      <span className="text-destructive font-medium">{gbp(s.valueAtRisk)}</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Button variant="ghost" size="sm" onClick={() => setView(s.id)}>
                      View
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setForm({
                          open: true,
                          site: {
                            id: s.id,
                            name: s.name,
                            type: s.type,
                            location: s.location,
                            status: s.status,
                          },
                        })
                      }
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => setConfirmDelete(s)}
                      aria-label={`Delete ${s.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <EmptyRow cols={7}>No sites match your filters.</EmptyRow>}
            </tbody>
          </table>
        </TableWrap>
      </div>

      <Dialog open={form.open} onOpenChange={(open) => setForm((f) => ({ ...f, open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form.site.id ? "Edit site" : "Add new site"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Site name</Label>
              <Input
                value={form.site.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, site: { ...f.site, name: e.target.value } }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={form.site.type}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, site: { ...f.site, type: v as Site["type"] } }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SITE_TYPES.map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Location</Label>
              <Input
                placeholder="City, Country"
                value={form.site.location}
                onChange={(e) =>
                  setForm((f) => ({ ...f, site: { ...f.site, location: e.target.value } }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={form.site.status}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, site: { ...f.site, status: v as Site["status"] } }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SITE_STATUSES.map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={save}>{form.site.id ? "Save changes" : "Add site"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SiteDetail
        site={viewSite}
        onClose={() => setView()}
        onEdit={(s) => {
          setView();
          setForm({
            open: true,
            site: { id: s.id, name: s.name, type: s.type, location: s.location, status: s.status },
          });
        }}
      />

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {confirmDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This also removes its {confirmDelete?.assets.length ?? 0} assets and{" "}
              {confirmDelete?.batches.length ?? 0} stock batches, plus their temperature readings,
              for everyone in your company. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (confirmDelete) void act(twin.deleteSite(confirmDelete.id), "Site deleted");
                setConfirmDelete(null);
              }}
            >
              Delete site
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SiteDetail({
  site,
  onClose,
  onEdit,
}: {
  site?: SiteView;
  onClose: () => void;
  onEdit: (s: SiteView) => void;
}) {
  // Keep the last site while the dialog animates closed.
  const [shown, setShown] = useState(site);
  useEffect(() => {
    if (site) setShown(site);
  }, [site]);
  const s = site ?? shown;
  return (
    <Dialog open={!!site} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{s?.name}</DialogTitle>
        </DialogHeader>
        {s && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2 text-sm text-muted-foreground items-center">
              <span>{s.type}</span>·<span>{s.location}</span>
              <StatusBadge status={s.status} />
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Assets
              </div>
              {s.assets.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No assets yet. Add one from the Assets page.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2">
                  {s.assets.map((a) => (
                    <Link
                      key={a.id}
                      to="/assets"
                      search={{ id: a.id }}
                      className="rounded-lg border border-border p-3 hover:border-primary/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-medium truncate">{a.name}</div>
                        <StatusBadge status={a.status.health} />
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {a.type} · {a.status.currentTemp}°C (limit {a.maxTemp}°C)
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                Stock ({s.batches.length} batches · {gbp(s.valueAtRisk)} at risk)
              </div>
              <div className="max-h-56 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                {s.batches.map((b) => (
                  <Link
                    key={b.id}
                    to="/inventory"
                    search={{ id: b.id }}
                    className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted/40"
                  >
                    <ScorePill score={b.p.score} />
                    <span className="flex-1 truncate">{b.product}</span>
                    <StatusBadge status={b.p.risk} />
                  </Link>
                ))}
                {s.batches.length === 0 && (
                  <div className="px-3 py-4 text-sm text-muted-foreground">No stock recorded.</div>
                )}
              </div>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {s && <Button onClick={() => onEdit(s)}>Edit site</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
