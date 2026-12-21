import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { DonutChart, TrendChart } from "@/components/charts";
import { PageHeader, Panel, Pick, QueryView, Stat } from "@/components/common";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { label, mergeSearch, pageHead, round, strSearch } from "@/lib/format";

const RANGES = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "365", label: "Last year" },
] as const;

interface Lift {
  date: string;
  weight?: number;
  volume?: number;
}
interface WorkoutStats {
  summary?: { totalWorkouts?: number; completedWorkouts?: number; totalDurationMinutes?: number; totalCaloriesBurned?: number };
  frequency?: { date: string; count: number }[];
  categoryBreakdown?: { category: string; count: number }[];
  liftingProgression?: Record<string, Lift[]>;
}
interface NutritionStats {
  summary?: { totalEntries?: number; daysLogged?: number; avgDailyCalories?: number; avgDailyProtein?: number; avgDailyCarbs?: number; avgDailyFat?: number };
  macroDistribution?: { grams?: { protein?: number; carbs?: number; fat?: number } };
  caloriesByMealType?: Record<string, number>;
  dailyTrends?: { date: string; calories: number; protein: number; carbs: number; fat: number }[];
}
interface ProgressStats {
  summary?: { entriesCount?: number; startWeight?: number | null; currentWeight?: number | null; weightChange?: number | null };
  weightSeries?: { date: string; weight: number }[];
  measurementsSeries?: Record<string, string | number>[];
}

