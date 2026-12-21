import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";

import { Chip, DeleteButton, EmptyState, Field, FormDialog, PageHeader, Pager, Pick, QueryView } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { api } from "@/lib/api";
import { clean, dateToIso, fmtDate, idOf, label, mergeSearch, num, pageHead, round, str, strSearch, toDateInput, today } from "@/lib/format";
import { ORDERS, WORKOUT_CATEGORIES, WORKOUT_STATUSES } from "@/lib/options";
import type { Paged, Workout } from "@/lib/types";

const SORTS = [
  { value: "workoutDate", label: "Date" },
  { value: "title", label: "Title" },
  { value: "durationMinutes", label: "Duration" },
  { value: "caloriesBurned", label: "Calories" },
  { value: "createdAt", label: "Created" },
] as const;

export const Route = createFileRoute("/_authenticated/workouts")({
  validateSearch: strSearch(["q", "category", "status", "tag", "startDate", "endDate", "sortBy", "order", "page"] as const),
  head: () => pageHead("Workouts", "Plan, log and review your workout routines."),
  component: WorkoutsPage,
});

interface Row {
  name: string;
  sets: string;
  reps: string;
  weight: string;
  unit: string;
  notes: string;
}
const emptyRow = (): Row => ({ name: "", sets: "", reps: "", weight: "", unit: "kg", notes: "" });
interface FormState {
  id?: string;
  title: string;
  category: string;
  tags: string;
  notes: string;
  durationMinutes: string;
  caloriesBurned: string;
  status: string;
  workoutDate: string;
  exercises: Row[];
}
const toForm = (w?: Workout): FormState => ({
  ...(w ? { id: idOf(w) } : {}),
  title: w?.title ?? "",
  category: w?.category ?? "strength",
  tags: (w?.tags ?? []).join(", "),
  notes: w?.notes ?? "",
  durationMinutes: str(w?.durationMinutes),
  caloriesBurned: str(w?.caloriesBurned),
  status: w?.status ?? "planned",
  workoutDate: toDateInput(w?.workoutDate) || today(),
  exercises: w?.exercises?.length
    ? w.exercises.map((e) => ({ name: e.name, sets: str(e.sets), reps: str(e.reps), weight: str(e.weight), unit: e.unit ?? "kg", notes: e.notes ?? "" }))
    : [emptyRow()],
});
const toBody = (f: FormState) =>
  clean({
    title: f.title.trim(),
    category: f.category,
    tags: f.tags.split(",").map((t) => t.trim()).filter(Boolean),
    notes: f.notes.trim(),
    durationMinutes: num(f.durationMinutes),
    caloriesBurned: num(f.caloriesBurned),
    status: f.status,
    workoutDate: dateToIso(f.workoutDate),
    exercises: f.exercises
      .filter((e) => e.name.trim())
      .map((e) => clean({ name: e.name.trim(), sets: num(e.sets), reps: num(e.reps), weight: num(e.weight), unit: e.unit, notes: e.notes.trim() })),
  });

function WorkoutsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) =>
    void navigate({ to: ".", search: (prev) => mergeSearch(prev, { page: undefined, ...patch }), replace: true });
  const [form, setForm] = useState<FormState | null>(null);

  const query = useQuery({
    queryKey: ["workouts", search],
    queryFn: () => api<Paged<Workout>>("/api/workouts", { query: { limit: 10, ...search } }),
  });
  const refresh = ["workouts", "dashboard", "analytics", "notifications"];
  const save = useAction(
    (f: FormState) => api(f.id ? `/api/workouts/${f.id}` : "/api/workouts", { method: f.id ? "PUT" : "POST", body: toBody(f) }),
    { invalidate: refresh, success: "Workout saved.", onDone: () => setForm(null) },
  );
  const complete = useAction((id: string) => api(`/api/workouts/${id}/complete`, { method: "POST", body: {} }), { invalidate: refresh, success: "Workout completed. Nice work." });
  const remove = useAction((id: string) => api(`/api/workouts/${id}`, { method: "DELETE" }), { invalidate: refresh, success: "Workout deleted." });

  const patch = (p: Partial<FormState>) => setForm((f) => (f ? { ...f, ...p } : f));
  const patchRow = (i: number, p: Partial<Row>) => setForm((f) => (f ? { ...f, exercises: f.exercises.map((r, j) => (j === i ? { ...r, ...p } : r)) } : f));

  return (
    <>
      <PageHeader title="Workouts" description="Plan routines, log sessions and tick them off.">
        <Button onClick={() => setForm(toForm())}>
          <Plus /> New workout
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Input aria-label="Search workouts" placeholder="Search by title" value={search.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
        <Pick ariaLabel="Category" all="All categories" value={search.category} onChange={(v) => set({ category: v })} options={WORKOUT_CATEGORIES} />
        <Pick ariaLabel="Status" all="Any status" value={search.status} onChange={(v) => set({ status: v })} options={WORKOUT_STATUSES} />
        <Input aria-label="Tag" placeholder="Tag, e.g. chest" value={search.tag ?? ""} onChange={(e) => set({ tag: e.target.value })} />
        <Input aria-label="From date" type="date" value={search.startDate ?? ""} onChange={(e) => set({ startDate: e.target.value })} />
        <Input aria-label="To date" type="date" value={search.endDate ?? ""} onChange={(e) => set({ endDate: e.target.value })} />
        <Pick ariaLabel="Sort by" value={search.sortBy ?? "workoutDate"} onChange={(v) => set({ sortBy: v })} options={SORTS} />
        <Pick ariaLabel="Order" value={search.order ?? "desc"} onChange={(v) => set({ order: v })} options={ORDERS} />
      </div>

      <QueryView query={query}>
        {(res) =>
          res.data.length ? (
            <>
              <ul className="space-y-3">
                {res.data.map((w) => (
                  <li key={idOf(w)} className="rounded-2xl border bg-card p-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-bold">{w.title}</h2>
                        <p className="text-sm text-muted-foreground">
                          {fmtDate(w.workoutDate ?? w.createdAt)} · {round(w.durationMinutes ?? 0)} min · {round(w.caloriesBurned ?? 0)} kcal
                        </p>
                      </div>
                      <div className="flex shrink-0 items-start gap-1">
                        {w.status !== "completed" ? (
                          <Button size="sm" onClick={() => complete.mutate(idOf(w))} disabled={complete.isPending}>
                            <Check /> <span className="hidden sm:inline">Complete</span>
                          </Button>
                        ) : null}
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${w.title}`} onClick={() => setForm(toForm(w))}>
                          <Pencil />
                        </Button>
                        <DeleteButton what={w.title} onConfirm={() => remove.mutate(idOf(w))} />
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Chip tone={w.status === "completed" ? "primary" : "outline"}>{label(w.status)}</Chip>
                      <Chip>{label(w.category)}</Chip>
                      {(w.tags ?? []).map((t) => (
                        <Chip key={t} tone="outline">
                          #{t}
                        </Chip>
                      ))}
                    </div>
                    {w.exercises?.length ? (
                      <ul className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                        {w.exercises.map((e, i) => (
                          <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-dashed py-1">
                            <span className="truncate">{e.name}</span>
                            <span className="tabular-nums text-muted-foreground">
                              {e.sets ?? "—"} × {e.reps ?? "—"}
                              {e.weight ? ` @ ${e.weight} ${e.unit ?? ""}` : ""}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {w.notes ? <p className="mt-3 text-sm text-muted-foreground">{w.notes}</p> : null}
                  </li>
                ))}
              </ul>
              <Pager pagination={res.pagination} onPage={(p) => set({ page: String(p) })} />
            </>
          ) : (
            <EmptyState title="No workouts found" text="Create your first routine, or loosen the filters.">
              <Button onClick={() => setForm(toForm())}>
                <Plus /> New workout
              </Button>
            </EmptyState>
          )
        }
      </QueryView>

      <FormDialog
        open={!!form}
        onOpenChange={(o) => !o && setForm(null)}
        title={form?.id ? "Edit workout" : "New workout"}
        onSubmit={() => form && save.mutate(form)}
        pending={save.isPending}
      >
        {form ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" htmlFor="w-title" className="sm:col-span-2">
                <Input id="w-title" required value={form.title} onChange={(e) => patch({ title: e.target.value })} placeholder="Push day" />
              </Field>
              <Field label="Category" htmlFor="w-category">
                <Pick id="w-category" value={form.category} onChange={(v) => patch({ category: v ?? "other" })} options={WORKOUT_CATEGORIES} />
              </Field>
              <Field label="Status" htmlFor="w-status">
                <Pick id="w-status" value={form.status} onChange={(v) => patch({ status: v ?? "planned" })} options={WORKOUT_STATUSES} />
              </Field>
              <Field label="Date" htmlFor="w-date">
                <Input id="w-date" type="date" value={form.workoutDate} onChange={(e) => patch({ workoutDate: e.target.value })} />
              </Field>
              <Field label="Tags" htmlFor="w-tags" hint="Separate with commas.">
                <Input id="w-tags" value={form.tags} onChange={(e) => patch({ tags: e.target.value })} placeholder="chest, shoulders" />
              </Field>
              <Field label="Duration (minutes)" htmlFor="w-duration">
                <Input id="w-duration" type="number" min={0} value={form.durationMinutes} onChange={(e) => patch({ durationMinutes: e.target.value })} />
              </Field>
              <Field label="Calories burned" htmlFor="w-cal">
                <Input id="w-cal" type="number" min={0} value={form.caloriesBurned} onChange={(e) => patch({ caloriesBurned: e.target.value })} />
              </Field>
            </div>

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Exercises</legend>
              {form.exercises.map((r, i) => (
                <div key={i} className="space-y-2 rounded-xl border p-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <Input aria-label={`Exercise ${i + 1} name`} placeholder="Exercise name" value={r.name} onChange={(e) => patchRow(i, { name: e.target.value })} />
                    <Button type="button" variant="ghost" size="icon" aria-label={`Remove exercise ${i + 1}`} onClick={() => patch({ exercises: form.exercises.filter((_, j) => j !== i) })}>
                      <X />
                    </Button>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <Input aria-label={`Exercise ${i + 1} sets`} type="number" min={0} placeholder="Sets" value={r.sets} onChange={(e) => patchRow(i, { sets: e.target.value })} />
                    <Input aria-label={`Exercise ${i + 1} reps`} type="number" min={0} placeholder="Reps" value={r.reps} onChange={(e) => patchRow(i, { reps: e.target.value })} />
                    <Input aria-label={`Exercise ${i + 1} weight`} type="number" min={0} step="any" placeholder="Weight" value={r.weight} onChange={(e) => patchRow(i, { weight: e.target.value })} />
                    <Pick ariaLabel={`Exercise ${i + 1} unit`} value={r.unit} onChange={(v) => patchRow(i, { unit: v ?? "kg" })} options={[{ value: "kg", label: "kg" }, { value: "lb", label: "lb" }]} />
                  </div>
                  <Input aria-label={`Exercise ${i + 1} notes`} placeholder="Notes (optional)" value={r.notes} onChange={(e) => patchRow(i, { notes: e.target.value })} />
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => patch({ exercises: [...form.exercises, emptyRow()] })}>
                <Plus /> Add exercise
              </Button>
            </fieldset>

            <Field label="Notes" htmlFor="w-notes">
              <Textarea id="w-notes" rows={2} value={form.notes} onChange={(e) => patch({ notes: e.target.value })} />
            </Field>
          </>
        ) : null}
      </FormDialog>
    </>
  );
}
