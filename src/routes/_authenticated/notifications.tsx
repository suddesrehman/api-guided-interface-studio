import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, CheckCheck } from "lucide-react";

import { DeleteButton, EmptyState, PageHeader, Pager, Pick, QueryView } from "@/components/common";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { api } from "@/lib/api";
import { fmtDate, idOf, label, mergeSearch, pageHead, strSearch } from "@/lib/format";
import { NOTIFICATION_TYPES } from "@/lib/options";
import type { AppNotification, Paged } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notifications")({
  validateSearch: strSearch(["isRead", "type", "page"] as const),
  head: () => pageHead("Notifications", "Workout, goal, follower and support updates."),
  component: NotificationsPage,
});

function NotificationsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) => void navigate({ to: ".", search: (prev) => mergeSearch(prev, { page: undefined, ...patch }), replace: true });
  const query = useQuery({
    queryKey: ["notifications", "list", search],
    queryFn: () => api<Paged<AppNotification> & { unreadCount?: number }>("/api/notifications", { query: { limit: 20, ...search } }),
  });
  const refresh = ["notifications", "dashboard"];
  const readAll = useAction(() => api("/api/notifications/read-all", { method: "PATCH" }), { invalidate: refresh, success: "All marked as read." });
  const read = useAction((id: string) => api(`/api/notifications/${id}/read`, { method: "PATCH" }), { invalidate: refresh });
  const remove = useAction((id: string) => api(`/api/notifications/${id}`, { method: "DELETE" }), { invalidate: refresh, success: "Notification deleted." });

  return (
    <>
      <PageHeader title="Notifications" description={query.data ? `${query.data.unreadCount ?? 0} unread` : "Your latest updates."}>
        <Button variant="outline" onClick={() => readAll.mutate(undefined)} disabled={readAll.isPending || !query.data?.unreadCount}>
          <CheckCheck /> Mark all as read
        </Button>
      </PageHeader>
      <div className="mb-4 grid gap-2 sm:max-w-md sm:grid-cols-2">
        <Pick ariaLabel="Read state" all="Read and unread" value={search.isRead} onChange={(v) => set({ isRead: v })} options={[{ value: "false", label: "Unread" }, { value: "true", label: "Read" }]} />
        <Pick ariaLabel="Type" all="All types" value={search.type} onChange={(v) => set({ type: v })} options={NOTIFICATION_TYPES} />
      </div>
      <QueryView query={query}>
        {(res) =>
          res.data.length ? (
            <>
              <ul className="space-y-2">
                {res.data.map((n) => (
                  <li key={idOf(n)} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-2xl border bg-card p-4", !n.isRead && "border-l-4 border-l-primary")}>
                    <div className="min-w-0">
                      <p className="font-medium">
                        {n.title ?? label(n.type)}
                        {!n.isRead ? <span className="sr-only"> (unread)</span> : null}
                      </p>
                      {n.message ? <p className="text-sm text-muted-foreground">{n.message}</p> : null}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {label(n.type)} · {fmtDate(n.createdAt, "d MMM yyyy, HH:mm")}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {!n.isRead ? (
                        <Button variant="ghost" size="icon-sm" aria-label="Mark as read" onClick={() => read.mutate(idOf(n))}>
                          <Check />
                        </Button>
                      ) : null}
                      <DeleteButton what="this notification" onConfirm={() => remove.mutate(idOf(n))} />
                    </div>
                  </li>
                ))}
              </ul>
              <Pager pagination={res.pagination} onPage={(p) => set({ page: String(p) })} />
            </>
          ) : (
            <EmptyState title="Nothing here" text="Complete a workout or reach a goal and you'll hear about it." />
          )
        }
      </QueryView>
    </>
  );
}
