import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_BASE_URL, getBaseUrl, setBaseUrl } from "@/lib/api";

/** Lets the visitor point the app at their own API address without rebuilding it. */
export function ServerAddress() {
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => setValue(getBaseUrl()), []);
  return (
    <details className="rounded-xl border bg-card p-3 text-sm">
      <summary className="cursor-pointer font-medium">Server address</summary>
      <div className="mt-3 space-y-2">
        <Label htmlFor="server-address">Where your FitTrack API is running</Label>
        <div className="flex gap-2">
          <Input
            id="server-address"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setSaved(false);
            }}
            placeholder={DEFAULT_BASE_URL}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setBaseUrl(value);
              setValue(getBaseUrl());
              setSaved(true);
            }}
          >
            Save
          </Button>
        </div>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {saved ? "Saved." : `Leave empty to use ${DEFAULT_BASE_URL}.`}
        </p>
      </div>
    </details>
  );
}

export function AuthLayout({ title, subtitle, children, wide }: { title: string; subtitle: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between">
        <Link to="/">
          <Logo />
        </Link>
        <p className="font-display text-6xl font-black leading-[0.95] tracking-tight">
          Log it.
          <br />
          See it.
          <br />
          <span className="text-primary">Beat it.</span>
        </p>
        <p className="max-w-xs text-sm text-sidebar-foreground/60">Workouts, meals, body measurements and goals, all in one place.</p>
      </aside>
      <main className="flex items-center justify-center px-4 py-10">
        <div className={wide ? "w-full max-w-xl" : "w-full max-w-sm"}>
          <Link to="/" className="mb-8 inline-block lg:hidden">
            <Logo />
          </Link>
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-6 space-y-4">{children}</div>
        </div>
      </main>
    </div>
  );
}
