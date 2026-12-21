import { createFileRoute } from "@tanstack/react-router";
import { FileSpreadsheet, FileText, Loader2, Table2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, Field, PageHeader, Panel } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, download, errMsg } from "@/lib/api";
import { label, pageHead, today } from "@/lib/format";
import type { Row } from "@/lib/types";

const REPORTS = [
  { key: "progress", title: "Progress report", text: "Weight, measurements and performance entries." },
  { key: "nutrition", title: "Nutrition report", text: "Every meal with calories and macros." },
  { key: "workouts", title: "Workout report", text: "Sessions with duration, calories and exercises." },
] as const;
type Kind = (typeof REPORTS)[number]["key"];

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => pageHead("Reports", "Export your progress, nutrition and workout data as PDF or CSV."),
  component: ReportsPage,
});

function ReportsPage() {
  const [startDate, setStart] = useState("");
  const [endDate, setEnd] = useState("");
  const [busy, setBusy] = useState("");
  const [preview, setPreview] = useState<{ kind: Kind; rows: Row[] } | null>(null);
  const range = { startDate, endDate };

  const run = async (kind: Kind, format: "csv" | "pdf" | "json") => {
    setBusy(`${kind}-${format}`);
    try {
      if (format === "json") {
        const res = await api<{ data?: Row[] }>(`/api/reports/${kind}`, { query: { format, ...range } });
        setPreview({ kind, rows: res.data ?? [] });
      } else {
        await download(`/api/reports/${kind}`, { format, ...range }, `fittrack-${kind}-${today()}.${format}`);
        toast.success("Report downloaded.");
      }
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy("");
    }
  };
  const cols = preview ? Array.from(new Set(preview.rows.flatMap((r) => Object.keys(r)))) : [];

  return (
    <>
      <PageHeader title="Reports" description="Take your data with you as a PDF or a spreadsheet." />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:max-w-md">
        <Field label="From" htmlFor="r-from">
          <Input id="r-from" type="date" value={startDate} onChange={(e) => setStart(e.target.value)} />
        </Field>
        <Field label="To" htmlFor="r-to">
          <Input id="r-to" type="date" value={endDate} onChange={(e) => setEnd(e.target.value)} />
        </Field>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {REPORTS.map((r) => (
          <Panel key={r.key} title={r.title}>
            <p className="text-sm text-muted-foreground">{r.text}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void run(r.key, "pdf")} disabled={!!busy}>
                {busy === `${r.key}-pdf` ? <Loader2 className="animate-spin" /> : <FileText />} PDF
              </Button>
              <Button size="sm" variant="outline" onClick={() => void run(r.key, "csv")} disabled={!!busy}>
                {busy === `${r.key}-csv` ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />} CSV
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void run(r.key, "json")} disabled={!!busy}>
                {busy === `${r.key}-json` ? <Loader2 className="animate-spin" /> : <Table2 />} Preview
              </Button>
            </div>
          </Panel>
        ))}
      </div>

      {preview ? (
        <Panel title={`${label(preview.kind)} preview · ${preview.rows.length} rows`} className="mt-4">
          {preview.rows.length ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {cols.map((c) => (
                      <TableHead key={c} className="whitespace-nowrap">
                        {c}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.rows.slice(0, 50).map((row, i) => (
                    <TableRow key={i}>
                      {cols.map((c) => (
                        <TableCell key={c} className="whitespace-nowrap">
                          {typeof row[c] === "object" ? JSON.stringify(row[c]) : String(row[c] ?? "")}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <EmptyState title="No rows in this period" />
          )}
        </Panel>
      ) : null}
    </>
  );
}
