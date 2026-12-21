import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { Chip, DeleteButton, EmptyState, Field, FormDialog, PageHeader, Pick, QueryView } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress as Bar } from "@/components/ui/progress";
import { useAction } from "@/hooks/use-action";
import { api } from "@/lib/api";
import { clean, fmtDate, goalPercent, idOf, label, mergeSearch, num, pageHead, round, str, strSearch, toDateInput } from "@/lib/format";
import { GOAL_CATEGORIES, GOAL_STATUSES } from "@/lib/options";
import type { Goal } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/goals")({
  validateSearch: strSearch(["status", "category"] as const),
  head: () => pageHead("Goals", "Set fitness targets with deadlines and follow how close you are."),
  component: GoalsPage,
});

interface FormState {
  id?: string;
  title: string;
  category: string;
  targetValue: string;
  currentValue: string;
  unit: string;
  deadline: string;
  status: string;
}
const toForm = (g?: Goal): FormState => ({
  ...(g ? { id: idOf(g) } : {}),
  title: g?.title ?? "",
  category: g?.category ?? "performance",
  targetValue: str(g?.targetValue),
  currentValue: str(g?.currentValue ?? 0),
  unit: g?.unit ?? "",
  deadline: toDateInput(g?.deadline),
  status: g?.status ?? "active",
});

function GoalsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) => void navigate({ to: ".", search: (prev) => mergeSearch(prev, patch), replace: true });
  const [form, setForm] = useState<FormState | null>(null);
  const query = useQuery({ queryKey: ["goals", search], queryFn: () => api<{ data: Goal[] }>("/api/goals", { query: search }) });
  const refresh = ["goals", "dashboard", "notifications"];
  const save = useAction(
    (f: FormState) =>
      api(f.id ? `/api/goals/${f.id}` : "/api/goals", {
        method: f.id ? "PUT" : "POST",
        body: clean({ title: f.title.trim(), category: f.category, targetValue: num(f.targetValue), currentValue: num(f.currentValue), unit: f.unit.trim(), deadline: f.deadline, status: f.status }),
      }),
    { invalidate: refresh, success: "Goal saved.", onDone: () => setForm(null) },
  );
  const remove = useAction((id: string) => api(`/api/goals/${id}`, { method: "DELETE" }), { invalidate: refresh, success: "Goal deleted." });
  const patch = (p: Partial<FormState>) => setForm((f) => (f ? { ...f, ...p } : f));

  return (
    <>
      <PageHeader title="Goals" description="Pick a target. Update it as you get closer.">
        <Button onClick={() => setForm(toForm())}>
          <Plus /> New goal
        </Button>
      </PageHeader>
      <div className="mb-4 grid gap-2 sm:max-w-md sm:grid-cols-2">
        <Pick ariaLabel="Status" all="Any status" value={search.status} onChange={(v) => set({ status: v })} options={GOAL_STATUSES} />
        <Pick ariaLabel="Category" all="All categories" value={search.category} onChange={(v) => set({ category: v })} options={GOAL_CATEGORIES} />
      </div>
      <QueryView query={query}>
        {(res) => {
          const goals = res.data ?? [];
          return goals.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {goals.map((g) => {
                const pct = goalPercent(g.currentValue, g.targetValue);
                return (
                  <li key={idOf(g)} className="rounded-2xl border bg-card p-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <h2 className="truncate text-lg font-bold">{g.title}</h2>
                      <div className="flex shrink-0 gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${g.title}`} onClick={() => setForm(toForm(g))}>
                          <Pencil />
                        </Button>
                        <DeleteButton what={g.title} onConfirm={() => remove.mutate(idOf(g))} />
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Chip tone={g.status === "achieved" ? "primary" : "outline"}>{label(g.status)}</Chip>
                      <Chip>{label(g.category)}</Chip>
                      {g.deadline ? <Chip tone="outline">Due {fmtDate(g.deadline)}</Chip> : null}
                    </div>
                    <div className="mt-4 flex items-baseline justify-between gap-3">
                      <p className="font-display text-3xl font-extrabold tabular-nums">{pct}%</p>
                      <p className="text-sm tabular-nums text-muted-foreground">
                        {round(g.currentValue ?? 0, 1)} of {round(g.targetValue, 1)} {g.unit}
                      </p>
                    </div>
                    <Bar className="mt-2" value={pct} aria-label={`${g.title}: ${pct}%`} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title="No goals yet" text="Set a target value and FitTrack marks it achieved when you reach it." />
          );
        }}
      </QueryView>

      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={form?.id ? "Edit goal" : "New goal"} onSubmit={() => form && save.mutate(form)} pending={save.isPending}>
        {form ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" htmlFor="g-title" className="sm:col-span-2">
              <Input id="g-title" required value={form.title} onChange={(e) => patch({ title: e.target.value })} placeholder="Bench press 100 kg" />
            </Field>
            <Field label="Target" htmlFor="g-target">
              <Input id="g-target" type="number" step="any" required value={form.targetValue} onChange={(e) => patch({ targetValue: e.target.value })} />
            </Field>
            <Field label="Current" htmlFor="g-current">
              <Input id="g-current" type="number" step="any" value={form.currentValue} onChange={(e) => patch({ currentValue: e.target.value })} />
            </Field>
            <Field label="Unit" htmlFor="g-unit">
              <Input id="g-unit" value={form.unit} onChange={(e) => patch({ unit: e.target.value })} placeholder="kg" />
            </Field>
            <Field label="Deadline" htmlFor="g-deadline">
              <Input id="g-deadline" type="date" value={form.deadline} onChange={(e) => patch({ deadline: e.target.value })} />
            </Field>
            <Field label="Category" htmlFor="g-category">
              <Pick id="g-category" value={form.category} onChange={(v) => patch({ category: v ?? "other" })} options={GOAL_CATEGORIES} />
            </Field>
            <Field label="Status" htmlFor="g-status">
              <Pick id="g-status" value={form.status} onChange={(v) => patch({ status: v ?? "active" })} options={GOAL_STATUSES} />
            </Field>
          </div>
        ) : null}
      </FormDialog>
    </>
  );
}
