import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Building2,
  Thermometer,
  Package,
  AlertTriangle,
  Leaf,
  ShieldCheck,
  ArrowRight,
  EyeOff,
  CheckCircle2,
  Circle,
  Upload,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import {
  KpiCard,
  PageHeader,
  Panel,
  StatusBadge,
  ScorePill,
  tooltipStyle,
} from "@/components/ui-kit";
import { useTwin, gbp, timeAgo, pct, DAY, type TwinView } from "@/lib/twin/view";
import { fmtDays } from "@/lib/twin/engine";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard – FreshTwin" }] }),
  component: Dashboard,
});

const RISK_COLORS = {
  Low: "var(--color-chart-2)",
  Medium: "var(--color-chart-4)",
  High: "var(--color-chart-5)",
  Expired: "var(--color-muted-foreground)",
};

const ACTIVITY_DOT: Record<string, string> = {
  risk: "bg-destructive",
  fefo: "bg-warning",
  compliance: "bg-info",
  asset: "bg-primary",
  inventory: "bg-success",
  site: "bg-muted-foreground",
};

function Dashboard() {
  const t = useTwin();
  const k = t.kpis;
  const health = (["Low", "Medium", "High", "Expired"] as const)
    .map((r) => ({ name: r, value: t.byRisk[r], color: RISK_COLORS[r] }))
    .filter((x) => x.value > 0);
  const totalBatches = t.batches.length || 1;
  const hidden = t.batches.filter((b) => b.p.hiddenRisk && b.p.risk !== "Expired").slice(0, 4);
  const urgent = t.batches.filter((b) => b.p.action !== "Continue Monitoring").slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Overview"
        description="Live health of cold-chain assets, perishable stock and compliance across every site, computed by the shelf-life engine from your data."
      />

      <Onboarding t={t} />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Sites"
          value={k.sites}
          icon={Building2}
          tone="info"
          delta={`${t.sites.filter((s) => s.worstHealth === "Attention Required").length} need attention`}
        />
        <KpiCard
          label="Refrigeration Assets"
          value={k.assets}
          icon={Thermometer}
          delta={`${k.assetsHealthy} healthy`}
        />
        <KpiCard
          label="Units Monitored"
          value={k.units.toLocaleString()}
          icon={Package}
          delta={`${k.skus} SKUs · ${t.batches.length} batches`}
        />
        <KpiCard
          label="High Risk Batches"
          value={k.highRisk}
          icon={AlertTriangle}
          tone="danger"
          delta={`${gbp(k.valueAtRisk)} value at risk`}
        />
        <KpiCard
          label="Value Protected"
          value={gbp(k.saved30d)}
          icon={Leaf}
          tone="success"
          delta={`Last 30 days · ${gbp(k.waste30d)} wasted`}
        />
        <KpiCard
          label="Compliance Score"
          value={pct(k.complianceScore)}
          icon={ShieldCheck}
          tone={(k.complianceScore ?? 0) >= 90 ? "success" : "warning"}
          delta={`${pct(k.tempCompliance7d)} temp in range (7d)`}
        />
      </div>

      {hidden.length > 0 && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-destructive/15 text-destructive flex items-center justify-center">
                <EyeOff className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display font-semibold">
                  Shelf-Life Gap: {k.hiddenRisk} batches will spoil before their label date
                </div>
                <div className="text-xs text-muted-foreground">
                  Their printed date looks fine, but temperature history says otherwise. A
                  label-only system would not flag these.
                </div>
              </div>
            </div>
            <Link
              to="/shelf-life"
              className="text-sm font-medium text-primary inline-flex items-center gap-1 hover:underline"
            >
              Investigate <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {hidden.map((b) => (
              <Link
                key={b.id}
                to="/fefo"
                search={{ id: b.id }}
                className="rounded-lg border border-border bg-card p-3 hover:border-destructive/40"
              >
                <div className="text-sm font-medium truncate">{b.product}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {b.asset?.name} · {b.site?.name}
                </div>
                <div className="mt-2 text-xs">
                  Label <span className="font-medium">{fmtDays(b.p.labelRemainingDays)}</span> →
                  predicted{" "}
                  <span className="font-medium text-destructive">
                    {fmtDays(Math.max(0, b.p.predictedRemainingDays))}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel
          className="lg:col-span-2"
          title="Cold-Chain Excursions vs Actions"
          description="Asset-hours outside safe range per day, against rotation actions taken (last 7 days)"
        >
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={t.dailyTrend}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-chart-5)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--color-chart-5)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-chart-2)" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="var(--color-chart-2)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={12} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Area
                type="monotone"
                dataKey="excursionHours"
                stroke="var(--color-chart-5)"
                fill="url(#g1)"
                strokeWidth={2}
                name="Excursion hours"
              />
              <Area
                type="monotone"
                dataKey="actions"
                stroke="var(--color-chart-2)"
                fill="url(#g2)"
                strokeWidth={2}
                name="Actions taken"
              />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Inventory Health" description="Batches by predicted risk tier">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={health}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={4}
              >
                {health.map((e) => (
                  <Cell key={e.name} fill={e.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {health.map((i) => (
              <div key={i.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} />
                  {i.name}
                </div>
                <span className="font-medium tabular-nums">
                  {i.value}{" "}
                  <span className="text-muted-foreground font-normal">
                    ({Math.round((i.value / totalBatches) * 100)}%)
                  </span>
                </span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel
          className="lg:col-span-2"
          title="Needs action now"
          description="Highest-urgency batches and what the twin recommends"
          actions={
            <Link
              to="/fefo"
              className="text-sm font-medium text-primary inline-flex items-center gap-1 hover:underline"
            >
              All recommendations <ArrowRight className="h-4 w-4" />
            </Link>
          }
        >
          {urgent.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No actions pending. Every batch is on track.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {urgent.map((b) => (
                <li key={b.id}>
                  <Link
                    to="/fefo"
                    search={{ id: b.id }}
                    className="flex items-center gap-3 py-3 hover:bg-muted/40 -mx-2 px-2 rounded-md"
                  >
                    <ScorePill score={b.p.score} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate">{b.product}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {b.site?.name} · {b.p.reason}
                      </div>
                    </div>
                    <StatusBadge status={b.p.action} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent Activity">
          <ul className="space-y-4">
            {t.state.activity.slice(0, 7).map((a) => (
              <li key={a.id} className="flex gap-3">
                <div
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${ACTIVITY_DOT[a.type] ?? "bg-muted-foreground"}`}
                />
                <div className="flex-1">
                  <div className="text-sm">{a.title}</div>
                  <div className="text-xs text-muted-foreground">{timeAgo(a.at, t.now)}</div>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel
        title="Stock by Category"
        description="Units on hand and value at risk of going unsold"
      >
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={t.byCategory}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="category" stroke="var(--color-muted-foreground)" fontSize={12} />
            <YAxis yAxisId="u" stroke="var(--color-muted-foreground)" fontSize={12} />
            <YAxis
              yAxisId="v"
              orientation="right"
              stroke="var(--color-muted-foreground)"
              fontSize={12}
              tickFormatter={(v) => `£${v}`}
            />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend />
            <Bar
              yAxisId="u"
              dataKey="units"
              name="Units"
              fill="var(--color-chart-1)"
              radius={[6, 6, 0, 0]}
            />
            <Bar
              yAxisId="v"
              dataKey="valueAtRisk"
              name="Value at risk (£)"
              fill="var(--color-chart-5)"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </Panel>
    </div>
  );
}

/** Getting-started checklist, shown until the workspace has the data the engine needs. */
function Onboarding({ t }: { t: TwinView }) {
  const steps = [
    {
      done: t.state.sites.length > 0,
      title: "Add your sites",
      body: "Stores, warehouses and distribution centres.",
      to: "/sites" as const,
      cta: "Add site",
    },
    {
      done: t.state.assets.length > 0,
      title: "Register cold-chain assets",
      body: "Each fridge, freezer or cold room, with its safe temperature range.",
      to: "/assets" as const,
      cta: "Add asset",
    },
    {
      done: Object.values(t.state.readings).some((r) => r.some((x) => x.t >= t.now - DAY)),
      title: "Log temperatures",
      body: "Daily checks typed in, or a data-logger export imported as CSV.",
      to: "/assets" as const,
      cta: "Log temperatures",
    },
    {
      done: t.state.batches.length > 0,
      title: "Receive stock",
      body: "Products, quantities, label expiry and expected daily sales.",
      to: "/inventory" as const,
      cta: "Receive stock",
    },
  ];
  const remaining = steps.filter((s) => !s.done).length;
  if (!remaining) return null;
  return (
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-display font-semibold">
            Set up {t.state.companyName} ({steps.length - remaining}/{steps.length})
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            The shelf-life engine predicts real remaining life from the temperatures your stock
            actually experienced. Add your data by hand, or bring it in from spreadsheets.
          </p>
        </div>
        <Link
          to="/import"
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium hover:border-primary/40"
        >
          <Upload className="h-4 w-4" /> Import CSV
        </Link>
      </div>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              {s.done ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground" />
              )}
              {i + 1}. {s.title}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{s.body}</p>
            {!s.done && (
              <Link
                to={s.to}
                className="mt-2 inline-flex items-center text-xs font-medium text-primary hover:underline"
              >
                {s.cta} <ArrowRight className="h-3 w-3 ml-1" />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
