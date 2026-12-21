import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { EmptyState, PageHeader, Pager, QueryView } from "@/components/common";
import { UserRow } from "@/components/user-row";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { idOf, mergeSearch, pageHead, strSearch } from "@/lib/format";
import type { Paged, PublicUser } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/community")({
  validateSearch: strSearch(["q", "page"] as const),
  head: () => pageHead("Community", "Find and follow other FitTrack members."),
  component: CommunityPage,
});

function CommunityPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) => void navigate({ to: ".", search: (prev) => mergeSearch(prev, { page: undefined, ...patch }), replace: true });
  const query = useQuery({ queryKey: ["users", "list", search], queryFn: () => api<Paged<PublicUser>>("/api/users", { query: { limit: 20, ...search } }) });
  return (
    <>
      <PageHeader title="Community" description="Find people to follow." />
      <Input className="mb-4 sm:max-w-sm" aria-label="Search people" placeholder="Search by name or username" value={search.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
      <QueryView query={query}>
        {(res) =>
          res.data.length ? (
            <>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {res.data.map((u) => (
                  <li key={idOf(u)} className="rounded-2xl border bg-card p-3">
                    <UserRow user={u} />
                    {u.bio ? <p className="mt-2 line-clamp-2 px-1 text-sm text-muted-foreground">{u.bio}</p> : null}
                  </li>
                ))}
              </ul>
              <Pager pagination={res.pagination} onPage={(p) => set({ page: String(p) })} />
            </>
          ) : (
            <EmptyState title="No one found" text="Try another name." />
          )
        }
      </QueryView>
    </>
  );
}
