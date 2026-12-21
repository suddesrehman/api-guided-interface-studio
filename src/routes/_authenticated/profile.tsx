import { createFileRoute } from "@tanstack/react-router";
import { Camera, Loader2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field, PageHeader, Panel, Pick } from "@/components/common";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { useAuth } from "@/hooks/use-auth";
import { api, assetUrl } from "@/lib/api";
import { fmtDate, initials, num, pageHead, str } from "@/lib/format";
import { GENDERS } from "@/lib/options";
import type { User } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => pageHead("Profile", "Your FitTrack profile, picture and basic details."),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, setUser } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ name: user?.name ?? "", bio: user?.bio ?? "", age: str(user?.age), heightCm: str(user?.heightCm) });
  const [gender, setGender] = useState<string | undefined>(user?.gender);

  const save = useAction(
    () =>
      api<{ user: User }>("/api/users/me", {
        method: "PATCH",
        body: { name: f.name.trim(), bio: f.bio.trim(), ...(num(f.age) !== undefined ? { age: num(f.age) } : {}), ...(num(f.heightCm) !== undefined ? { heightCm: num(f.heightCm) } : {}), ...(gender ? { gender } : {}) },
      }),
    { success: "Profile updated.", onDone: (r) => setUser(r.user) },
  );
  const upload = useAction(
    (file: File) => {
      const form = new FormData();
      form.append("profilePicture", file);
      return api<{ user: User }>("/api/users/me/picture", { method: "POST", body: form });
    },
    { success: "Picture updated.", onDone: (r) => setUser(r.user) },
  );
  const pick = (file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return void toast.error("The picture must be 5 MB or smaller.");
    upload.mutate(file);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(undefined);
  };
  if (!user) return null;

  return (
    <>
      <PageHeader title="Profile" description={`Member since ${fmtDate(user.createdAt)}`} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Panel>
          <div className="flex flex-col items-center gap-3 text-center">
            <Avatar className="size-28">
              <AvatarImage src={assetUrl(user.profilePicture)} alt="" />
              <AvatarFallback className="text-3xl">{initials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="font-display text-xl font-extrabold">{user.name}</p>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
            <input ref={fileRef} type="file" className="sr-only" aria-label="Choose a profile picture" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => pick(e.target.files?.[0])} />
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={upload.isPending}>
              {upload.isPending ? <Loader2 className="animate-spin" /> : <Camera />} Change picture
            </Button>
            <dl className="mt-2 grid w-full grid-cols-2 gap-2">
              <div className="rounded-xl bg-muted p-3">
                <dd className="font-display text-2xl font-extrabold tabular-nums">{user.followersCount ?? 0}</dd>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">Followers</dt>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <dd className="font-display text-2xl font-extrabold tabular-nums">{user.followingCount ?? 0}</dd>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">Following</dt>
              </div>
            </dl>
          </div>
        </Panel>

        <Panel title="Your details">
          <form onSubmit={submit} className="space-y-4">
            <Field label="Full name" htmlFor="pf-name">
              <Input id="pf-name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            </Field>
            <Field label="Bio" htmlFor="pf-bio" hint={`${f.bio.length}/300`}>
              <Textarea id="pf-bio" maxLength={300} rows={3} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Age" htmlFor="pf-age">
                <Input id="pf-age" type="number" min={10} max={120} value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} />
              </Field>
              <Field label="Height (cm)" htmlFor="pf-height">
                <Input id="pf-height" type="number" min={50} max={300} value={f.heightCm} onChange={(e) => setF({ ...f, heightCm: e.target.value })} />
              </Field>
              <Field label="Gender" htmlFor="pf-gender">
                <Pick id="pf-gender" value={gender} onChange={setGender} options={GENDERS} />
              </Field>
            </div>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? <Loader2 className="animate-spin" /> : null} Save changes
            </Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
