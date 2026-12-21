import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { UserRow } from "@/components/user-row";
import { Chip, EmptyState, PageHeader, Panel, Pick, QueryView } from "@/components/common";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { fmtDate, idOf, label, mergeSearch, pageHead, round, strSearch } from "@/lib/format";
import { MEAL_TYPES, ORDERS, WORKOUT_CATEGORIES } from "@/lib/options";
import type { NutritionLog, PublicUser, Workout } from "@/lib/types";

const TYPES = [
  { value: "workouts", label: "Workouts" },
  { value: "nutrition", label: "Nutrition" },
  { value: "users", label: "People" },
] as const;
interface Results {
  workouts?: Workout[];
  nutrition?: NutritionLog[];
  users?: PublicUser[];
}

export const Route = createFileRoute("/_authenticated/search")({
  validateSearch: strSearch(["q", "type", "category", "tag", "mealType", "startDate", "endDate", "order"] as const),
  head: () => pageHead("Search", "Search your workouts, meals and other FitTrack members."),
  component: SearchPage,
});

function SearchPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) => void navigate({ to: ".", search: (prev) => mergeSearch(prev, patch), replace: true });
  const active = Object.values(search).some(Boolean);
  const query = useQuery({
    queryKey: ["search", search],
    queryFn: () => api<{ data: Results }>("/api/search", { query: { type: "all", limit: 10, ...search } }),
    enabled: active,
  });

  return (
    <>
      <PageHeader title="Search" description="Find a workout, a meal or another member." />
      <div className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Input className="sm:col-span-2" aria-label="Search for" placeholder="Search for…" value={search.q ?? ""} onChange={(e) => set({ q: e.target.value })} autoFocus />
        <Pick ariaLabel="Result type" all="Everything" value={search.type} onChange={(v) => set({ type: v })} options={TYPES} />
        <Pick ariaLabel="Order" value={search.order ?? "desc"} onChange={(v) => set({ order: v })} options={ORDERS} />
        <Pick ariaLabel="Workout category" all="All workout categories" value={search.category} onChange={(v) => set({ category: v })} options={WORKOUT_CATEGORIES} />
        <Pick ariaLabel="Meal type" all="All meal types" value={search.mealType} onChange={(v) => set({ mealType: v })} options={MEAL_TYPES} />
        <Input aria-label="From date" type="date" value={search.startDate ?? ""} onChange={(e) => set({ startDate: e.target.value })} />
        <Input aria-label="To date" type="date" value={search.endDate ?? ""} onChange={(e) => set({ endDate: e.target.value })} />
      </div>

      {!active ? (
        <EmptyState title="Type something to search" text="Results from workouts, meals and people appear here." />
      ) : (
        <QueryView query={query}>
          {({ data }) => {
            const w = data.workouts ?? [];
            const n = data.nutrition ?? [];
            const u = data.users ?? [];
            if (!w.length && !n.length && !u.length) return <EmptyState title="No results" text="Try a different word or remove a filter." />;
            return (
              <div className="grid gap-4 lg:grid-cols-3">
                {w.length ? (
                  <Panel title={`Workouts (${w.length})`}>
                    <ul className="divide-y">
                      {w.map((x) => (
                        <li key={idOf(x)} className="py-3 first:pt-0 last:pb-0">
                          <Link to="/workouts" search={{ q: x.title }} className="font-medium underline-offset-4 hover:underline">
                            {x.title}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {fmtDate(x.workoutDate ?? x.createdAt)} · {label(x.category)}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {(x.tags ?? []).map((t) => (
                              <Chip key={t} tone="outline">
                                #{t}
                              </Chip>
                            ))}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </Panel>
                ) : null}
                {n.length ? (
                  <Panel title={`Meals (${n.length})`}>
                    <ul className="divide-y">
                      {n.map((x) => (
                        <li key={idOf(x)} className="py-3 first:pt-0 last:pb-0">
                          <p className="font-medium">
                            {label(x.mealType)} · {round(x.totalCalories ?? 0)} kcal
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {fmtDate(x.date ?? x.createdAt)} · {(x.items ?? []).map((i) => i.name).join(", ")}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </Panel>
                ) : null}
                {u.length ? (
                  <Panel title={`People (${u.length})`}>
                    <ul className="space-y-3">
                      {u.map((x) => (
                        <li key={idOf(x)}>
                          <UserRow user={x} />
                        </li>
                      ))}
                    </ul>
                  </Panel>
                ) : null}
              </div>
            );
          }}
        </QueryView>
      )}
    </>
  );
}
