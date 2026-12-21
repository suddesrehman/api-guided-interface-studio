import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { Chip, DeleteButton, EmptyState, Field, FormDialog, PageHeader, Pick, QueryView } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAction } from "@/hooks/use-action";
import { api } from "@/lib/api";
import { clean, idOf, label, mergeSearch, pageHead, strSearch } from "@/lib/format";
import { DAYS, REMINDER_TYPES } from "@/lib/options";
import type { Reminder } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/reminders")({
  validateSearch: strSearch(["type", "isActive"] as const),
  head: () => pageHead("Reminders", "Set reminders for workouts, meals, water and goals."),
  component: RemindersPage,
});

interface FormState {
  id?: string;
  title: string;
  type: string;
  message: string;
  time: string;
  daysOfWeek: number[];
  isActive: boolean;
}
const toForm = (r?: Reminder): FormState => ({
  ...(r ? { id: idOf(r) } : {}),
  title: r?.title ?? "",
  type: r?.type ?? "workout",
  message: r?.message ?? "",
  time: r?.time ?? "07:00",
  daysOfWeek: r?.daysOfWeek ?? [1, 3, 5],
  isActive: r?.isActive ?? true,
});

function RemindersPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) => void navigate({ to: ".", search: (prev) => mergeSearch(prev, patch), replace: true });
  const [form, setForm] = useState<FormState | null>(null);
  const query = useQuery({ queryKey: ["reminders", search], queryFn: () => api<{ data: Reminder[] }>("/api/reminders", { query: search }) });
  const save = useAction(
    (f: FormState) =>
      api(f.id ? `/api/reminders/${f.id}` : "/api/reminders", {
        method: f.id ? "PUT" : "POST",
        body: { ...clean({ title: f.title.trim(), type: f.type, message: f.message.trim(), time: f.time }), daysOfWeek: [...f.daysOfWeek].sort(), isActive: f.isActive },
      }),
    { invalidate: ["reminders"], success: "Reminder saved.", onDone: () => setForm(null) },
  );
  const toggle = useAction((id: string) => api(`/api/reminders/${id}/toggle`, { method: "PATCH" }), { invalidate: ["reminders"] });
  const remove = useAction((id: string) => api(`/api/reminders/${id}`, { method: "DELETE" }), { invalidate: ["reminders"], success: "Reminder deleted." });
  const patch = (p: Partial<FormState>) => setForm((f) => (f ? { ...f, ...p } : f));

  return (
    <>
      <PageHeader title="Reminders" description="Nudges for training, meals, water and goals.">
        <Button onClick={() => setForm(toForm())}>
          <Plus /> New reminder
        </Button>
      </PageHeader>
      <div className="mb-4 grid gap-2 sm:max-w-md sm:grid-cols-2">
        <Pick ariaLabel="Type" all="All types" value={search.type} onChange={(v) => set({ type: v })} options={REMINDER_TYPES} />
        <Pick ariaLabel="State" all="On and off" value={search.isActive} onChange={(v) => set({ isActive: v })} options={[{ value: "true", label: "On" }, { value: "false", label: "Off" }]} />
      </div>
      <QueryView query={query}>
        {(res) => {
          const items = res.data ?? [];
          return items.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {items.map((r) => (
                <li key={idOf(r)} className="rounded-2xl border bg-card p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-3xl font-extrabold tabular-nums">{r.time ?? "—"}</p>
                      <h2 className="truncate font-bold">{r.title}</h2>
                    </div>
                    <Switch checked={!!r.isActive} onCheckedChange={() => toggle.mutate(idOf(r))} aria-label={`${r.title} is ${r.isActive ? "on" : "off"}`} />
                  </div>
                  {r.message ? <p className="mt-1 text-sm text-muted-foreground">{r.message}</p> : null}
                  <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      <Chip tone="primary">{label(r.type)}</Chip>
                      {(r.daysOfWeek ?? []).map((d) => (
                        <Chip key={d} tone="outline">
                          {DAYS[d]}
                        </Chip>
                      ))}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${r.title}`} onClick={() => setForm(toForm(r))}>
                        <Pencil />
                      </Button>
                      <DeleteButton what={r.title} onConfirm={() => remove.mutate(idOf(r))} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No reminders" text="Add one for your next session or meal." />
          );
        }}
      </QueryView>

      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title={form?.id ? "Edit reminder" : "New reminder"} onSubmit={() => form && save.mutate(form)} pending={save.isPending}>
        {form ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" htmlFor="rm-title" className="sm:col-span-2">
                <Input id="rm-title" required value={form.title} onChange={(e) => patch({ title: e.target.value })} placeholder="Morning gym" />
              </Field>
              <Field label="Type" htmlFor="rm-type">
                <Pick id="rm-type" value={form.type} onChange={(v) => patch({ type: v ?? "custom" })} options={REMINDER_TYPES} />
              </Field>
              <Field label="Time" htmlFor="rm-time">
                <Input id="rm-time" type="time" required value={form.time} onChange={(e) => patch({ time: e.target.value })} />
              </Field>
              <Field label="Message" htmlFor="rm-message" className="sm:col-span-2">
                <Input id="rm-message" value={form.message} onChange={(e) => patch({ message: e.target.value })} placeholder="Time to train!" />
              </Field>
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-medium" id="rm-days">
                Days
              </p>
              <ToggleGroup type="multiple" variant="outline" aria-labelledby="rm-days" className="flex-wrap justify-start" value={form.daysOfWeek.map(String)} onValueChange={(v) => patch({ daysOfWeek: v.map(Number) })}>
                {DAYS.map((d, i) => (
                  <ToggleGroupItem key={d} value={String(i)} className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                    {d}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <label className="flex items-center gap-3 text-sm">
              <Switch checked={form.isActive} onCheckedChange={(c) => patch({ isActive: c })} /> Reminder is on
            </label>
          </>
        ) : null}
      </FormDialog>
    </>
  );
}
