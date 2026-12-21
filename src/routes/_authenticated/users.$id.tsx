import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { QueryView } from "@/components/common";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useAuth } from "@/hooks/use-auth";
import { api, assetUrl } from "@/lib/api";
import { fmtDate, idOf, initials, pageHead } from "@/lib/format";
import type { PublicUser } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/users/$id")({
  head: () => pageHead("Member profile", "A FitTrack member's public profile."),
  component: UserPage,
});

function UserPage() {
  const { id } = Route.useParams();
  const { user: me } = useAuth();
  const query = useQuery({ queryKey: ["users", "one", id], queryFn: () => api<{ user: PublicUser }>(`/api/users/${id}`) });
  const follow = useAction(() => api<{ message?: string }>(`/api/users/${id}/follow`, { method: "POST" }), { invalidate: ["users"] });
  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link to="/community">
          <ArrowLeft /> Community
        </Link>
      </Button>
      <QueryView query={query} rows={1}>
        {({ user }) => (
          <section className="rounded-2xl border bg-card p-6">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Avatar className="size-24 shrink-0">
                <AvatarImage src={assetUrl(user.profilePicture)} alt="" />
                <AvatarFallback className="text-2xl">{initials(user.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-3xl font-extrabold">{user.name}</h1>
                <p className="text-sm text-muted-foreground">
                  @{user.username} · Joined {fmtDate(user.createdAt)}
                </p>
              </div>
              {me && idOf(me) !== idOf(user) ? (
                <Button variant={user.isFollowing ? "outline" : "default"} onClick={() => follow.mutate(undefined)} disabled={follow.isPending}>
                  {user.isFollowing ? "Unfollow" : "Follow"}
                </Button>
              ) : null}
            </div>
            {user.bio ? <p className="mt-4 max-w-prose text-sm">{user.bio}</p> : null}
            <dl className="mt-6 grid max-w-xs grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-muted p-3">
                <dd className="font-display text-2xl font-extrabold tabular-nums">{user.followersCount ?? 0}</dd>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">Followers</dt>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <dd className="font-display text-2xl font-extrabold tabular-nums">{user.followingCount ?? 0}</dd>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">Following</dt>
              </div>
            </dl>
          </section>
        )}
      </QueryView>
    </>
  );
}
