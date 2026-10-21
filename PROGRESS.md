# Progress

## Phase 9 — Web app (2026-10-21)

- Done: Next.js 15 app with Auth.js (credentials → backend JWT in the encrypted cookie) and a same-origin proxy to `/api/v1`. Pages: `/login`, `/campaigns` (list + new), `/campaigns/[id]` (sequence timeline with TipTap editor, A/B variants with weights and per-variant stats, wait steps, same-thread follow-ups; enroll + enrollment table; settings; preview with highlighted missing variables; analytics), `/contacts` (contacts, lists, CSV import wizard with column mapping and error report, suppression), `/mailboxes` (health, caps, warmup, windows, SMTP/IMAP form, test connection), `/unibox` (label folders, thread, AI summary, re-label, suggested reply, manual reply), `/analytics` (funnel, daily chart, campaigns, mailbox health, classification accuracy), `/ops` (live queues, send rate, workers, failures with retry, Bull Board link), `/mock-inbox` (recipient view + reply as recipient), `/settings` (label actions, webhook, providers, team). Docker image + compose on `reachqueue-net`.
- Found & fixed in the browser: a falsy `0` rendered in the Ops queue table; label badges wrapped; Unibox folders showed unread counts as if they were totals; email bodies were unreadable in dark mode (the iframe followed the OS, not the app theme); a campaign's 30-day chart made a 2-day-old campaign look empty (window now follows the campaign's age); curly apostrophes defeated the keyword classifier (fixed in the backend).
- Verified: typecheck, lint, 4 unit tests, production build in Docker, Playwright 3/3 against the seeded Docker stack (full flow: mailbox → CSV import → campaign with 2 steps → enroll → launch → scheduler tick → mock reply → classified Meeting request in the Unibox → sequence stopped), no console errors on any page, light and dark screenshots.

## Final verification (2026-10-21)

- Clean-room run from fresh clones of both repos: Playwright 3/3 against the freshly seeded stack. CI green (e2e job skipped while the repos are private).
