import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from "recharts";
import { PageHeader, KpiCard } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { reports, spoilageRiskTrend, categoryBreakdown } from "@/lib/mock-data";

export const Route = createFileRoute("/_app/reports/$id")({
  head: () => ({ meta: [{ title: "Report – FreshTwin" }] }),
  component: ReportDetail,
});

function ReportDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const report = reports.find((r) => r.id === id);
  if (!report) {
    return (
      <div>
        <Button variant="ghost" onClick={() => navigate({ to: "/reports" })}><ArrowLeft className="h-4 w-4 mr-2" /> Back</Button>
        <p className="mt-4 text-muted-foreground">Report not found.</p>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/reports" })}><ArrowLeft className="h-4 w-4 mr-2" /> All reports</Button>
        <Button size="sm" onClick={() => toast.success("Downloaded!")}>
          <Download className="h-4 w-4 mr-2" />
          Download
        </Button>
      </div>
      <PageHeader title={report.title} description={report.desc} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Headline metric" value={report.metric} tone="default" />
        <KpiCard label="Sites included" value={142} tone="info" />
        <KpiCard label="Time period" value="Last 30d" />
        <KpiCard label="Confidence" value="High" tone="success" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-display font-semibold mb-4">Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={spoilageRiskTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Area type="monotone" dataKey="prevented" stroke="var(--color-chart-2)" fill="var(--color-chart-2)" fillOpacity={0.2} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="font-display font-semibold mb-4">By Category</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={categoryBreakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="category" stroke="var(--color-muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
              <Bar dataKey="count" fill="var(--color-chart-1)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="font-display font-semibold mb-3">Key insights</h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>• Waste prevented improved 18% vs prior 30-day period.</li>
          <li>• Dairy and Produce categories drove the largest reductions.</li>
          <li>• Sites with active FEFO recommendations outperformed baseline by 2.4×.</li>
          <li>• Compliance posture remained above target across all regions.</li>
        </ul>
      </div>
    </div>
  );
}
