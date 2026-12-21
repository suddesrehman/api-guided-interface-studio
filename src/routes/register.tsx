import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { AuthLayout, ServerAddress } from "@/components/auth-layout";
import { Field, Pick } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { ApiError, errMsg, type FieldError } from "@/lib/api";
import { pageHead } from "@/lib/format";
import { GENDERS } from "@/lib/options";

export const Route = createFileRoute("/register")({
  head: () => pageHead("Create account", "Create a FitTrack account to start logging workouts, meals and progress."),
  component: RegisterPage,
});

function RegisterPage() {
  const { register, status } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: "", username: "", email: "", password: "", bio: "", age: "", heightCm: "" });
  const [gender, setGender] = useState<string | undefined>();
  const [picture, setPicture] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<FieldError[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const fieldError = (k: string) => fields.find((d) => d.field === k)?.message;

  useEffect(() => {
    if (status === "authed") void navigate({ to: "/dashboard" });
  }, [status, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (picture && picture.size > 5 * 1024 * 1024) {
      setError("The profile picture must be 5 MB or smaller.");
      return;
    }
    const form = new FormData();
    for (const [k, v] of Object.entries(f)) if (v.trim()) form.append(k, k === "password" ? v : v.trim());
    if (gender) form.append("gender", gender);
    if (picture) form.append("profilePicture", picture);
    setBusy(true);
    setError("");
    setFields([]);
    try {
      await register(form);
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        setFields(err.details);
        setError(err.message);
      } else setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const Err = ({ k }: { k: string }) => (fieldError(k) ? <p className="text-xs text-destructive">{fieldError(k)}</p> : null);

  return (
    <AuthLayout
      wide
      title="Create your account"
      subtitle={
        <>
          Already have one?{" "}
          <Link to="/login" className="font-semibold text-foreground underline underline-offset-4">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="name">
            <Input id="name" required autoComplete="name" value={f.name} onChange={set("name")} />
            <Err k="name" />
          </Field>
          <Field label="Username" htmlFor="username" hint="3–30 letters, numbers, dots, dashes or underscores.">
            <Input id="username" required minLength={3} maxLength={30} pattern="[a-zA-Z0-9_.\-]+" autoComplete="username" value={f.username} onChange={set("username")} />
            <Err k="username" />
          </Field>
          <Field label="Email" htmlFor="email">
            <Input id="email" type="email" required autoComplete="email" value={f.email} onChange={set("email")} />
            <Err k="email" />
          </Field>
          <Field label="Password" htmlFor="password" hint="At least 6 characters.">
            <Input id="password" type="password" required minLength={6} autoComplete="new-password" value={f.password} onChange={set("password")} />
            <Err k="password" />
          </Field>
        </div>
        <fieldset className="space-y-4 rounded-xl border p-4">
          <legend className="px-1 text-sm font-medium text-muted-foreground">Optional</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Age" htmlFor="age">
              <Input id="age" type="number" min={10} max={120} value={f.age} onChange={set("age")} />
              <Err k="age" />
            </Field>
            <Field label="Height (cm)" htmlFor="heightCm">
              <Input id="heightCm" type="number" min={50} max={300} value={f.heightCm} onChange={set("heightCm")} />
              <Err k="heightCm" />
            </Field>
            <Field label="Gender" htmlFor="gender">
              <Pick id="gender" value={gender} onChange={setGender} options={GENDERS} />
            </Field>
          </div>
          <Field label="Bio" htmlFor="bio">
            <Textarea id="bio" maxLength={300} rows={2} value={f.bio} onChange={set("bio")} />
          </Field>
          <Field label="Profile picture" htmlFor="profilePicture" hint="JPEG, PNG, WebP or GIF, up to 5 MB.">
            <Input id="profilePicture" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setPicture(e.target.files?.[0] ?? null)} />
          </Field>
        </fieldset>
        {error ? (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          Create account
        </Button>
      </form>
      <ServerAddress />
    </AuthLayout>
  );
}
