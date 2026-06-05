import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { FileBarChart, ArrowRight, Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/ui-kit";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { reports } from "@/lib/mock-data";

export const Route = createFileRoute("/_app/reports")({
  head: () => ({ meta: [{ title: "Reports – FreshTwin" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const navigate = useNavigate();
  const [selectedReport, setSelectedReport] = useState<any>(null);

  return (
    <div className="space-y-6">
      <PageHeader title="Executive Reports" description="Cross-network analytics on waste, asset health, shelf-life and compliance." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {reports.map((r) => (
          <div
            key={r.id}
            className="relative text-left rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all group"
          >
            {/* The invisible link that makes the entire card clickable to go to the full page */}
            <Link to="/reports/$id" params={{ id: r.id }} className="absolute inset-0 z-0 rounded-xl" />

            <div className="relative z-10 p-6 pointer-events-none">
              <div className="flex items-start justify-between">
                <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <FileBarChart className="h-6 w-6" />
                </div>
                
                {/* Buttons container - pointer-events-auto makes these clickable again */}
                <div className="flex items-center space-x-2 pointer-events-auto">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      toast.success("Downloaded!");
                    }}
                    className="p-2 hover:bg-muted rounded-full text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.preventDefault();
                      setSelectedReport(r); // Opens the popup!
                    }}
                    className="p-2 hover:bg-muted rounded-full text-muted-foreground hover:text-primary transition-colors cursor-pointer block"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="mt-5 font-display text-lg font-semibold">{r.title}</div>
              <p className="text-sm text-muted-foreground mt-1">{r.desc}</p>
              <div className="mt-4 inline-flex rounded-md bg-muted px-2.5 py-1 text-xs font-medium pointer-events-auto">{r.metric}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Mock Report Popup Dialog */}
      <Dialog open={!!selectedReport} onOpenChange={(open) => !open && setSelectedReport(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center text-xl">
              <FileText className="mr-2 h-5 w-5 text-primary" />
              {selectedReport?.title}
            </DialogTitle>
          </DialogHeader>
          
          <div className="p-8 my-4 bg-muted/30 border border-border border-dashed rounded-xl flex flex-col items-center justify-center min-h-[300px] space-y-4">
            <FileBarChart className="h-12 w-12 text-muted-foreground/50" />
            <div className="text-center">
              <h3 className="font-semibold text-lg text-foreground">Mock Generated Report</h3>
              <p className="text-muted-foreground text-sm max-w-sm mt-1">
                This is a preview of the {selectedReport?.title?.toLowerCase()}. 
                The full detailed analytics are available on the detailed report page.
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 w-full max-w-md mt-6">
              <div className="bg-card p-4 rounded-lg border border-border text-center shadow-sm">
                <div className="text-2xl font-bold text-primary">{selectedReport?.metric}</div>
                <div className="text-xs text-muted-foreground mt-1">Key Metric</div>
              </div>
              <div className="bg-card p-4 rounded-lg border border-border text-center shadow-sm">
                <div className="text-2xl font-bold">100%</div>
                <div className="text-xs text-muted-foreground mt-1">Data Confidence</div>
              </div>
            </div>
          </div>

          <DialogFooter className="sm:justify-between">
            <Button variant="ghost" onClick={() => setSelectedReport(null)}>
              Cancel
            </Button>
            <div className="space-x-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setSelectedReport(null);
                  navigate({ to: "/reports/$id", params: { id: selectedReport.id } });
                }}
              >
                View Full Page
              </Button>
              <Button onClick={() => {
                toast.success("Downloaded!");
                setSelectedReport(null);
              }}>
                <Download className="h-4 w-4 mr-2" />
                Download Report
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
