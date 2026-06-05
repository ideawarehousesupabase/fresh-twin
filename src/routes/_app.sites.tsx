import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { PageHeader, StatusBadge } from "@/components/ui-kit";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { sites as seedSites } from "@/lib/mock-data";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/sites")({
  head: () => ({ meta: [{ title: "Sites – FreshTwin" }] }),
  component: SitesPage,
});

function SitesPage() {
  const [items, setItems] = useState(seedSites);
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  
  // Add State
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", type: "Grocery Store", location: "", status: "Operational" });

  // Edit State
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ id: "", name: "", type: "Grocery Store", location: "", status: "Operational" });

  // View State
  const [viewOpen, setViewOpen] = useState(false);
  const [viewSite, setViewSite] = useState<any>(null);

  const filtered = useMemo(() => items.filter((s) => {
    const matches = s.name.toLowerCase().includes(q.toLowerCase()) || s.location.toLowerCase().includes(q.toLowerCase());
    const t = type === "all" || s.type === type;
    return matches && t;
  }), [items, q, type]);

  const addSite = () => {
    if (!form.name || !form.location) return toast.error("Fill required fields");
    setItems([{ id: `S-${(items.length + 1).toString().padStart(3, "0")}`, ...form }, ...items]);
    setOpen(false);
    setForm({ name: "", type: "Grocery Store", location: "", status: "Operational" });
    toast.success("Site added");
  };

  const saveEdit = () => {
    if (!editForm.name || !editForm.location) return toast.error("Fill required fields");
    setItems(items.map(s => s.id === editForm.id ? editForm : s));
    setEditOpen(false);
    toast.success("Site updated");
  };

  const openView = (site: any) => {
    setViewSite(site);
    setViewOpen(true);
  };

  const openEdit = (site: any) => {
    setEditForm(site);
    setEditOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Sites"
        description="Manage operational locations: grocery, convenience, hospitality and dark-kitchen sites."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" /> Add Site</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add new site</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2"><Label>Site name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="space-y-2"><Label>Type</Label>
                  <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Grocery Store">Grocery Store</SelectItem>
                      <SelectItem value="Convenience Store">Convenience Store</SelectItem>
                      <SelectItem value="Hospitality Location">Hospitality Location</SelectItem>
                      <SelectItem value="Dark Kitchen">Dark Kitchen</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
                <div className="space-y-2"><Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Operational">Operational</SelectItem>
                      <SelectItem value="Maintenance">Maintenance</SelectItem>
                      <SelectItem value="Offline">Offline</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter><Button onClick={addSite}>Add Site</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      <div className="rounded-xl border border-border bg-card">
        <div className="p-4 flex flex-wrap gap-3 border-b border-border">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search sites..." className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="Grocery Store">Grocery Store</SelectItem>
              <SelectItem value="Convenience Store">Convenience Store</SelectItem>
              <SelectItem value="Hospitality Location">Hospitality Location</SelectItem>
              <SelectItem value="Dark Kitchen">Dark Kitchen</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 font-medium">Site</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Location</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-muted/40">
                <td className="px-4 py-3">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-xs text-muted-foreground">{s.id}</div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{s.type}</td>
                <td className="px-4 py-3 text-muted-foreground">{s.location}</td>
                <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                <td className="px-4 py-3 text-right">
                  <Button variant="ghost" size="sm" onClick={() => openView(s)}>View</Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>Edit</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Site</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Site name</Label><Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
            <div className="space-y-2"><Label>Type</Label>
              <Select value={editForm.type} onValueChange={(v) => setEditForm({ ...editForm, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Grocery Store">Grocery Store</SelectItem>
                  <SelectItem value="Convenience Store">Convenience Store</SelectItem>
                  <SelectItem value="Hospitality Location">Hospitality Location</SelectItem>
                  <SelectItem value="Dark Kitchen">Dark Kitchen</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Location</Label><Input value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} /></div>
            <div className="space-y-2"><Label>Status</Label>
              <Select value={editForm.status} onValueChange={(v) => setEditForm({ ...editForm, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Operational">Operational</SelectItem>
                  <SelectItem value="Maintenance">Maintenance</SelectItem>
                  <SelectItem value="Offline">Offline</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter><Button onClick={saveEdit}>Save Changes</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Site Details</DialogTitle></DialogHeader>
          {viewSite && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">Name</div>
                  <div className="font-medium text-lg">{viewSite.name}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">ID</div>
                  <div className="font-mono text-sm mt-1">{viewSite.id}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Type</div>
                  <div className="font-medium mt-1">{viewSite.type}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Location</div>
                  <div className="font-medium mt-1">{viewSite.location}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">Current Status</div>
                  <div className="mt-2"><StatusBadge status={viewSite.status} /></div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewOpen(false)}>Close</Button>
            <Button onClick={() => { setViewOpen(false); openEdit(viewSite); }}>Edit Site</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
