import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Chip, Panel, Pick, QueryView } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { api } from "@/lib/api";
import { fmtDate, label, pageHead } from "@/lib/format";
import { TICKET_STATUSES } from "@/lib/options";
import type { Ticket } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/support/$id")({
  head: () => pageHead("Support message", "A support conversation and its replies."),
  component: TicketPage,
});

function TicketPage() {
  const { id } = Route.useParams();
  const [message, setMessage] = useState("");
  const query = useQuery({ queryKey: ["support", "one", id], queryFn: () => api<{ data: Ticket }>(`/api/support/${id}`) });
  const reply = useAction((m: string) => api(`/api/support/${id}/responses`, { method: "POST", body: { message: m } }), {
    invalidate: ["support"],
    success: "Reply sent.",
    onDone: () => setMessage(""),
  });
  const status = useAction((s: string) => api(`/api/support/${id}/status`, { method: "PATCH", body: { status: s } }), { invalidate: ["support"], success: "Status updated." });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (message.trim()) reply.mutate(message.trim());
  };

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-4">
        <Link to="/support">
          <ArrowLeft /> Support
        </Link>
      </Button>
      <QueryView query={query}>
        {({ data: t }) => (
          <div className="space-y-4">
            <Panel>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h1 className="text-2xl font-extrabold sm:text-3xl">{t.subject}</h1>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Chip tone="primary">{label(t.status)}</Chip>
                    <Chip>{label(t.type)}</Chip>
                    <Chip tone="outline">{label(t.priority)} priority</Chip>
                    <Chip tone="outline">{fmtDate(t.createdAt)}</Chip>
                  </div>
                </div>
                <Pick ariaLabel="Status" className="sm:w-44" value={t.status} onChange={(v) => v && status.mutate(v)} options={TICKET_STATUSES} />
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm">{t.message}</p>
            </Panel>

            <Panel title="Replies">
              {t.responses?.length ? (
                <ul className="space-y-3">
                  {t.responses.map((r, i) => {
                    const staff = !!(r.isStaff || r.isAdmin || r.fromSupport);
                    return (
                      <li key={i} className={cn("max-w-[85%] rounded-2xl p-3 text-sm", staff ? "bg-muted" : "ml-auto bg-accent text-accent-foreground")}>
                        <p className="whitespace-pre-wrap">{r.message}</p>
                        <p className="mt-1 text-xs opacity-70">
                          {staff ? "Support team" : "You"} · {fmtDate(r.createdAt, "d MMM yyyy, HH:mm")}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No replies yet.</p>
              )}
              <form onSubmit={submit} className="mt-4 space-y-2">
                <Textarea aria-label="Your reply" rows={3} placeholder="Write a follow-up…" value={message} onChange={(e) => setMessage(e.target.value)} />
                <Button type="submit" disabled={reply.isPending || !message.trim()}>
                  {reply.isPending ? <Loader2 className="animate-spin" /> : null} Send reply
                </Button>
              </form>
            </Panel>
          </div>
        )}
      </QueryView>
    </>
  );
}
