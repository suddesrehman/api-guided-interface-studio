import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";

import { Chip, EmptyState, Field, FormDialog, PageHeader, Pager, Pick, QueryView } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { api } from "@/lib/api";
import { fmtDate, idOf, label, mergeSearch, pageHead, strSearch } from "@/lib/format";
import { TICKET_PRIORITIES, TICKET_STATUSES, TICKET_TYPES } from "@/lib/options";
import type { Paged, Ticket } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/support/")({
  validateSearch: strSearch(["status", "type", "page"] as const),
  head: () => pageHead("Support", "Ask for help, report a problem or send feedback."),
  component: SupportPage,
});

const blank = { type: "support", subject: "", message: "", priority: "medium" };

function SupportPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Record<string, string | undefined>) => void navigate({ to: ".", search: (prev) => mergeSearch(prev, { page: undefined, ...patch }), replace: true });
  const [form, setForm] = useState<typeof blank | null>(null);
  const query = useQuery({ queryKey: ["support", "list", search], queryFn: () => api<Paged<Ticket>>("/api/support", { query: { limit: 20, ...search } }) });
  const create = useAction((f: typeof blank) => api("/api/support", { method: "POST", body: { ...f, subject: f.subject.trim(), message: f.message.trim() } }), {
    invalidate: ["support"],
    success: "Message sent.",
    onDone: () => setForm(null),
  });
  const patch = (p: Partial<typeof blank>) => setForm((f) => (f ? { ...f, ...p } : f));

  return (
    <>
      <PageHeader title="Support" description="Ask for help, report a bug or tell us what you think.">
        <Button onClick={() => setForm({ ...blank })}>
          <Plus /> New message
        </Button>
      </PageHeader>
      <div className="mb-4 grid gap-2 sm:max-w-md sm:grid-cols-2">
        <Pick ariaLabel="Status" all="Any status" value={search.status} onChange={(v) => set({ status: v })} options={TICKET_STATUSES} />
        <Pick ariaLabel="Type" all="All types" value={search.type} onChange={(v) => set({ type: v })} options={TICKET_TYPES} />
      </div>
      <QueryView query={query}>
        {(res) =>
          res.data.length ? (
            <>
              <ul className="space-y-2">
                {res.data.map((t) => (
                  <li key={idOf(t)}>
                    <Link to="/support/$id" params={{ id: idOf(t) }} className="block rounded-2xl border bg-card p-4 transition-colors hover:border-ring">
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                        <h2 className="truncate font-bold">{t.subject}</h2>
                        <Chip tone={t.status === "open" || t.status === "in_progress" ? "primary" : "outline"}>{label(t.status)}</Chip>
                      </div>
                      <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{t.message}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {label(t.type)} · {label(t.priority)} priority · {fmtDate(t.createdAt)} · {t.responses?.length ?? 0} replies
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
              <Pager pagination={res.pagination} onPage={(p) => set({ page: String(p) })} />
            </>
          ) : (
            <EmptyState title="No messages yet" text="Anything you send to support shows up here with its replies." />
          )
        }
      </QueryView>

      <FormDialog open={!!form} onOpenChange={(o) => !o && setForm(null)} title="New message" submitLabel="Send" onSubmit={() => form && create.mutate(form)} pending={create.isPending}>
        {form ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Type" htmlFor="s-type">
                <Pick id="s-type" value={form.type} onChange={(v) => patch({ type: v ?? "support" })} options={TICKET_TYPES} />
              </Field>
              <Field label="Priority" htmlFor="s-priority">
                <Pick id="s-priority" value={form.priority} onChange={(v) => patch({ priority: v ?? "medium" })} options={TICKET_PRIORITIES} />
              </Field>
            </div>
            <Field label="Subject" htmlFor="s-subject">
              <Input id="s-subject" required value={form.subject} onChange={(e) => patch({ subject: e.target.value })} />
            </Field>
            <Field label="Message" htmlFor="s-message">
              <Textarea id="s-message" required rows={5} value={form.message} onChange={(e) => patch({ message: e.target.value })} />
            </Field>
          </>
        ) : null}
      </FormDialog>
    </>
  );
}
