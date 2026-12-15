import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader, KpiCard, Panel, TableWrap, tooltipStyle } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { useTwin, fmtDateTime } from "@/lib/twin/view";
import { buildReport, REPORT_IDS, type ReportId } from "@/lib/twin/reports";
import { downloadFile, stamp, toCsv } from "@/lib/csv";

export const Route = createFileRoute("/_app/reports/$id")({
  head: () => ({ meta: [{ title: "Report – FreshTwin" }] }),
  component: ReportDetail,
});

function ReportDetail() {
  const { id } = Route.useParams();
  const t = useTwin();

  if (!REPORT_IDS.includes(id as ReportId)) {
    return (
      <div>
        <Button variant="ghost" asChild>
          <Link to="/reports">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Link>
        </Button>
        <p className="mt-4 text-muted-foreground">Report not found.</p>
      </div>
    );
  }
  const r = buildReport(id as ReportId, t);
  const cols = r.rows.length ? Object.keys(r.rows[0]) : [];
  const Chart = r.chart.kind === "line" ? LineChart : BarChart;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/reports">
            <ArrowLeft className="h-4 w-4 mr-2" /> All reports
          </Link>
        </Button>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" /> Print / PDF
          </Button>
          <Button
            size="sm"
            onClick={() => {
              downloadFile(`freshtwin-${r.id}-report-${stamp()}.csv`, toCsv(r.rows));
              toast.success("Report downloaded");
            }}
          >
            <Download className="h-4 w-4 mr-2" /> Download CSV
          </Button>
        </div>
      </div>
      <PageHeader title={r.title} description={`${r.desc} Generated ${fmtDateTime(t.now)}.`} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {r.kpis.map((k) => (
          <KpiCard key={k.label} label={k.label} value={k.value} tone={k.tone} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <Panel className="lg:col-span-3" title={r.chart.title}>
          <ResponsiveContainer width="100%" height={280}>
            <Chart data={r.chart.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis
                dataKey={r.chart.x}
                stroke="var(--color-muted-foreground)"
                fontSize={11}
                interval={0}
                angle={r.chart.data.length > 6 ? -20 : 0}
                textAnchor={r.chart.data.length > 6 ? "end" : "middle"}
                height={r.chart.data.length > 6 ? 60 : 30}
              />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              {r.chart.series.length > 1 && <Legend />}
              {r.chart.series.map((s) =>
                r.chart.kind === "line" ? (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    stroke={s.color}
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                ) : (
                  <Bar key={s.key} dataKey={s.key} fill={s.color} radius={[6, 6, 0, 0]} />
                ),
              )}
            </Chart>
          </ResponsiveContainer>
        </Panel>
        <Panel className="lg:col-span-2" title="Key insights">
          <ul className="space-y-3 text-sm">
            {r.insights.map((i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>{i}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel flush title="Data" description={`${r.rows.length} rows, included in the CSV download`}>
        <TableWrap>
          <table className="w-full text-xs">
            <thead className="text-left text-muted-foreground uppercase tracking-wider">
              <tr>
                {cols.map((c) => (
                  <th key={c} className="px-3 py-2 font-medium whitespace-nowrap">
                    {c.replace(/_/g, " ")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {r.rows.slice(0, 100).map((row, i) => (
                <tr key={i} className="hover:bg-muted/40">
                  {cols.map((c) => (
                    <td key={c} className="px-3 py-2 whitespace-nowrap tabular-nums">
                      {String(row[c] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
              {r.rows.length === 0 && (
                <tr>
                  <td
                    className="px-3 py-6 text-center text-muted-foreground"
                    colSpan={Math.max(1, cols.length)}
                  >
                    No data in this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </TableWrap>
      </Panel>
    </div>
  );
}
