# Decisions

One line per decision, with the reason. The spec is `requirements/PROJECT_REQUIREMENTS.md`.

- Separate repository from the backend (owner's layout): this repo is the Next.js 15 web app only. API response types are duplicated in `src/lib/types.ts`; nothing is shared.
- Auth: Auth.js credentials provider. `authorize()` calls the backend's `POST /api/v1/auth/login`; the 12-hour API token lives only inside the encrypted Auth.js cookie and is attached server-side by the same-origin proxy `/api/backend/*` → `${API_INTERNAL_URL}/api/v1/*`. The browser never holds the token and no CORS is needed (same pattern as MissedCall AI).
- No sign-up page: the spec has a single team workspace with seeded logins; admins add members in Settings.
- Data fetching with TanStack Query; live pages poll (Ops every 3 s, Unibox/mock inbox every 8–10 s, mailboxes every 10 s) instead of websockets, which is enough for minute-level scheduling.
- The email editor is TipTap (spec) with StarterKit (its v3 bundles Link) and Placeholder. Variables and spintax are plain text the backend renders; the toolbar inserts them.
- Every rendered email (preview, Unibox thread, mock inbox) is shown in a sandboxed `iframe` without `allow-scripts`: bodies are user-authored or come from outside and must never run in the app's origin. `allow-same-origin` is kept only to measure the content height.
- Preview asks the backend to render missing variables as highlighted `{{name}}` markers (instead of blanks), so the launch blocker is visible where it happens; subjects highlight the same markers.
- Variant edits are saved explicitly per variant (Save / Saved), not autosaved: predictable, and a half-typed spintax group never goes live in an active campaign.
- Structural sequence edits (add/remove/reorder steps) are only offered for draft and paused campaigns, matching the API.
- Bull Board is linked from /ops at the API's public URL (`PUBLIC_API_URL`, read at runtime from `/api/config`); it asks for admin credentials with HTTP Basic auth.
- Charts use Recharts with the validated categorical palette (`--series-1..3`, separate light/dark steps, checked with the dataviz validator). One y-axis per chart; the daily chart has a legend and a table view because one light-mode slot is below 3:1 contrast.
- Port 3050 (backend 4050) so the portfolio projects can run side by side; the compose file joins the backend's `reachqueue-net` network.
- Playwright runs against the seeded Docker stack. The end-to-end flow creates its own mock mailbox (no pacing) and imports its own two-contact list through the UI, so it never touches the seeded live campaign, and triggers the scheduler from /ops instead of waiting for the next minute.