export const Route = createFileRoute("/_authenticated/analytics")({
  validateSearch: strSearch(["tab", "days", "exercise"] as const),
  head: () => pageHead("Analytics", "Charts for workout frequency, lifting progression, macros and weight."),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) => void navigate({ to: ".", search: (prev) => mergeSearch(prev, patch), replace: true });
  const tab = search.tab === "nutrition" || search.tab === "progress" ? search.tab : "workouts";
  const days = search.days ?? "30";

  const workouts = useQuery({ queryKey: ["analytics", "workouts", days], queryFn: () => api<WorkoutStats>("/api/analytics/workouts", { query: { days } }), enabled: tab === "workouts" });
  const nutrition = useQuery({ queryKey: ["analytics", "nutrition", days], queryFn: () => api<NutritionStats>("/api/analytics/nutrition", { query: { days } }), enabled: tab === "nutrition" });
  const progress = useQuery({ queryKey: ["analytics", "progress", days], queryFn: () => api<ProgressStats>("/api/analytics/progress", { query: { days } }), enabled: tab === "progress" });

  return (
    <>
      <PageHeader title="Analytics" description="The patterns behind your logs.">
        <Pick ariaLabel="Period" className="w-44" value={days} onChange={(v) => set({ days: v })} options={RANGES} />
      </PageHeader>
      <Tabs value={tab} onValueChange={(v) => set({ tab: v })}>
        <TabsList>
          <TabsTrigger value="workouts">Workouts</TabsTrigger>
          <TabsTrigger value="nutrition">Nutrition</TabsTrigger>
          <TabsTrigger value="progress">Progress</TabsTrigger>
        </TabsList>

        <TabsContent value="workouts" className="mt-4">
          <QueryView query={workouts}>
            {(d) => {
              const lifts = d.liftingProgression ?? {};
              const names = Object.keys(lifts);
              const exercise = search.exercise && lifts[search.exercise] ? search.exercise : names[0];
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Stat accent label="Workouts" value={round(d.summary?.totalWorkouts ?? 0)} />
                    <Stat label="Completed" value={round(d.summary?.completedWorkouts ?? 0)} />
                    <Stat label="Minutes trained" value={round(d.summary?.totalDurationMinutes ?? 0)} />
                    <Stat label="Calories burned" value={round(d.summary?.totalCaloriesBurned ?? 0)} />
                  </div>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <Panel title="Workout frequency">
                      <TrendChart kind="bar" data={d.frequency ?? []} series={[{ key: "count", label: "Workouts" }]} />
                    </Panel>
                    <Panel title="By category">
                      <DonutChart data={(d.categoryBreakdown ?? []).map((c) => ({ name: label(c.category), value: c.count }))} />
                    </Panel>
                    <Panel
                      title="Lifting progression"
                      className="lg:col-span-2"
                      action={names.length ? <Pick ariaLabel="Exercise" className="w-48" value={exercise} onChange={(v) => set({ exercise: v })} options={names.map((n) => ({ value: n, label: n }))} /> : undefined}
                    >
                      <TrendChart data={exercise ? (lifts[exercise] ?? []) : []} series={[{ key: "weight", label: "Weight" }, { key: "volume", label: "Volume" }]} />
                    </Panel>
                  </div>
                </div>
              );
            }}
          </QueryView>
        </TabsContent>

        <TabsContent value="nutrition" className="mt-4">
          <QueryView query={nutrition}>
            {(d) => {
              const g = d.macroDistribution?.grams ?? {};
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Stat accent label="Avg. daily calories" value={round(d.summary?.avgDailyCalories ?? 0)} hint={`${d.summary?.daysLogged ?? 0} days logged`} />
                    <Stat label="Avg. protein" value={`${round(d.summary?.avgDailyProtein ?? 0)} g`} />
                    <Stat label="Avg. carbs" value={`${round(d.summary?.avgDailyCarbs ?? 0)} g`} />
                    <Stat label="Avg. fat" value={`${round(d.summary?.avgDailyFat ?? 0)} g`} />
                  </div>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <Panel title="Macro split (grams)">
                      <DonutChart data={[{ name: "Protein", value: g.protein ?? 0 }, { name: "Carbs", value: g.carbs ?? 0 }, { name: "Fat", value: g.fat ?? 0 }]} />
                    </Panel>
                    <Panel title="Calories by meal">
                      <TrendChart kind="bar" xKey="meal" data={Object.entries(d.caloriesByMealType ?? {}).map(([meal, calories]) => ({ meal: label(meal), calories }))} series={[{ key: "calories", label: "Calories" }]} />
                    </Panel>
                    <Panel title="Daily calories" className="lg:col-span-2">
                      <TrendChart kind="area" data={d.dailyTrends ?? []} series={[{ key: "calories", label: "Calories" }]} />
                    </Panel>
                    <Panel title="Daily macros" className="lg:col-span-2">
                      <TrendChart data={d.dailyTrends ?? []} series={[{ key: "protein", label: "Protein" }, { key: "carbs", label: "Carbs" }, { key: "fat", label: "Fat" }]} />
                    </Panel>
                  </div>
                </div>
              );
            }}
          </QueryView>
        </TabsContent>

        <TabsContent value="progress" className="mt-4">
          <QueryView query={progress}>
            {(d) => {
              const keys = Array.from(new Set((d.measurementsSeries ?? []).flatMap((r) => Object.keys(r)))).filter((k) => k !== "date" && k !== "unit");
              const change = d.summary?.weightChange;
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Stat accent label="Weight change" value={change === undefined || change === null ? "—" : `${change > 0 ? "+" : ""}${round(change, 1)}`} />
                    <Stat label="Start weight" value={round(d.summary?.startWeight, 1)} />
                    <Stat label="Current weight" value={round(d.summary?.currentWeight, 1)} />
                    <Stat label="Entries" value={round(d.summary?.entriesCount ?? 0)} />
                  </div>
                  <div className="grid gap-4 lg:grid-cols-2">
                    <Panel title="Weight">
                      <TrendChart kind="area" data={d.weightSeries ?? []} series={[{ key: "weight", label: "Weight" }]} />
                    </Panel>
                    <Panel title="Body measurements">
                      <TrendChart data={keys.length ? (d.measurementsSeries ?? []) : []} series={keys.map((k) => ({ key: k, label: k === "bodyFatPercent" ? "Body fat %" : label(k) }))} />
                    </Panel>
                  </div>
                </div>
              );
            }}
          </QueryView>
        </TabsContent>
      </Tabs>
    </>
  );
}
