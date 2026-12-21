import { createFileRoute, Link } from "@tanstack/react-router";

import { ServerAddress } from "@/components/auth-layout";
import { Field, PageHeader, Panel, Pick } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api";
import { pageHead } from "@/lib/format";
import type { NotificationPrefs, Preferences } from "@/lib/types";

const ALERTS: { key: keyof NotificationPrefs; label: string; text: string }[] = [
  { key: "workoutReminders", label: "Workout reminders", text: "When a planned session is due." },
  { key: "mealReminders", label: "Meal reminders", text: "When it's time to eat or log a meal." },
  { key: "goalAlerts", label: "Goal alerts", text: "When you reach a goal." },
  { key: "followerAlerts", label: "New followers", text: "When someone follows you." },
  { key: "supportAlerts", label: "Support replies", text: "When support answers a message." },
  { key: "emailNotifications", label: "Email", text: "Also send these by email." },
];
const DEFAULTS: Preferences = {
  notifications: { workoutReminders: true, mealReminders: true, goalAlerts: true, followerAlerts: true, supportAlerts: true, emailNotifications: false },
  units: { weight: "kg", distance: "km", measurement: "cm" },
  theme: "system",
};

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => pageHead("Settings", "Notification, unit and theme preferences."),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const prefs: Preferences = { ...DEFAULTS, ...user?.preferences, notifications: { ...DEFAULTS.notifications, ...user?.preferences?.notifications }, units: { ...DEFAULTS.units, ...user?.preferences?.units } };
  // Saved straight away, and shown at once so the switches and theme respond immediately.
  const save = useAction((body: Partial<Preferences>) => api<{ preferences: Preferences }>("/api/users/me/preferences", { method: "PATCH", body }), {
    success: "Preferences saved.",
    onDone: (r) => user && setUser({ ...user, preferences: r.preferences }),
  });
  const update = (body: Partial<Preferences>) => {
    if (user) setUser({ ...user, preferences: { ...prefs, ...body } });
    save.mutate(body);
  };

  return (
    <>
      <PageHeader title="Settings" description="Make FitTrack work the way you do." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Notifications">
          <ul className="divide-y">
            {ALERTS.map((a) => (
              <li key={a.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                <label htmlFor={`n-${a.key}`} className="min-w-0">
                  <span className="block font-medium">{a.label}</span>
                  <span className="block text-sm text-muted-foreground">{a.text}</span>
                </label>
                <Switch id={`n-${a.key}`} checked={prefs.notifications[a.key]} onCheckedChange={(c) => update({ notifications: { ...prefs.notifications, [a.key]: c } })} />
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-4">
          <Panel title="Units">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Weight" htmlFor="u-weight">
                <Pick id="u-weight" value={prefs.units.weight} onChange={(v) => update({ units: { ...prefs.units, weight: v === "lb" ? "lb" : "kg" } })} options={[{ value: "kg", label: "Kilograms" }, { value: "lb", label: "Pounds" }]} />
              </Field>
              <Field label="Distance" htmlFor="u-distance">
                <Pick id="u-distance" value={prefs.units.distance} onChange={(v) => update({ units: { ...prefs.units, distance: v === "mi" ? "mi" : "km" } })} options={[{ value: "km", label: "Kilometres" }, { value: "mi", label: "Miles" }]} />
              </Field>
              <Field label="Measurements" htmlFor="u-measure">
                <Pick id="u-measure" value={prefs.units.measurement} onChange={(v) => update({ units: { ...prefs.units, measurement: v === "in" ? "in" : "cm" } })} options={[{ value: "cm", label: "Centimetres" }, { value: "in", label: "Inches" }]} />
              </Field>
            </div>
          </Panel>
          <Panel title="Theme">
            <Field label="Appearance" htmlFor="theme">
              <Pick id="theme" className="sm:w-56" value={prefs.theme} onChange={(v) => update({ theme: v === "light" || v === "dark" ? v : "system" })} options={[{ value: "system", label: "Match my device" }, { value: "light", label: "Light" }, { value: "dark", label: "Dark" }]} />
            </Field>
          </Panel>
          <Panel title="Account">
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link to="/profile">Edit profile</Link>
              </Button>
              <Button variant="outline" onClick={logout}>
                Log out
              </Button>
            </div>
            <div className="mt-4">
              <ServerAddress />
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
