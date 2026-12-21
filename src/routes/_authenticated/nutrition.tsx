import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DeleteButton, EmptyState, Field, FormDialog, PageHeader, Pager, Panel, Pick, QueryView, Stat } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { api } from "@/lib/api";
import { clean, dateToIso, fmtDate, idOf, label, mergeSearch, num, pageHead, round, str, strSearch, toDateInput, today } from "@/lib/format";
import { MEAL_TYPES, ORDERS } from "@/lib/options";
import type { NutritionLog, Paged } from "@/lib/types";

interface Summary {
  date: string;
  totals?: { calories?: number; protein?: number; carbs?: number; fat?: number };
  caloriesByMeal?: Record<string, number>;
  entriesCount?: number;
}

export const Route = createFileRoute("/_authenticated/nutrition")({
  validateSearch: strSearch(["date", "q", "mealType", "order", "page"] as const),
  head: () => pageHead("Nutrition", "Log meals with calories and macros, and see each day add up."),
  component: NutritionPage,
});

interface Item {
  name: string;
  quantity: string;
  unit: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
}
const emptyItem = (): Item => ({ name: "", quantity: "1", unit: "", calories: "", protein: "", carbs: "", fat: "" });
interface FormState {
  id?: string;
  date: string;
  mealType: string;
  notes: string;
  items: Item[];
}
const toForm = (date: string, m?: NutritionLog): FormState => ({
  ...(m ? { id: idOf(m) } : {}),
  date: toDateInput(m?.date) || date,
  mealType: m?.mealType ?? "breakfast",
  notes: m?.notes ?? "",
  items: m?.items?.length
    ? m.items.map((i) => ({ name: i.name, quantity: str(i.quantity), unit: i.unit ?? "", calories: str(i.calories), protein: str(i.protein), carbs: str(i.carbs), fat: str(i.fat) }))
    : [emptyItem()],
});
const toBody = (f: FormState) =>
  clean({
    date: dateToIso(f.date),
    mealType: f.mealType,
    notes: f.notes.trim(),
    items: f.items
      .filter((i) => i.name.trim())
      .map((i) => clean({ name: i.name.trim(), quantity: num(i.quantity), unit: i.unit.trim(), calories: num(i.calories), protein: num(i.protein), carbs: num(i.carbs), fat: num(i.fat) })),
  });
const MACROS = ["calories", "protein", "carbs", "fat"] as const;

function NutritionPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) =>
    void navigate({ to: ".", search: (prev) => mergeSearch(prev, { page: undefined, ...patch }), replace: true });
  const date = search.date ?? today();
  const [form, setForm] = useState<FormState | null>(null);

  const summary = useQuery({ queryKey: ["nutrition", "summary", date], queryFn: () => api<Summary>("/api/nutrition/summary", { query: { date } }) });
  const { date: _d, ...filters } = search;
  const list = useQuery({
    queryKey: ["nutrition", "list", filters],
    queryFn: () => api<Paged<NutritionLog>>("/api/nutrition", { query: { limit: 10, sortBy: "date", ...filters } }),
  });
  const refresh = ["nutrition", "dashboard", "analytics"];
  const save = useAction(
    (f: FormState) => api(f.id ? `/api/nutrition/${f.id}` : "/api/nutrition", { method: f.id ? "PUT" : "POST", body: toBody(f) }),
    { invalidate: refresh, success: "Meal saved.", onDone: () => setForm(null) },
  );
  const remove = useAction((id: string) => api(`/api/nutrition/${id}`, { method: "DELETE" }), { invalidate: refresh, success: "Meal deleted." });

  const patch = (p: Partial<FormState>) => setForm((f) => (f ? { ...f, ...p } : f));
  const patchItem = (i: number, p: Partial<Item>) => setForm((f) => (f ? { ...f, items: f.items.map((r, j) => (j === i ? { ...r, ...p } : r)) } : f));
  const submit = () => {
    if (!form) return;
    if (!form.items.some((i) => i.name.trim())) return void toast.error("Add at least one food item.");
    save.mutate(form);
  };

  return (
    <>
      <PageHeader title="Nutrition" description="What you ate, and what it added up to.">
        <Button onClick={() => setForm(toForm(date))}>
          <Plus /> Log a meal
        </Button>
      </PageHeader>

      <Panel
        title={`Day total · ${fmtDate(date)}`}
        action={<Input aria-label="Day" type="date" className="w-auto" value={date} onChange={(e) => set({ date: e.target.value || undefined })} />}
        className="mb-4"
      >
        <QueryView query={summary} rows={1}>
          {(s) => (
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat accent label="Calories" value={round(s.totals?.calories ?? 0)} hint={`${s.entriesCount ?? 0} meals logged`} />
                <Stat label="Protein" value={`${round(s.totals?.protein ?? 0)} g`} />
                <Stat label="Carbs" value={`${round(s.totals?.carbs ?? 0)} g`} />
                <Stat label="Fat" value={`${round(s.totals?.fat ?? 0)} g`} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                {MEAL_TYPES.map((m) => (
                  <div key={m} className="flex justify-between rounded-lg bg-muted px-3 py-2">
                    <dt>{label(m)}</dt>
                    <dd className="font-semibold tabular-nums">{round(s.caloriesByMeal?.[m] ?? 0)} kcal</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </QueryView>
      </Panel>

      <h2 className="mb-3 text-xl font-bold">All meals</h2>
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <Input aria-label="Search meals" placeholder="Search food" value={search.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
        <Pick ariaLabel="Meal type" all="All meal types" value={search.mealType} onChange={(v) => set({ mealType: v })} options={MEAL_TYPES} />
        <Pick ariaLabel="Order" value={search.order ?? "desc"} onChange={(v) => set({ order: v })} options={ORDERS} />
      </div>

      <QueryView query={list}>
        {(res) =>
          res.data.length ? (
            <>
              <ul className="space-y-3">
                {res.data.map((m) => (
                  <li key={idOf(m)} className="rounded-2xl border bg-card p-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-bold">{label(m.mealType)}</h3>
                        <p className="text-sm text-muted-foreground">
                          {fmtDate(m.date ?? m.createdAt)} · {round(m.totalCalories ?? 0)} kcal · P {round(m.totalProtein ?? 0)} g · C {round(m.totalCarbs ?? 0)} g · F {round(m.totalFat ?? 0)} g
                        </p>
                      </div>
                      <div className="flex shrink-0 items-start gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${m.mealType}`} onClick={() => setForm(toForm(date, m))}>
                          <Pencil />
                        </Button>
                        <DeleteButton what="this meal" onConfirm={() => remove.mutate(idOf(m))} />
                      </div>
                    </div>
                    <ul className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                      {(m.items ?? []).map((i, k) => (
                        <li key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-dashed py-1">
                          <span className="truncate">
                            {i.name} {i.quantity ? `· ${i.quantity} ${i.unit ?? ""}` : ""}
                          </span>
                          <span className="tabular-nums text-muted-foreground">{round(i.calories ?? 0)} kcal</span>
                        </li>
                      ))}
                    </ul>
                    {m.notes ? <p className="mt-3 text-sm text-muted-foreground">{m.notes}</p> : null}
                  </li>
                ))}
              </ul>
              <Pager pagination={res.pagination} onPage={(p) => set({ page: String(p) })} />
            </>
          ) : (
            <EmptyState title="No meals found" text="Log a meal to start tracking calories and macros." />
          )
        }
      </QueryView>

      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={form?.id ? "Edit meal" : "Log a meal"} onSubmit={submit} pending={save.isPending}>
        {form ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Meal" htmlFor="n-type">
                <Pick id="n-type" value={form.mealType} onChange={(v) => patch({ mealType: v ?? "breakfast" })} options={MEAL_TYPES} />
              </Field>
              <Field label="Date" htmlFor="n-date">
                <Input id="n-date" type="date" value={form.date} onChange={(e) => patch({ date: e.target.value })} />
              </Field>
            </div>
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Food items</legend>
              {form.items.map((r, i) => (
                <div key={i} className="space-y-2 rounded-xl border p-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                    <Input aria-label={`Item ${i + 1} name`} placeholder="Food, e.g. Oats" value={r.name} onChange={(e) => patchItem(i, { name: e.target.value })} />
                    <Button type="button" variant="ghost" size="icon" aria-label={`Remove item ${i + 1}`} onClick={() => patch({ items: form.items.filter((_, j) => j !== i) })}>
                      <X />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                    <Input aria-label={`Item ${i + 1} quantity`} type="number" min={0} step="any" placeholder="Qty" value={r.quantity} onChange={(e) => patchItem(i, { quantity: e.target.value })} />
                    <Input aria-label={`Item ${i + 1} unit`} placeholder="Unit" value={r.unit} onChange={(e) => patchItem(i, { unit: e.target.value })} />
                    {MACROS.map((k) => (
                      <Input key={k} aria-label={`Item ${i + 1} ${k}`} type="number" min={0} step="any" placeholder={k === "calories" ? "kcal" : `${label(k)} g`} value={r[k]} onChange={(e) => patchItem(i, { [k]: e.target.value })} />
                    ))}
                  </div>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => patch({ items: [...form.items, emptyItem()] })}>
                <Plus /> Add item
              </Button>
            </fieldset>
            <Field label="Notes" htmlFor="n-notes">
              <Textarea id="n-notes" rows={2} value={form.notes} onChange={(e) => patch({ notes: e.target.value })} />
            </Field>
          </>
        ) : null}
      </FormDialog>
    </>
  );
}
