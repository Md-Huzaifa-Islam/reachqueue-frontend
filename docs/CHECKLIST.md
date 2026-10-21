# ReachQueue Frontend — Checklist

Spec: `requirements/PROJECT_REQUIREMENTS.md` (§7 pages, §10 Playwright). Companion repo: `reachqueue-backend`.
Legend: `[ ]` pending · `[x]` done & verified · `[!]` blocked.

### Foundation

- [x] Next.js 15, Tailwind 4, shadcn-style UI, TanStack Query, light/dark themes
- [x] Auth.js credentials → backend JWT (never in the browser); same-origin proxy `/api/backend/*` → `/api/v1/*`
- [x] Docker image (standalone build), compose joining `reachqueue-net`, `.env.example`
- [x] CI: lint, typecheck, unit tests, build, Docker build, e2e against the backend stack

### Pages (spec §7)

- [x] `/login` with demo accounts
- [x] `/campaigns` list + new campaign
- [x] `/campaigns/[id]`: visual sequence timeline, TipTap editor, A/B variants, settings, enroll, preview, analytics; launch blocked by missing variables (highlighted)
- [x] `/contacts`: contacts, lists, CSV import wizard with mapping + error rows, suppression
- [x] `/mailboxes`: health, caps, warmup, windows, SMTP/IMAP credentials, test connection
- [x] `/unibox`: email-client layout, filters, thread, re-label (accuracy), suggested reply, manual reply
- [x] `/analytics`: funnel, daily chart, per-campaign, mailbox health, classification accuracy
- [x] `/ops`: live queues, send rate per minute, workers, failures with retry, Bull Board link
- [x] `/mock-inbox`: recipient's view, reply as recipient (incl. out-of-office)
- [x] `/settings`: label actions, notification webhook, providers, team

### Verification

- [x] Playwright: create campaign → enroll list → launch → reply in mock inbox → classified in Unibox, sequence stopped
- [x] Playwright: seeded pages render; launch blocked with the reason highlighted
- [x] Light and dark screenshots (`node scripts/screenshots.mjs`, `THEME=dark`)
- [x] README
