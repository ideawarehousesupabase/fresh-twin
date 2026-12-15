import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Thermometer,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Wrench,
  CalendarClock,
  Trash2,
  ClipboardPen,
  Settings2,
  WifiOff,
  Upload,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import {
  PageHeader,
  StatusBadge,
  KpiCard,
  Field,
  EmptyRow,
  TableWrap,
  ScorePill,
  tooltipStyle,
} from "@/components/ui-kit";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { twin } from "@/lib/twin/store";
import { act } from "@/lib/twin/act";
import {
  useTwin,
  fmtDate,
  fmtDateTime,
  timeAgo,
  pct,
  toLocalInput,
  DAY,
  type AssetView,
} from "@/lib/twin/view";
import { ASSET_DEFAULTS, history } from "@/lib/twin/engine";
import { idSearch } from "@/lib/twin/search";
import { ASSET_TYPES, type AssetType, type Reading } from "@/lib/twin/types";

export const Route = createFileRoute("/_app/assets")({
  head: () => ({ meta: [{ title: "Assets – FreshTwin" }] }),
  validateSearch: idSearch,
  component: AssetsPage,
});

const RANK = { "Attention Required": 0, Warning: 1, "No Data": 2, Healthy: 3 } as const;

function AssetsPage() {
  const t = useTwin();
  const { id } = Route.useSearch();
  const navigate = useNavigate({ from: "/assets" });
  const [addOpen, setAddOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const select = (assetId?: string) =>
    navigate({ search: assetId ? { id: assetId } : {}, replace: true });
  const selected = id ? t.assets.find((a) => a.id === id) : undefined;

  const count = (h: string) => t.assets.filter((a) => a.status.health === h).length;
  const featured = [...t.assets]
    .sort((a, b) => RANK[a.status.health] - RANK[b.status.health])
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cold-Chain Assets"
        description="Fridges, freezers, display cabinets and cold rooms. Health is calculated from the temperatures your team logs or imports."
        actions={
          <>
            <Button variant="outline" onClick={() => setLogOpen(true)} disabled={!t.assets.length}>
              <ClipboardPen className="h-4 w-4 mr-2" /> Log temperatures
            </Button>
            <Button onClick={() => setAddOpen(true)} disabled={!t.sites.length}>
              <Plus className="h-4 w-4 mr-2" /> Add Asset
            </Button>
          </>
        }
      />

      {t.assets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center">
          <Thermometer className="h-8 w-8 mx-auto text-muted-foreground" />
          <div className="mt-3 font-medium">No assets yet</div>
          <p className="text-sm text-muted-foreground mt-1">
            {t.sites.length
              ? "Add each fridge, freezer or cold room you want to monitor, or import a list."
              : "Add a site first, then the units inside it."}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            {t.sites.length ? (
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4 mr-2" /> Add asset
              </Button>
            ) : (
              <Button asChild>
                <Link to="/sites">Go to Sites</Link>
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link to="/import">
                <Upload className="h-4 w-4 mr-2" /> Import CSV
              </Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard
              label="Total Assets"
              value={t.assets.length}
              icon={Thermometer}
              delta={`${pct(t.kpis.tempCompliance7d)} of logged hours in range (7d)`}
            />
            <KpiCard label="Healthy" value={count("Healthy")} icon={CheckCircle2} tone="success" />
            <KpiCard
              label="Warning / Attention"
              value={count("Warning") + count("Attention Required")}
              icon={AlertTriangle}
              tone="danger"
              delta={`${count("Attention Required")} need attention`}
            />
            <KpiCard
              label="No Recent Data"
              value={count("No Data")}
              icon={WifiOff}
              tone="warning"
              delta="No reading in 12 hours"
            />
          </div>

          <div>
            <h3 className="font-display font-semibold mb-3">Needs a look first</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {featured.map((a) => (
                <button
                  key={a.id}
                  onClick={() => select(a.id)}
                  className="text-left rounded-xl border border-border bg-card p-5 hover:border-primary/40 hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Thermometer className="h-5 w-5" />
                    </div>
                    <StatusBadge status={a.status.health} />
                  </div>
                  <div className="mt-4 font-medium">{a.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {a.type} · {a.site?.name}
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <div>
                      <div className="font-display text-xl font-semibold">
                        {a.status.currentTemp !== undefined ? `${a.status.currentTemp}°C` : "—"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {a.status.lastReadingAt
                          ? `Logged ${timeAgo(a.status.lastReadingAt, t.now)}`
                          : "No readings yet"}
                      </div>
                    </div>
                    <Sparkline
                      health={a.status.health}
                      readings={t.state.readings[a.id] ?? []}
                      now={t.now}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="p-4 border-b border-border">
              <h3 className="font-display font-semibold">All assets</h3>
            </div>
            <TableWrap>
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-medium">Asset</th>
                    <th className="px-4 py-3 font-medium">Site</th>
                    <th className="px-4 py-3 font-medium">Safe range</th>
                    <th className="px-4 py-3 font-medium">Last reading</th>
                    <th className="px-4 py-3 font-medium">Out of range (24h)</th>
                    <th className="px-4 py-3 font-medium">Health</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {t.assets.map((a) => (
                    <tr
                      key={a.id}
                      className="hover:bg-muted/40 cursor-pointer"
                      onClick={() => select(a.id)}
                    >
                      <td className="px-4 py-3">
                        <div className="font-medium">{a.name}</div>
                        <div className="text-xs text-muted-foreground">{a.type}</div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{a.site?.name}</td>
                      <td className="px-4 py-3 tabular-nums text-muted-foreground">
                        {a.minTemp}°C to {a.maxTemp}°C
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {a.status.currentTemp !== undefined && a.status.lastReadingAt ? (
                          <>
                            {a.status.currentTemp}°C{" "}
                            <span className="text-xs text-muted-foreground">
                              {timeAgo(a.status.lastReadingAt, t.now)}
                            </span>
                          </>
                        ) : (
                          <span className="text-muted-foreground">None</span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {a.status.excursionHours24 ? `${a.status.excursionHours24}h` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={a.status.health} />
                      </td>
                    </tr>
                  ))}
                  {t.assets.length === 0 && <EmptyRow cols={6}>No assets yet.</EmptyRow>}
                </tbody>
              </table>
            </TableWrap>
          </div>
        </>
      )}

      <AssetSheet asset={selected} now={t.now} onClose={() => select()} />
      <AssetFormDialog open={addOpen} onOpenChange={setAddOpen} />
      <LogTemperaturesDialog open={logOpen} onOpenChange={setLogOpen} />
    </div>
  );
}

function Sparkline({
  health,
  readings,
  now,
}: {
  health: string;
  readings: Reading[];
  now: number;
}) {
  const data = useMemo(() => history(readings, now, 24, 1), [readings, now]);
  if (!data.some((d) => d.temp !== null)) return null;
  const color =
    health === "Healthy"
      ? "var(--color-chart-2)"
      : health === "Warning"
        ? "var(--color-chart-4)"
        : "var(--color-chart-5)";
  return (
    <div className="h-10 w-24">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
          <Area
            type="monotone"
            dataKey="temp"
            stroke={color}
            fill={color}
            fillOpacity={0.15}
            strokeWidth={1.5}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function AssetSheet({
  asset,
  now,
  onClose,
}: {
  asset?: AssetView;
  now: number;
  onClose: () => void;
}) {
  const t = useTwin();
  const [range, setRange] = useState(48);
  const [schedOpen, setSchedOpen] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reading, setReading] = useState({ temp: "", at: toLocalInput(Date.now()) });
  const [shown, setShown] = useState(asset);
  useEffect(() => {
    if (asset) setShown(asset);
  }, [asset]);
  const a = asset ?? shown;
  const series = useMemo(() => (a ? (t.state.readings[a.id] ?? []) : []), [a, t.state.readings]);

  const data = useMemo(
    () =>
      history(series, now, range, range > 48 ? 2 : 1).map((r) => ({
        ...r,
        label: new Date(r.t).toLocaleString("en-GB", {
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
      })),
    [series, now, range],
  );
  const recent = series.slice(-6).reverse();
  const stock = a ? t.batches.filter((b) => b.assetId === a.id) : [];

  const logReading = async () => {
    if (!a) return;
    const temp = Number(reading.temp);
    const at = new Date(reading.at).getTime();
    if (reading.temp.trim() === "" || !Number.isFinite(temp))
      return toast.error("Enter a temperature");
    if (temp < -40 || temp > 40) return toast.error("Temperature must be between -40°C and 40°C");
    if (!Number.isFinite(at) || at > Date.now() + 5 * 60_000)
      return toast.error("Time can't be in the future");
    if (
      await act(
        twin.addReadings([{ assetId: a.id, t: at, temp }], "manual"),
        `Logged ${temp}°C for ${a.name}`,
      )
    )
      setReading({ temp: "", at: toLocalInput(Date.now()) });
  };

  return (
    <Sheet open={!!asset} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        {a && (
          <>
            <SheetHeader>
              <SheetTitle>{a.name}</SheetTitle>
              <SheetDescription>
                {a.type} · {a.site?.name}
              </SheetDescription>
            </SheetHeader>
            <div className="mt-6 space-y-4">
              <div className="rounded-lg border border-border p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">
                    Latest reading
                  </div>
                  <div className="font-display text-3xl font-semibold mt-1">
                    {a.status.currentTemp !== undefined ? `${a.status.currentTemp}°C` : "—"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {a.status.lastReadingAt ? `${fmtDateTime(a.status.lastReadingAt)} · ` : ""}
                    setpoint {a.setpoint}°C · safe {a.minTemp}°C to {a.maxTemp}°C
                  </div>
                </div>
                <StatusBadge status={a.status.health} />
              </div>

              <div className="rounded-lg border border-border p-4">
                <div className="text-sm font-medium mb-3">Log a reading</div>
                <div className="grid grid-cols-[1fr_1.4fr_auto] gap-2 items-end">
                  <div className="space-y-1">
                    <Label className="text-xs">Temperature (°C)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      inputMode="decimal"
                      value={reading.temp}
                      onChange={(e) => setReading({ ...reading, temp: e.target.value })}
                      onKeyDown={(e) => e.key === "Enter" && logReading()}
                      placeholder={String(a.setpoint)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Taken at</Label>
                    <Input
                      type="datetime-local"
                      value={reading.at}
                      onChange={(e) => setReading({ ...reading, at: e.target.value })}
                    />
                  </div>
                  <Button onClick={logReading}>Save</Button>
                </div>
                {recent.length > 0 && (
                  <div className="mt-3 text-xs text-muted-foreground">
                    Recent: {recent.map((r) => `${r.temp}°C (${timeAgo(r.t, now)})`).join(" · ")}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium">Temperature history</div>
                  <div className="flex gap-1">
                    {[24, 48, 168].map((h) => (
                      <Button
                        key={h}
                        size="sm"
                        variant={range === h ? "secondary" : "ghost"}
                        className="h-7 px-2 text-xs"
                        onClick={() => setRange(h)}
                      >
                        {h === 168 ? "7d" : `${h}h`}
                      </Button>
                    ))}
                  </div>
                </div>
                {data.some((d) => d.temp !== null) ? (
                  <>
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                        <XAxis dataKey="label" hide />
                        <YAxis
                          stroke="var(--color-muted-foreground)"
                          fontSize={11}
                          width={32}
                          domain={[
                            (min: number) => Math.min(min, a.minTemp) - 1,
                            (max: number) => Math.max(max, a.maxTemp) + 1,
                          ]}
                          tickFormatter={(v) => Math.round(v).toString()}
                        />
                        <ReferenceArea
                          y1={a.minTemp}
                          y2={a.maxTemp}
                          fill="var(--color-chart-2)"
                          fillOpacity={0.08}
                        />
                        <ReferenceLine
                          y={a.maxTemp}
                          stroke="var(--color-chart-5)"
                          strokeDasharray="4 4"
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(v: number) => [`${v}°C`, "Temp"]}
                        />
                        <Area
                          type="monotone"
                          dataKey="temp"
                          stroke="var(--color-chart-1)"
                          fill="var(--color-chart-1)"
                          fillOpacity={0.15}
                          strokeWidth={2}
                          isAnimationActive={false}
                          connectNulls={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                    <div className="text-xs text-muted-foreground">
                      Shaded band is the safe range. Gaps mean no reading within 12 hours.
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground py-8 text-center">
                    No readings in this period. Log one above or import a data-logger CSV.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Out of range (24h)" value={`${a.status.excursionHours24}h`} />
                <Field label="In range (7d)" value={pct(a.status.inRangePct7d)} />
                <Field label="Data coverage (7d)" value={`${a.status.coveragePct7d}% of hours`} />
                <Field
                  label="Last maintenance"
                  value={
                    a.lastMaintenance
                      ? `${fmtDate(a.lastMaintenance)} (${timeAgo(a.lastMaintenance, now)})`
                      : "Not recorded"
                  }
                />
              </div>

              <div className="rounded-lg border border-border p-4">
                <div className="text-sm font-medium mb-2">Inspections</div>
                {a.inspections.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No inspections recorded.</p>
                ) : (
                  <ul className="space-y-2">
                    {[...a.inspections].reverse().map((i) => (
                      <li key={i.id} className="flex items-start justify-between gap-2 text-xs">
                        <div>
                          <div className="font-medium">
                            {i.status === "Completed"
                              ? `Completed ${fmtDateTime(i.completedAt ?? i.scheduledFor)}`
                              : `Due ${fmtDateTime(i.scheduledFor)}`}
                          </div>
                          <div className="text-muted-foreground">{i.notes}</div>
                        </div>
                        <StatusBadge
                          status={
                            i.status === "Scheduled" && i.scheduledFor < now ? "Overdue" : i.status
                          }
                        />
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" onClick={() => setSchedOpen(true)}>
                    <CalendarClock className="h-4 w-4 mr-1.5" /> Schedule
                  </Button>
                  <Button size="sm" onClick={() => setCompleteOpen(true)}>
                    <Wrench className="h-4 w-4 mr-1.5" /> Record inspection
                  </Button>
                </div>
              </div>

              <div className="rounded-lg border border-border p-4">
                <div className="text-sm font-medium mb-2">Stock inside ({stock.length})</div>
                {stock.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Empty.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {stock.map((b) => (
                      <li key={b.id}>
                        <Link
                          to="/inventory"
                          search={{ id: b.id }}
                          className="flex items-center gap-2 py-2 text-sm hover:text-primary"
                        >
                          <ScorePill score={b.p.score} />
                          <span className="flex-1 truncate">{b.product}</span>
                          <StatusBadge status={b.p.risk} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  <Settings2 className="h-4 w-4 mr-1.5" /> Edit settings
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-4 w-4 mr-1.5" /> Remove asset
                </Button>
              </div>
            </div>

            <ScheduleDialog asset={a} open={schedOpen} onOpenChange={setSchedOpen} />
            <CompleteDialog asset={a} open={completeOpen} onOpenChange={setCompleteOpen} />
            <AssetFormDialog open={editOpen} onOpenChange={setEditOpen} asset={a} />
            <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Remove {a.name}?</DialogTitle>
                  <DialogDescription>
                    This permanently deletes the asset, its temperature readings and the{" "}
                    {stock.length} stock batches recorded inside it, for everyone in your company.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={async () => {
                      if (await act(twin.deleteAsset(a.id), "Asset removed")) {
                        setConfirmDelete(false);
                        onClose();
                      }
                    }}
                  >
                    Remove
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ScheduleDialog({
  asset,
  open,
  onOpenChange,
}: {
  asset: AssetView;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [when, setWhen] = useState(() => toLocalInput(Date.now() + DAY));
  const [notes, setNotes] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule inspection: {asset.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Date & time</Label>
            <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Notes for the engineer</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Routine inspection"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            onClick={async () => {
              const ts = new Date(when).getTime();
              if (Number.isNaN(ts)) return toast.error("Pick a valid date");
              if (
                await act(
                  twin.scheduleInspection(asset.id, ts, notes.trim() || "Routine inspection"),
                  "Inspection scheduled",
                )
              ) {
                setNotes("");
                onOpenChange(false);
              }
            }}
          >
            Schedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CompleteDialog({
  asset,
  open,
  onOpenChange,
}: {
  asset: AssetView;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [result, setResult] = useState<"Pass" | "Action Required" | "Fail">("Pass");
  const [notes, setNotes] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record inspection: {asset.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Outcome</Label>
            <Select value={result} onValueChange={(v) => setResult(v as typeof result)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Pass">Pass: unit working correctly</SelectItem>
                <SelectItem value="Action Required">Action required: follow-up needed</SelectItem>
                <SelectItem value="Fail">Fail: unit unsafe</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Replaced door gasket, verified 3°C after 30 min"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Logged to the Compliance Center audit trail. Log a fresh temperature afterwards so the
            twin sees the unit is back in range.
          </p>
        </div>
        <DialogFooter>
          <Button
            onClick={async () => {
              if (result !== "Pass" && !notes.trim())
                return toast.error("Describe what needs doing");
              if (
                await act(
                  twin.completeInspection(
                    asset.id,
                    asset.nextInspection?.id ?? null,
                    result,
                    notes.trim(),
                  ),
                  "Inspection recorded",
                )
              ) {
                setNotes("");
                onOpenChange(false);
              }
            }}
          >
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Add a new asset, or edit an existing one's name and temperature settings. */
function AssetFormDialog({
  open,
  onOpenChange,
  asset,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  asset?: AssetView;
}) {
  const t = useTwin();
  const blank = () => ({
    name: asset?.name ?? "",
    type: (asset?.type ?? "Display Cabinet") as AssetType,
    siteId: asset?.siteId ?? "",
    setpoint: String(asset?.setpoint ?? ASSET_DEFAULTS["Display Cabinet"].setpoint),
    minTemp: String(asset?.minTemp ?? ASSET_DEFAULTS["Display Cabinet"].minTemp),
    maxTemp: String(asset?.maxTemp ?? ASSET_DEFAULTS["Display Cabinet"].maxTemp),
  });
  const [f, setF] = useState(blank);
  useEffect(() => {
    if (open) setF(blank());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));

  const save = async () => {
    const setpoint = Number(f.setpoint);
    const minTemp = Number(f.minTemp);
    const maxTemp = Number(f.maxTemp);
    if (!f.name.trim() || !f.siteId) return toast.error("Name and site are required");
    if (
      [f.setpoint, f.minTemp, f.maxTemp].some((v) => v.trim() === "") ||
      ![setpoint, minTemp, maxTemp].every(Number.isFinite)
    )
      return toast.error("Temperatures must be numbers");
    if (!(minTemp < maxTemp)) return toast.error("Minimum must be below maximum");
    const data = {
      name: f.name.trim(),
      type: f.type,
      siteId: f.siteId,
      setpoint,
      minTemp,
      maxTemp,
    };
    const ok = asset
      ? await act(twin.updateAsset(asset.id, data), "Asset updated")
      : await act(
          twin.addAsset(data),
          "Asset added. Log its first temperature to start monitoring.",
        );
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{asset ? `Edit ${asset.name}` : "Add asset"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2 col-span-2">
            <Label>Name</Label>
            <Input
              value={f.name}
              onChange={(e) => set({ name: e.target.value })}
              placeholder="e.g. Dairy Display Cabinet 4"
            />
          </div>
          <div className="space-y-2">
            <Label>Type</Label>
            <Select
              value={f.type}
              onValueChange={(v) => {
                const ty = v as AssetType;
                const d = ASSET_DEFAULTS[ty];
                set({
                  type: ty,
                  setpoint: String(d.setpoint),
                  minTemp: String(d.minTemp),
                  maxTemp: String(d.maxTemp),
                });
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ASSET_TYPES.map((x) => (
                  <SelectItem key={x} value={x}>
                    {x}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Site</Label>
            <Select value={f.siteId} onValueChange={(v) => set({ siteId: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a site" />
              </SelectTrigger>
              <SelectContent>
                {t.sites.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Setpoint (°C)</Label>
            <Input
              type="number"
              step="0.5"
              value={f.setpoint}
              onChange={(e) => set({ setpoint: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-2">
              <Label>Min (°C)</Label>
              <Input
                type="number"
                step="0.5"
                value={f.minTemp}
                onChange={(e) => set({ minTemp: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Max (°C)</Label>
              <Input
                type="number"
                step="0.5"
                value={f.maxTemp}
                onChange={(e) => set({ maxTemp: e.target.value })}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={save}>{asset ? "Save changes" : "Add asset"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Daily temperature-check sheet: one reading per asset in a single save. */
function LogTemperaturesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useTwin();
  const [site, setSite] = useState("all");
  const [at, setAt] = useState(() => toLocalInput(Date.now()));
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    if (open) {
      setAt(toLocalInput(Date.now()));
      setValues({});
    }
  }, [open]);
  const assets = t.assets.filter((a) => site === "all" || a.siteId === site);

  const save = async () => {
    const ts = new Date(at).getTime();
    if (!Number.isFinite(ts) || ts > Date.now() + 5 * 60_000)
      return toast.error("Time can't be in the future");
    const points = [];
    for (const a of assets) {
      const raw = values[a.id]?.trim();
      if (!raw) continue;
      const temp = Number(raw);
      if (!Number.isFinite(temp) || temp < -40 || temp > 40)
        return toast.error(`Check the value for ${a.name}`);
      points.push({ assetId: a.id, t: ts, temp });
    }
    if (!points.length) return toast.error("Enter at least one temperature");
    if (
      await act(
        twin.addReadings(points, "manual"),
        `Saved ${points.length} reading${points.length === 1 ? "" : "s"}`,
      )
    )
      onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Log temperatures</DialogTitle>
          <DialogDescription>
            Your daily temperature check. Leave a unit blank to skip it.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Site</Label>
            <Select value={site} onValueChange={setSite}>
              <SelectTrigger>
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
          </div>
          <div className="space-y-2">
            <Label>Taken at</Label>
            <Input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
          </div>
        </div>
        <div className="divide-y divide-border rounded-lg border border-border">
          {assets.map((a) => {
            const v = values[a.id];
            const n = Number(v);
            const out = !!v && Number.isFinite(n) && (n > a.maxTemp || n < a.minTemp);
            return (
              <div key={a.id} className="flex items-center gap-3 px-3 py-2">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{a.name}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {a.site?.name} · safe {a.minTemp} to {a.maxTemp}°C
                  </div>
                </div>
                <Input
                  aria-label={`Temperature for ${a.name}`}
                  className={`w-24 ${out ? "border-destructive text-destructive" : ""}`}
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  placeholder="°C"
                  value={v ?? ""}
                  onChange={(e) => setValues({ ...values, [a.id]: e.target.value })}
                />
              </div>
            );
          })}
          {assets.length === 0 && (
            <div className="px-3 py-6 text-sm text-center text-muted-foreground">
              No assets at this site.
            </div>
          )}
        </div>
        <DialogFooter>
          <Button onClick={save}>Save readings</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
