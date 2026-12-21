import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Dumbbell, Target, TrendingUp, Utensils, AlarmClock } from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FitTrack — log workouts, meals and progress" },
      { name: "description", content: "FitTrack keeps your workouts, nutrition, body measurements and goals in one place, with charts that show how far you've come." },
      { property: "og:title", content: "FitTrack — log workouts, meals and progress" },
      { property: "og:description", content: "Workouts, nutrition, body measurements and goals in one place, with charts that show how far you've come." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: Dumbbell, title: "Workouts", text: "Build routines with sets, reps and weights. Tag them, plan them, tick them off." },
  { icon: Utensils, title: "Nutrition", text: "Log every meal with calories and macros, and see the day add up." },
  { icon: TrendingUp, title: "Progress", text: "Record weight, measurements and personal bests, charted over time." },
  { icon: Target, title: "Goals", text: "Set a target and a deadline. FitTrack tells you when you hit it." },
  { icon: BarChart3, title: "Analytics", text: "Workout frequency, lifting progression, macro split and daily trends." },
  { icon: AlarmClock, title: "Reminders", text: "Nudges for training, meals and water on the days you choose." },
];
const BARS = [38, 62, 45, 80, 56, 92, 70];

function Index() {
  const { status } = useAuth();
  const signedIn = status === "authed";
  return (
    <div className="min-h-dvh bg-sidebar text-sidebar-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2" aria-label="Account">
          {signedIn ? (
            <Button asChild>
              <Link to="/dashboard">Open dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild>
                <Link to="/register">Sign up</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pb-24 lg:pt-16">
          <div>
            <h1 className="font-display text-5xl font-black leading-[0.95] sm:text-7xl">
              Every rep,
              <br />
              every meal,
              <br />
              <span className="text-primary">on the record.</span>
            </h1>
            <p className="mt-6 max-w-md text-base text-sidebar-foreground/70 sm:text-lg">
              FitTrack keeps your training, food and body measurements together, and turns them into charts you can act on.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to={signedIn ? "/dashboard" : "/register"}>
                  {signedIn ? "Open dashboard" : "Start tracking"} <ArrowRight />
                </Link>
              </Button>
              {signedIn ? null : (
                <Button asChild size="lg" variant="outline" className="border-sidebar-border bg-transparent text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                  <Link to="/login">I have an account</Link>
                </Button>
              )}
            </div>
          </div>

          <div aria-hidden="true" className="rounded-3xl border border-sidebar-border bg-sidebar-accent/60 p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-sidebar-foreground/50">A week at a glance</p>
            <div className="mt-6 flex h-44 items-end gap-2 sm:gap-3">
              {BARS.map((h, i) => (
                <div key={i} className="flex-1 rounded-t-lg bg-primary" style={{ height: `${h}%`, opacity: 0.45 + (h / 100) * 0.55 }} />
              ))}
            </div>
            <div className="mt-2 grid grid-cols-7 text-center text-[11px] text-sidebar-foreground/50">
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 text-sm">
              {["Workouts", "Calories", "Weight"].map((l) => (
                <div key={l} className="rounded-xl bg-sidebar p-3">
                  <p className="text-[11px] uppercase tracking-wider text-sidebar-foreground/50">{l}</p>
                  <div className="mt-2 h-2 w-2/3 rounded-full bg-primary/70" />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-background text-foreground">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="max-w-lg text-3xl font-extrabold sm:text-4xl">Everything you log, working together.</h2>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <li key={f.title} className="rounded-2xl border bg-card p-5">
                  <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
                    <f.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-sidebar-foreground/50 sm:px-6">FitTrack</footer>
    </div>
  );
}
