import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { CheckCircle2, Download, FileUp, Loader2, Upload, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, TableWrap } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { downloadFile } from "@/lib/csv";
import { getSession } from "@/lib/auth";
import { twin } from "@/lib/twin/store";
import { act } from "@/lib/twin/act";
import { useTwin } from "@/lib/twin/view";
import {
  IMPORT_ORDER,
  SPECS,
  planImport,
  templateCsv,
  type ImportKind,
} from "@/lib/twin/importers";

export const Route = createFileRoute("/_app/import")({
  head: () => ({ meta: [{ title: "Data Import – FreshTwin" }] }),
  component: ImportPage,
});

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const PREVIEW_ROWS = 200;

function ImportPage() {
  const t = useTwin();
  const [kind, setKind] = useState<ImportKind>("sites");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [assetId, setAssetId] = useState("");
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const spec = SPECS[kind];

  const counts: Record<ImportKind, number> = {
    sites: t.state.sites.length,
    assets: t.state.assets.length,
    batches: t.state.batches.length,
    readings: Object.values(t.state.readings).reduce((n, r) => n + r.length, 0),
    checks: t.state.checks.length,
  };
  const locked: Partial<Record<ImportKind, string>> = {
    assets: t.state.sites.length ? undefined : "Add sites first",
    batches: t.state.assets.length ? undefined : "Add assets first",
    readings: t.state.assets.length ? undefined : "Add assets first",
    checks: t.state.sites.length ? undefined : "Add sites first",
  };

  const plan = useMemo(
    () =>
      text.trim()
        ? planImport(kind, text, t.state, {
            by: getSession()?.fullName ?? "Unknown",
            defaultAssetId: assetId || undefined,
          })
        : null,
    [kind, text, t.state, assetId],
  );
  const valid = plan?.payload.items.length ?? 0;
  const invalid = plan ? plan.rows.filter((r) => r.error).length : 0;
  const shownRows = plan
    ? (errorsOnly ? plan.rows.filter((r) => r.error) : plan.rows).slice(0, PREVIEW_ROWS)
    : [];

  const reset = () => {
    setText("");
    setFileName("");
    setErrorsOnly(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const choose = (k: ImportKind) => {
    setKind(k);
    setAssetId("");
    reset();
  };

  const onFile = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES)
      return toast.error("File is larger than 20 MB; split it into parts.");
    setText(await file.text());
    setFileName(file.name);
  };

  const runImport = async () => {
    if (!plan || !valid) return;
    setBusy(true);
    const p = plan.payload;
    const ok = await act(
      p.kind === "readings" ? twin.addReadings(p.items, "csv") : twin.importRows(p.kind, p.items),
      `Imported ${valid.toLocaleString()} ${spec.label.toLowerCase()}${invalid ? `; ${invalid} rows with errors were skipped` : ""}`,
    );
    setBusy(false);
    if (ok) reset();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Import"
        description="Bring your existing records in from spreadsheets and data loggers. Every row is validated before anything is saved, and the shelf-life engine recalculates as soon as the import lands."
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {IMPORT_ORDER.map((k, i) => (
          <button
            key={k}
            onClick={() => choose(k)}
            className={cn(
              "rounded-xl border bg-card p-4 text-left transition-all hover:border-primary/40",
              kind === k ? "border-primary ring-1 ring-primary" : "border-border",
            )}
          >
            <div className="text-xs text-muted-foreground">Step {i + 1}</div>
            <div className="font-medium mt-0.5">{SPECS[k].label}</div>
            <div className="text-xs text-muted-foreground mt-1">
              {locked[k] ?? `${counts[k].toLocaleString()} in workspace`}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel
          className="lg:col-span-1"
          title={`${spec.label} columns`}
          description={spec.description}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadFile(`freshtwin-${kind}-template.csv`, templateCsv(kind))}
            >
              <Download className="h-4 w-4 mr-1.5" /> Template
            </Button>
          }
        >
          <ul className="space-y-2 text-sm">
            {spec.columns.map((c) => (
              <li key={c.key}>
                <code className="text-xs font-semibold">{c.key}</code>
                {c.required ? (
                  <span className="ml-2 text-[10px] uppercase tracking-wider text-destructive">
                    required
                  </span>
                ) : (
                  <span className="ml-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                    optional
                  </span>
                )}
                <div className="text-xs text-muted-foreground">{c.help}</div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Column names are matched loosely (e.g. "Temp (°C)" or "Use By" work). Dates can be
            2026-12-15 08:30 or 15/12/2026 08:30 (day first). Comma, semicolon and tab separators
            are detected automatically.
          </p>
        </Panel>

        <Panel
          className="lg:col-span-2"
          title="Upload or paste"
          description={fileName || "CSV exported from Excel, Google Sheets or your logger software"}
        >
          {locked[kind] ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              {locked[kind]}.{" "}
              <Link
                to={kind === "assets" || kind === "checks" ? "/sites" : "/assets"}
                className="text-primary hover:underline"
              >
                Add them by hand
              </Link>{" "}
              or import them in an earlier step.
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className="rounded-lg border-2 border-dashed border-border p-6 text-center hover:border-primary/40 transition-colors"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void onFile(e.dataTransfer.files[0]);
                }}
              >
                <FileUp className="h-7 w-7 mx-auto text-muted-foreground" />
                <div className="mt-2 text-sm">Drop a CSV file here, or</div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => fileRef.current?.click()}
                >
                  Choose file
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.tsv,.txt,text/csv"
                  className="hidden"
                  onChange={(e) => void onFile(e.target.files?.[0])}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="csv-paste">…or paste rows (including the header line)</Label>
                <Textarea
                  id="csv-paste"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setFileName("");
                  }}
                  rows={6}
                  className="font-mono text-xs"
                  placeholder={templateCsv(kind)}
                />
              </div>

              {plan?.needsAsset && (
                <div className="rounded-lg border border-warning/40 bg-warning/5 p-4 space-y-2">
                  <Label>This file has no asset column. Which asset are these readings from?</Label>
                  <Select value={assetId} onValueChange={setAssetId}>
                    <SelectTrigger className="max-w-sm">
                      <SelectValue placeholder="Choose an asset" />
                    </SelectTrigger>
                    <SelectContent>
                      {t.assets.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name} · {a.site?.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {plan?.fileError && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
                  {plan.fileError}
                </div>
              )}
            </div>
          )}
        </Panel>
      </div>

      {plan && !plan.fileError && plan.rows.length > 0 && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-border">
            <div className="flex items-center gap-4 text-sm">
              <span className="inline-flex items-center gap-1.5 text-success">
                <CheckCircle2 className="h-4 w-4" /> {valid.toLocaleString()} ready
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5",
                  invalid ? "text-destructive" : "text-muted-foreground",
                )}
              >
                <XCircle className="h-4 w-4" /> {invalid.toLocaleString()} with errors
              </span>
              {invalid > 0 && (
                <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  <Switch checked={errorsOnly} onCheckedChange={setErrorsOnly} /> Errors only
                </label>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={reset} disabled={busy}>
                Clear
              </Button>
              <Button onClick={runImport} disabled={!valid || busy}>
                {busy ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4 mr-2" />
                )}
                Import {valid.toLocaleString()} {valid === 1 ? "row" : "rows"}
              </Button>
            </div>
          </div>
          <TableWrap>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-2 font-medium">Line</th>
                  {plan.columns.map((c) => (
                    <th key={c} className="px-4 py-2 font-medium">
                      {c}
                    </th>
                  ))}
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shownRows.map((r) => (
                  <tr key={r.line} className={r.error ? "bg-destructive/5" : undefined}>
                    <td className="px-4 py-2 tabular-nums text-muted-foreground">{r.line}</td>
                    {plan.columns.map((c) => (
                      <td key={c} className="px-4 py-2 max-w-[220px] truncate">
                        {r.values[c]}
                      </td>
                    ))}
                    <td className="px-4 py-2">
                      {r.error ? (
                        <span className="text-xs text-destructive">{r.error}</span>
                      ) : (
                        <span className="text-xs text-success">OK</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          {(errorsOnly ? invalid : plan.rows.length) > PREVIEW_ROWS && (
            <div className="p-3 text-xs text-muted-foreground border-t border-border">
              Showing the first {PREVIEW_ROWS} of{" "}
              {(errorsOnly ? invalid : plan.rows.length).toLocaleString()} rows.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
