import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Chip, EmptyState, PageHeader, Panel, QueryView, Stat } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Progress as Bar } from "@/components/ui/progress";
import { api } from "@/lib/api";
import { fmtDate, goalPercent, idOf, label, pageHead, round } from "@/lib/format";
import type { AppNotification, Goal, NutritionLog, Progress, User, Workout } from "@/lib/types";

interface Dashboard {
  user?: User;
  summary?: {
    workoutsThisWeek?: number;
    completedWorkoutsThisWeek?: number;
    caloriesBurnedThisWeek?: number;
    todayCalories?: number;
    todayMacros?: { protein?: number; carbs?: number; fat?: number };
    latestWeight?: number | null;
    latestWeightUnit?: string;
    unreadNotifications?: number;
  };
  recentWorkouts?: Workout[];
  recentNutrition?: NutritionLog[];
  latestProgress?: Progress | null;
  activeGoals?: Goal[];
  recentNotifications?: AppNotification[];
}

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Dashboard", "Your week in workouts, meals, weight and goals."),
  component: DashboardPage,
});

const More = ({ to, children }: { to: "/workouts" | "/nutrition" | "/goals" | "/notifications" | "/progress"; children: string }) => (
  <Button asChild variant="ghost" size="sm">
    <Link to={to}>
      {children} <ArrowRight />
    </Link>
  </Button>
);

function DashboardPage() {
  const query = useQuery({ queryKey: ["dashboard"], queryFn: () => api<{ data: Dashboard }>("/api/dashboard") });
  return (
    <QueryView query={query} rows={4}>
      {({ data }) => {
        const s = data.summary ?? {};
        const macros = s.todayMacros ?? {};
        const workouts = data.recentWorkouts ?? [];
        const meals = data.recentNutrition ?? [];
        const goals = data.activeGoals ?? [];
        const notes = data.recentNotifications ?? [];
        return (
          <>
            <PageHeader title={`Hi, ${data.user?.name?.split(" ")[0] ?? "there"}`} description="Here's where your week stands.">
              <Button asChild>
                <Link to="/workouts">Log a workout</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/nutrition">Log a meal</Link>
              </Button>
            </PageHeader>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat accent label="Workouts this week" value={round(s.workoutsThisWeek ?? 0)} hint={`${round(s.completedWorkoutsThisWeek ?? 0)} completed`} />
              <Stat label="Calories burned" value={round(s.caloriesBurnedThisWeek ?? 0)} hint="This week" />
              <Stat label="Calories eaten" value={round(s.todayCalories ?? 0)} hint="Today" />
              <Stat label="Latest weight" value={s.latestWeight ? `${round(s.latestWeight, 1)} ${s.latestWeightUnit ?? ""}` : "—"} hint={data.latestProgress?.date ? fmtDate(data.latestProgress.date) : "No entry yet"} />
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Panel title="Today's macros" action={<More to="/nutrition">Nutrition</More>}>
                <dl className="grid grid-cols-3 gap-3 text-center">
                  {(["protein", "carbs", "fat"] as const).map((k) => (
                    <div key={k} className="rounded-xl bg-muted p-3">
                      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{k}</dt>
                      <dd className="font-display text-2xl font-extrabold tabular-nums">{round(macros[k] ?? 0)} g</dd>
                    </div>
                  ))}
                </dl>
              </Panel>

              <Panel title="Active goals" action={<More to="/goals">All goals</More>}>
                {goals.length ? (
                  <ul className="space-y-4">
                    {goals.slice(0, 4).map((g) => {
                      const pct = goalPercent(g.currentValue, g.targetValue);
                      return (
                        <li key={idOf(g)}>
                          <div className="mb-1.5 grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                            <span className="truncate font-medium">{g.title}</span>
                            <span className="tabular-nums text-muted-foreground">
                              {round(g.currentValue ?? 0, 1)} / {round(g.targetValue, 1)} {g.unit}
                            </span>
                          </div>
                          <Bar value={pct} aria-label={`${g.title}: ${pct}%`} />
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <EmptyState title="No active goals" text="Set a target to keep yourself honest." />
                )}
              </Panel>

              <Panel title="Recent workouts" action={<More to="/workouts">All workouts</More>}>
                {workouts.length ? (
                  <ul className="divide-y">
                    {workouts.slice(0, 5).map((w) => (
                      <li key={idOf(w)} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{w.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {fmtDate(w.workoutDate ?? w.createdAt)} · {label(w.category)} · {round(w.durationMinutes ?? 0)} min
                          </p>
                        </div>
                        <Chip tone={w.status === "completed" ? "primary" : "outline"}>{label(w.status)}</Chip>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title="No workouts yet" text="Your latest sessions will show up here." />
                )}
              </Panel>

              <Panel title="Recent meals" action={<More to="/nutrition">All meals</More>}>
                {meals.length ? (
                  <ul className="divide-y">
                    {meals.slice(0, 5).map((m) => (
                      <li key={idOf(m)} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{label(m.mealType)}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {fmtDate(m.date ?? m.createdAt)} · {(m.items ?? []).map((i) => i.name).join(", ") || "No items"}
                          </p>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">{round(m.totalCalories ?? 0)} kcal</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title="No meals logged" text="Log breakfast to get the day started." />
                )}
              </Panel>

              <Panel title="Latest progress" action={<More to="/progress">Progress</More>}>
                {data.latestProgress ? (
                  <div className="space-y-2 text-sm">
                    <p className="text-muted-foreground">{fmtDate(data.latestProgress.date)}</p>
                    <p className="font-display text-3xl font-extrabold tabular-nums">
                      {data.latestProgress.weight ? `${round(data.latestProgress.weight, 1)} ${data.latestProgress.weightUnit ?? ""}` : "—"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(data.latestProgress.performanceMetrics ?? []).map((m) => (
                        <Chip key={m.name}>
                          {m.name}: {round(m.value, 1)} {m.unit}
                        </Chip>
                      ))}
                    </div>
                  </div>
                ) : (
                  <EmptyState title="Nothing recorded" text="Add your weight or a personal best." />
                )}
              </Panel>

              <Panel title="Notifications" action={<More to="/notifications">See all</More>}>
                {notes.length ? (
                  <ul className="divide-y">
                    {notes.slice(0, 5).map((n) => (
                      <li key={idOf(n)} className="py-3 first:pt-0 last:pb-0">
                        <p className="text-sm font-medium">{n.title ?? label(n.type)}</p>
                        <p className="text-xs text-muted-foreground">
                          {n.message} · {fmtDate(n.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title="All quiet" text="Workout, goal and follower updates land here." />
                )}
              </Panel>
            </div>
          </>
        );
      }}
    </QueryView>
  );
}
