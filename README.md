# ReachQueue — Web App

The web app for **ReachQueue**, a SmartLead/Instantly-style cold email engine: multi-step sequences sent safely across many mailboxes, with throttling, crash-safe sends, reply detection, AI reply classification and hot leads pushed to the CRM.

This repo is the Next.js front end. The API, the worker processes and the sending engine live in [`reachqueue-backend`](https://github.com/Md-Huzaifa-Islam/reachqueue-backend), which has the architecture, the "exactly-once-ish sending" write-up and the load-test numbers.

![Campaign sequence builder](docs/screenshots/campaign-sequence.png)

## What you can do

| Page              | What it shows                                                                                                                                                                                                                                                                                                                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Campaigns**     | Every campaign with contacts, sends, replies and positive replies                                                                                                                                                                                                                                                                                                          |
| **Campaign**      | A visual sequence timeline: email and wait steps, a rich-text editor (TipTap) with `{{variables\|fallbacks}}` and `{spin\|tax}`, A/B variants with weights and live per-variant stats, same-thread follow-ups. Tabs for enrolling a list, settings (mailboxes, schedule, stop on reply / company reply, open and click tracking), a preview for any contact, and analytics |
| **Launch checks** | A variable that some contacts can't fill blocks launch; the preview highlights exactly where                                                                                                                                                                                                                                                                               |
| **Unibox**        | Every reply in an email-client layout: label folders, the whole thread (what we sent and what they answered), the AI label, summary and suggested reply, re-labelling (stored for accuracy stats) and replying from the same mailbox                                                                                                                                       |
| **Contacts**      | Contacts and lists, a CSV import wizard (column mapping, custom variables, a report of rejected rows) and the global suppression list                                                                                                                                                                                                                                      |
| **Mailboxes**     | Daily usage against the cap, warmup ramps, sending windows, bounce rate and auto-pause reasons; SMTP/IMAP credentials (encrypted on the server) and a connection test                                                                                                                                                                                                      |
| **Analytics**     | Sent → delivered → opened → clicked → replied → positive, a daily chart, per-campaign rates, mailbox health and classification accuracy against human review                                                                                                                                                                                                               |
| **Ops**           | Live queue depths, sends per minute, worker heartbeats, failed jobs with retry, and a link to Bull Board                                                                                                                                                                                                                                                                   |
| **Mock inbox**    | The recipients' side of the demo mailboxes: read what was sent and reply as the prospect to watch detection and classification live                                                                                                                                                                                                                                        |
| **Settings**      | What each reply label triggers (CRM push, notification, hot lead, suppression, out-of-office pause), the notification webhook, providers and the team                                                                                                                                                                                                                      |

|                                                |                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| ![Unibox](docs/screenshots/unibox.png)         | ![Preview with a launch blocker](docs/screenshots/campaign-preview-blocked.png) |
| ![Analytics](docs/screenshots/analytics.png)   | ![Ops](docs/screenshots/ops.png)                                                |
| ![Mock inbox](docs/screenshots/mock-inbox.png) | ![Mailboxes](docs/screenshots/mailboxes.png)                                    |

Dark mode: every screenshot also exists as `*-dark.png` in `docs/screenshots/`.

## Run it

You need Docker. Start the backend first (it creates the `reachqueue-net` network and seeds the demo):

```bash
git clone https://github.com/Md-Huzaifa-Islam/reachqueue-backend.git
cd reachqueue-backend && docker compose up -d --build --wait && pnpm seed   # or: docker compose exec api node dist/seed/seed.js
cd ..

git clone https://github.com/Md-Huzaifa-Islam/reachqueue-frontend.git
cd reachqueue-frontend && docker compose up -d --build --wait
```

Open http://localhost:3050 and sign in:

| Account | Email                   | Password    |
| ------- | ----------------------- | ----------- |
| Admin   | `admin@reachqueue.dev`  | `Demo1234!` |
| Member  | `member@reachqueue.dev` | `Demo1234!` |

No API keys are needed: mailboxes, the LLM and the CRM are mocks by default. The "Agency Partner Program — UK" campaign keeps sending in real time while the workers run, and the reply simulator answers some of those emails, so the Unibox fills up as you watch.

**A 60-second demo:** open _Mock inbox_, pick an email, click "Sounds interesting, can we talk Tuesday?" and _Reply as recipient_. Open the _Unibox_: the reply is there within seconds, labelled _Meeting request_ with a suggested answer, and the contact's sequence shows _Replied_.

### Local development

```bash
pnpm install
cp .env.example .env      # API_INTERNAL_URL=http://localhost:4050
pnpm dev                  # http://localhost:3050
```

## Tests

```bash
pnpm lint && pnpm typecheck && pnpm test     # unit tests
pnpm test:e2e                                # Playwright against the running, seeded Docker stack
node scripts/screenshots.mjs                 # regenerate screenshots (THEME=dark for dark mode)
```

The end-to-end test follows spec §10: it adds a mock mailbox, imports a two-person CSV, creates a two-step campaign, enrolls the list, launches it, runs a scheduler tick from _/ops_, replies as the prospect in the mock inbox, and checks that the Unibox shows the reply as a _Meeting request_ and the sequence as _Replied_ while the other contact is still active. It creates its own data, so re-seed afterwards for a clean demo.

CI runs lint, typecheck, unit tests and the production build, builds the Docker image, and runs Playwright against the backend repo's stack (the e2e job needs the backend repo to be public, or a `BACKEND_REPO_TOKEN` secret with `E2E_WITH_TOKEN=true`).

## How it's built

- **Next.js 15** (App Router), React 19, Tailwind CSS 4, Radix UI primitives, TanStack Query, Recharts, TipTap.
- **Auth.js** credentials provider: it checks the password against the backend and keeps the backend's API token inside its encrypted cookie. A same-origin route (`/api/backend/*`) adds the token server-side, so the browser never holds it and no CORS is needed.
- Email bodies (preview, Unibox, mock inbox) render in a sandboxed `iframe` without script permissions, following the app's light/dark theme.
- The API URL is read at runtime, so the same Docker image works in any environment.

Design decisions are in [`DECISIONS.md`](DECISIONS.md), the build log in [`PROGRESS.md`](PROGRESS.md) and the checklist in [`docs/CHECKLIST.md`](docs/CHECKLIST.md).

## Configuration

| Variable           | Default                                             | Purpose                                                              |
| ------------------ | --------------------------------------------------- | -------------------------------------------------------------------- |
| `API_INTERNAL_URL` | `http://localhost:4050` (Docker: `http://api:4050`) | Where the Next.js server reaches the API                             |
| `PUBLIC_API_URL`   | `http://localhost:4050`                             | The API as the browser reaches it (Bull Board link)                  |
| `AUTH_SECRET`      | dev value                                           | Encrypts the session cookie: set 32+ random characters in production |
| `AUTH_URL`         | `http://localhost:3050`                             | Public URL of the app                                                |
| `WEB_PORT`         | `3050`                                              | Host port in Docker                                                  |
