import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, X } from "lucide-react";
import { useState } from "react";

import { TrendChart } from "@/components/charts";
import { Chip, DeleteButton, EmptyState, Field, FormDialog, PageHeader, Pager, Panel, Pick, QueryView } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api";
import { clean, fmtDate, idOf, label, mergeSearch, num, pageHead, round, str, strSearch, toDateInput, today } from "@/lib/format";
import type { Paged, Progress } from "@/lib/types";

interface ChartData {
  weightSeries?: { date: string; weight: number; unit?: string }[];
  measurementsSeries?: Record<string, string | number>[];
  performanceSeries?: Record<string, { date: string; value: number; unit?: string }[]>;
}
const PARTS = ["chest", "waist", "hips", "arms", "thighs", "neck", "bodyFatPercent"] as const;
const partLabel = (p: string) => (p === "bodyFatPercent" ? "Body fat %" : label(p));

export const Route = createFileRoute("/_authenticated/progress")({
  validateSearch: strSearch(["startDate", "endDate", "metric", "page"] as const),
  head: () => pageHead("Progress", "Record weight, body measurements and personal bests, charted over time."),
  component: ProgressPage,
});

interface FormState {
  id?: string;
  date: string;
  weight: string;
  weightUnit: string;
  unit: string;
  parts: Record<(typeof PARTS)[number], string>;
  metrics: { name: string; value: string; unit: string }[];
  notes: string;
}
function toForm(units: { weight: string; measurement: string }, p?: Progress): FormState {
  const b = p?.bodyMeasurements;
  return {
    ...(p ? { id: idOf(p) } : {}),
    date: toDateInput(p?.date) || today(),
    weight: str(p?.weight),
    weightUnit: p?.weightUnit ?? units.weight,
    unit: b?.unit ?? units.measurement,
    parts: { chest: str(b?.chest), waist: str(b?.waist), hips: str(b?.hips), arms: str(b?.arms), thighs: str(b?.thighs), neck: str(b?.neck), bodyFatPercent: str(b?.bodyFatPercent) },
    metrics: (p?.performanceMetrics ?? []).map((m) => ({ name: m.name, value: str(m.value), unit: m.unit ?? "" })),
    notes: p?.notes ?? "",
  };
}
function toBody(f: FormState) {
  const parts = clean(Object.fromEntries(PARTS.map((k) => [k, num(f.parts[k])])));
  return clean({
    date: f.date,
    weight: num(f.weight),
    weightUnit: f.weightUnit,
    bodyMeasurements: Object.keys(parts).length ? { ...parts, unit: f.unit } : undefined,
    performanceMetrics: f.metrics.filter((m) => m.name.trim() && num(m.value) !== undefined).map((m) => clean({ name: m.name.trim(), value: num(m.value), unit: m.unit.trim() })),
    notes: f.notes.trim(),
  });
}

function ProgressPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) =>
    void navigate({ to: ".", search: (prev) => mergeSearch(prev, { page: undefined, ...patch }), replace: true });
  const { user } = useAuth();
  const units = { weight: user?.preferences?.units.weight ?? "kg", measurement: user?.preferences?.units.measurement ?? "cm" };
  const [form, setForm] = useState<FormState | null>(null);
  const range = { startDate: search.startDate, endDate: search.endDate };

  const chart = useQuery({ queryKey: ["progress", "chart", range], queryFn: () => api<{ data: ChartData }>("/api/progress/chart", { query: range }) });
  const list = useQuery({
    queryKey: ["progress", "list", range, search.page],
    queryFn: () => api<Paged<Progress>>("/api/progress", { query: { ...range, sortBy: "date", order: "desc", page: search.page, limit: 10 } }),
  });
  const refresh = ["progress", "dashboard", "analytics"];
  const save = useAction(
    (f: FormState) => api(f.id ? `/api/progress/${f.id}` : "/api/progress", { method: f.id ? "PUT" : "POST", body: toBody(f) }),
    { invalidate: refresh, success: "Progress saved.", onDone: () => setForm(null) },
  );
  const remove = useAction((id: string) => api(`/api/progress/${id}`, { method: "DELETE" }), { invalidate: refresh, success: "Entry deleted." });
  const patch = (p: Partial<FormState>) => setForm((f) => (f ? { ...f, ...p } : f));

  return (
    <>
      <PageHeader title="Progress" description="Weight, measurements and personal bests over time.">
        <Button onClick={() => setForm(toForm(units))}>
          <Plus /> Add entry
        </Button>
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:max-w-md">
        <Field label="From" htmlFor="p-from">
          <Input id="p-from" type="date" value={search.startDate ?? ""} onChange={(e) => set({ startDate: e.target.value })} />
        </Field>
        <Field label="To" htmlFor="p-to">
          <Input id="p-to" type="date" value={search.endDate ?? ""} onChange={(e) => set({ endDate: e.target.value })} />
        </Field>
      </div>

      <QueryView query={chart} rows={2}>
        {({ data }) => {
          const perf = data.performanceSeries ?? {};
          const names = Object.keys(perf);
          const metric = search.metric && perf[search.metric] ? search.metric : names[0];
          const used = PARTS.filter((p) => (data.measurementsSeries ?? []).some((r) => r[p] !== undefined && r[p] !== null));
          return (
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Weight">
                <TrendChart kind="area" data={data.weightSeries ?? []} series={[{ key: "weight", label: "Weight" }]} />
              </Panel>
              <Panel title="Body measurements">
                <TrendChart data={used.length ? (data.measurementsSeries ?? []) : []} series={used.map((p) => ({ key: p, label: partLabel(p) }))} />
              </Panel>
              <Panel
                title="Performance"
                className="lg:col-span-2"
                action={names.length ? <Pick ariaLabel="Metric" className="w-44" value={metric} onChange={(v) => set({ metric: v })} options={names.map((n) => ({ value: n, label: n }))} /> : undefined}
              >
                <TrendChart data={metric ? (perf[metric] ?? []) : []} series={[{ key: "value", label: metric ?? "Value" }]} />
              </Panel>
            </div>
          );
        }}
      </QueryView>

      <h2 className="mb-3 mt-8 text-xl font-bold">Entries</h2>
      <QueryView query={list}>
        {(res) =>
          res.data.length ? (
            <>
              <ul className="space-y-3">
                {res.data.map((p) => (
                  <li key={idOf(p)} className="rounded-2xl border bg-card p-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold">{fmtDate(p.date ?? p.createdAt)}</h3>
                        <p className="text-sm text-muted-foreground">{p.weight ? `${round(p.weight, 1)} ${p.weightUnit ?? ""}` : "No weight recorded"}</p>
                      </div>
                      <div className="flex shrink-0 items-start gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit entry from ${fmtDate(p.date)}`} onClick={() => setForm(toForm(units, p))}>
                          <Pencil />
                        </Button>
                        <DeleteButton what="this entry" onConfirm={() => remove.mutate(idOf(p))} />
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {PARTS.filter((k) => p.bodyMeasurements?.[k] !== undefined && p.bodyMeasurements[k] !== null).map((k) => (
                        <Chip key={k}>
                          {partLabel(k)}: {round(p.bodyMeasurements?.[k], 1)} {k === "bodyFatPercent" ? "" : p.bodyMeasurements?.unit}
                        </Chip>
                      ))}
                      {(p.performanceMetrics ?? []).map((m) => (
                        <Chip key={m.name} tone="outline">
                          {m.name}: {round(m.value, 1)} {m.unit}
                        </Chip>
                      ))}
                    </div>
                    {p.notes ? <p className="mt-3 text-sm text-muted-foreground">{p.notes}</p> : null}
                  </li>
                ))}
              </ul>
              <Pager pagination={res.pagination} onPage={(n) => void navigate({ to: ".", search: (prev) => mergeSearch(prev, { page: String(n) }) })} />
            </>
          ) : (
            <EmptyState title="No entries yet" text="Add your weight, a measurement or a personal best to start your charts." />
          )
        }
      </QueryView>

      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={form?.id ? "Edit entry" : "Add progress entry"} onSubmit={() => form && save.mutate(form)} pending={save.isPending}>
        {form ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Date" htmlFor="p-date">
                <Input id="p-date" type="date" value={form.date} onChange={(e) => patch({ date: e.target.value })} />
              </Field>
              <Field label="Weight" htmlFor="p-weight">
                <Input id="p-weight" type="number" min={0} step="any" value={form.weight} onChange={(e) => patch({ weight: e.target.value })} />
              </Field>
              <Field label="Weight unit" htmlFor="p-wunit">
                <Pick id="p-wunit" value={form.weightUnit} onChange={(v) => patch({ weightUnit: v ?? "kg" })} options={[{ value: "kg", label: "kg" }, { value: "lb", label: "lb" }]} />
              </Field>
            </div>
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Body measurements</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {PARTS.map((k) => (
                  <Field key={k} label={partLabel(k)} htmlFor={`p-${k}`}>
                    <Input id={`p-${k}`} type="number" min={0} step="any" value={form.parts[k]} onChange={(e) => patch({ parts: { ...form.parts, [k]: e.target.value } })} />
                  </Field>
                ))}
                <Field label="Unit" htmlFor="p-unit">
                  <Pick id="p-unit" value={form.unit} onChange={(v) => patch({ unit: v ?? "cm" })} options={[{ value: "cm", label: "cm" }, { value: "in", label: "in" }]} />
                </Field>
              </div>
            </fieldset>
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Performance</legend>
              {form.metrics.map((m, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
                  <Input aria-label={`Metric ${i + 1} name`} placeholder="5K run" value={m.name} onChange={(e) => patch({ metrics: form.metrics.map((r, j) => (j === i ? { ...r, name: e.target.value } : r)) })} />
                  <Input aria-label={`Metric ${i + 1} value`} type="number" step="any" placeholder="Value" value={m.value} onChange={(e) => patch({ metrics: form.metrics.map((r, j) => (j === i ? { ...r, value: e.target.value } : r)) })} />
                  <Input aria-label={`Metric ${i + 1} unit`} placeholder="min" value={m.unit} onChange={(e) => patch({ metrics: form.metrics.map((r, j) => (j === i ? { ...r, unit: e.target.value } : r)) })} />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove metric ${i + 1}`} onClick={() => patch({ metrics: form.metrics.filter((_, j) => j !== i) })}>
                    <X />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => patch({ metrics: [...form.metrics, { name: "", value: "", unit: "" }] })}>
                <Plus /> Add metric
              </Button>
            </fieldset>
            <Field label="Notes" htmlFor="p-notes">
              <Textarea id="p-notes" rows={2} value={form.notes} onChange={(e) => patch({ notes: e.target.value })} />
            </Field>
          </>
        ) : null}
      </FormDialog>
    </>
  );
}
