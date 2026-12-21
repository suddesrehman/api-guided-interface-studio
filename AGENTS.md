<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- **Backend is the user's own Express + MongoDB REST API, not Lovable Cloud.** Why: the API already exists and owns all data and auth. Do not add a database, server functions or Supabase for app data.
- **Every API call goes through `src/lib/api.ts`** (`api`, `download`, `assetUrl`). Why: one place for the base address, the `Authorization: Bearer` header, the error format and 401 handling.
- **Sign-in is a JWT kept in localStorage, exposed by `src/hooks/use-auth.tsx`.** Why: the API contract requires it. Pages behind sign-in live under `src/routes/_authenticated/`, whose layout sets `ssr: false`; they read data with `useQuery` in the browser, not in SSR loaders, because the server has no token.
- **List filters, sort, page and tabs live in the URL** via `strSearch`/`mergeSearch` in `src/lib/format.ts`.
- **Enum values the API accepts are listed once in `src/lib/options.ts`.**
