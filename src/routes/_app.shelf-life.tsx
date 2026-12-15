import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Sparkles, EyeOff, AlertTriangle, Timer, FlaskConical } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  PageHeader,
  StatusBadge,
  ScorePill,
  KpiCard,
  Panel,
  EmptyRow,
  TableWrap,
  tooltipStyle,
} from "@/components/ui-kit";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTwin } from "@/lib/twin/view";
import { CATEGORY_PROFILES, fmtDays, simulateExposure } from "@/lib/twin/engine";
import { CATEGORIES, type Category } from "@/lib/twin/types";

export const Route = createFileRoute("/_app/shelf-life")({
  head: () => ({ meta: [{ title: "Shelf-Life Intelligence – FreshTwin" }] }),
  component: ShelfLifePage,
});

function ShelfLifePage() {
  const t = useTwin();
  const live = t.batches.filter((b) => b.p.risk !== "Expired");
  const gaps = live
    .filter((b) => b.p.hiddenRisk)
    .sort((a, b) => b.p.gapDays / b.p.labelLifeDays - a.p.gapDays / a.p.labelLifeDays);
  const expiring72 = live.filter((b) => b.p.effectiveRemainingDays <= 3).length;
  const chart = gaps.slice(0, 8).map((b) => ({
    name: b.product.length > 18 ? `${b.product.slice(0, 17)}…` : b.product,
    "Label says": Math.round(b.p.labelRemainingDays * 10) / 10,
    "Twin predicts": Math.max(0, Math.round(b.p.predictedRemainingDays * 10) / 10),
  }));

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
            A printed date assumes perfect refrigeration. FreshTwin replays each batch's real
            temperature history to predict when it will actually spoil, then closes the Shelf-Life
            Gap before it turns into waste or a food-safety incident.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          label="Avg Shelf-Life Score"
          value={t.kpis.avgScore}
          icon={Sparkles}
          delta={`Across ${t.batches.length} batches`}
        />
        <KpiCard
          label="Hidden Risk (Gap)"
          value={gaps.length}
          icon={EyeOff}
          tone="danger"
          delta="Spoil before label date"
        />
        <KpiCard label="Sellable ≤ 3 days" value={expiring72} icon={Timer} tone="warning" />
        <KpiCard
          label="High / Expired"
          value={t.kpis.highRisk}
          icon={AlertTriangle}
          tone="danger"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Panel
          className="lg:col-span-3"
          title="The Shelf-Life Gap"
          description="Days of life left: printed label vs temperature-adjusted prediction"
        >
          {chart.length === 0 ? (
            <p className="text-sm text-muted-foreground py-16 text-center">
              No gap right now. Every batch is predicted to last until its label date.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chart} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  type="number"
                  stroke="var(--color-muted-foreground)"
                  fontSize={12}
                  unit="d"
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="var(--color-muted-foreground)"
                  fontSize={11}
                  width={130}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${v} days`} />
                <Legend />
                <Bar dataKey="Label says" fill="var(--color-chart-3)" radius={[0, 4, 4, 0]} />
                <Bar dataKey="Twin predicts" fill="var(--color-chart-5)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
        <Simulator />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="font-display font-semibold">All scored batches</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Score = 50% freshness left + 50% likelihood of selling through, minus a penalty for
            unreviewed temperature abuse.
          </p>
        </div>
        <TableWrap>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium">Label</th>
                <th className="px-4 py-3 font-medium">Predicted</th>
                <th className="px-4 py-3 font-medium">Spoil speed</th>
                <th className="px-4 py-3 font-medium">Risk</th>
                <th className="px-4 py-3 font-medium">Recommended action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {t.batches.map((b) => (
                <tr key={b.id} className="hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <Link
                      to="/inventory"
                      search={{ id: b.id }}
                      className="font-medium hover:text-primary"
                    >
                      {b.product}
                    </Link>
                    <div className="text-xs text-muted-foreground">{b.site?.name}</div>
                  </td>
                  <td className="px-4 py-3">
                    <ScorePill score={b.p.score} />
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {b.p.labelRemainingDays > 0 ? fmtDays(b.p.labelRemainingDays) : "Expired"}
                  </td>
                  <td
                    className={`px-4 py-3 tabular-nums ${b.p.hiddenRisk ? "text-destructive font-medium" : ""}`}
                  >
                    {b.p.predictedRemainingDays > 0
                      ? fmtDays(b.p.predictedRemainingDays)
                      : "Spoiled"}
                  </td>
                  <td
                    className={`px-4 py-3 tabular-nums ${b.p.currentRate > 1.2 ? "text-destructive" : "text-muted-foreground"}`}
                  >
                    {b.p.currentRate.toFixed(2)}×
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.p.risk} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.p.action} />
                  </td>
                </tr>
              ))}
              {t.batches.length === 0 && <EmptyRow cols={7}>No stock yet.</EmptyRow>}
            </tbody>
          </table>
        </TableWrap>
      </div>
    </div>
  );
}

function Simulator() {
  const [category, setCategory] = useState<Category>("Dairy");
  const profile = CATEGORY_PROFILES[category];
  const [temp, setTemp] = useState(8);
  const [hours, setHours] = useState(6);
  const life = profile.defaultLifeDays;
  const tempMin = profile.frozen ? -25 : -2;
  const tempMax = profile.frozen ? 5 : 20;
  const r = useMemo(
    () => simulateExposure(category, life, temp, hours),
    [category, life, temp, hours],
  );

  return (
    <Panel
      className="lg:col-span-2"
      title={
        <span className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-primary" /> What-if simulator
        </span>
      }
      description="What does a temperature excursion cost?"
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <Label>Product category</Label>
          <Select
            value={category}
            onValueChange={(v) => {
              const c = v as Category;
              setCategory(c);
              setTemp(CATEGORY_PROFILES[c].frozen ? -8 : 8);
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c} ({CATEGORY_PROFILES[c].defaultLifeDays}d label life)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <Label>Held at</Label>
            <span className="font-medium tabular-nums">{temp}°C</span>
          </div>
          <Slider
            min={tempMin}
            max={tempMax}
            step={0.5}
            value={[temp]}
            onValueChange={([v]) => setTemp(v)}
          />
          <div className="text-xs text-muted-foreground">
            Label assumes {profile.refTemp}°C · safe up to {profile.safeMax}°C
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <Label>For</Label>
            <span className="font-medium tabular-nums">{hours} hours</span>
          </div>
          <Slider min={1} max={72} step={1} value={[hours]} onValueChange={([v]) => setHours(v)} />
        </div>
        <div className="rounded-lg bg-muted/60 p-4 grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs text-muted-foreground">Spoilage speed</div>
            <div
              className={`font-display text-2xl font-semibold ${r.rate > 1 ? "text-destructive" : "text-success"}`}
            >
              {r.rate.toFixed(2)}×
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">
              {r.lostDays >= 0 ? "Shelf life lost" : "Shelf life gained"}
            </div>
            <div
              className={`font-display text-2xl font-semibold ${r.lostDays > 0 ? "text-destructive" : "text-success"}`}
            >
              {fmtDays(Math.abs(r.lostDays))}
            </div>
          </div>
          <div className="col-span-2 text-xs text-muted-foreground">
            A fresh {life}-day {category.toLowerCase()} product would have{" "}
            {fmtDays(r.remainingDays)} left afterwards instead of{" "}
            {fmtDays(Math.max(0, life - hours / 24))}.
          </div>
        </div>
      </div>
    </Panel>
  );
}
