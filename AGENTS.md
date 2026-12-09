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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Spendly architecture
- Keep the app's required Supabase schema contract in `src/features/spendly/backend.ts` and reuse the generated client's session; generated introspection types may be empty during external-backend setup and must not be overwritten or mistaken for installed tables.
- Keep the financial schema, validation, and calculations in `src/features/spendly/model.ts` so every screen and backup uses identical rules.
- Mount one shared local-data provider in the root; read browser storage only after hydration and isolate demo state from saved personal data to prevent sample contamination.
- Use leaf routes for each financial section and a shared app shell for consistent navigation and month selection.
- Define all visual roles in the global design system, including chart colors and the brand mark, to keep themes consistent.
- Signed-in finances live in the `finances` table as one validated JSON document per user (same `backupSchema`); guest data stays in localStorage and account data is never written there, so shared devices don't leak data after sign-out.
