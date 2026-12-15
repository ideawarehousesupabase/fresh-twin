import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { FileBarChart, ArrowRight, Download } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui-kit";
import { useTwin } from "@/lib/twin/view";
import { buildReport, REPORT_IDS } from "@/lib/twin/reports";
import { downloadFile, stamp, toCsv } from "@/lib/csv";

export const Route = createFileRoute("/_app/reports")({
  head: () => ({ meta: [{ title: "Reports – FreshTwin" }] }),
  component: ReportsLayout,
});

function ReportsLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // /reports/$id renders inside this route's Outlet.
  if (pathname.replace(/\/$/, "") !== "/reports") return <Outlet />;
  return <ReportsPage />;
}

function ReportsPage() {
  const t = useTwin();
  const reports = REPORT_IDS.map((id) => buildReport(id, t));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Reports"
        description="Live analytics on waste, asset health, shelf-life and compliance. Open a report, or download its data as CSV."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {reports.map((r) => (
          <div
            key={r.id}
            className="relative rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all"
          >
            <Link
              to="/reports/$id"
              params={{ id: r.id }}
              className="absolute inset-0 rounded-xl"
              aria-label={`Open ${r.title}`}
            />
            <div className="relative p-6 pointer-events-none">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <FileBarChart className="h-6 w-6" />
                </div>
                <div className="flex items-center gap-1 pointer-events-auto">
                  <button
                    onClick={() => {
                      downloadFile(`freshtwin-${r.id}-report-${stamp()}.csv`, toCsv(r.rows));
                      toast.success(`${r.title} downloaded`);
                    }}
                    className="p-2 hover:bg-muted rounded-full text-muted-foreground hover:text-primary transition-colors"
                    aria-label={`Download ${r.title} as CSV`}
                    title="Download CSV"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <Link
                    to="/reports/$id"
                    params={{ id: r.id }}
                    className="p-2 hover:bg-muted rounded-full text-muted-foreground hover:text-primary transition-colors"
                    aria-label={`Open ${r.title}`}
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
              <div className="mt-5 font-display text-lg font-semibold">{r.title}</div>
              <p className="text-sm text-muted-foreground mt-1">{r.desc}</p>
              <div className="mt-4 inline-flex rounded-md bg-muted px-2.5 py-1 text-xs font-medium">
                {r.metric}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{r.insights[0]}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
