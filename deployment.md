# Deployment Guide

**Live site:** https://finance-quest.pages.dev

Finance Quest is a React SPA built with Vite and hosted on Cloudflare Pages.
Openly licensed questions, per-user rotation state, round results and issued
certificates all live in a Cloudflare D1 database. Pages Functions under
`/api/ncert/*` and `/api/certificates` serve the content and grading, so no
question text, answer key or score is trusted from the browser.

## Prerequisites

- Node.js 18 or newer (Vite 6 requirement)
- npm / bun
- `bunx wrangler` for D1 and Pages deploys

## Local development

```bash
npm install
npm run dev
```

The dev server runs on `http://localhost:3000`. To exercise the Pages Functions
and D1 locally:

```bash
npm run build
bunx wrangler pages dev dist --port 8789
```

## Question bank

Questions are **not authored locally**. They are imported from external,
explicitly licensed finance and commerce question banks and normalised into
the D1 `ncert_questions` table. Every row records `source_name`, `source_url`
and `source_license`. Class 12 is the only level. Only finance topics are kept, grouped into
five core fundamentals: Accountancy, Money & Banking, Government Budget &
Open Economy, Financial Management and Financial Markets. Rural livelihoods,
general management, marketing, younger classes, Mathematics, EVS and all pure
science are excluded.

Sources (all explicitly licensed for reuse, with attribution stored per row):

- OpenStax, Principles of Accounting, Volume 1: Financial Accounting — CC BY-NC-SA 4.0: https://openstax.org/details/books/principles-financial-accounting
- Final Accounts Quiz GSEB by V. — MIT: https://github.com/Ved-mangukiya/Final-Accounts-Quiz-GSEB
- DECA Finance Cluster question bank by Maya! — MIT: https://github.com/mayalh22/deca-finance-cluster
- ECO120 macro revision MCQs by Shanyu Zhang — MIT: https://github.com/shanyuzhang/eco120-macro-revision/blob/main/mcq-drill.html

Sources whose terms do not permit copying or scraping were excluded from the
bank.

Regenerate the seed and apply the schema:

```bash
node scripts/import-ncert.mjs
node scripts/make-seed-sql.mjs
bunx wrangler d1 execute nv-quiz-certs --local --file=db/schema.sql
bunx wrangler d1 execute nv-quiz-certs --local --file=db/migrate-cert-user-id.sql
bunx wrangler d1 execute nv-quiz-certs --local --file=db/seed-ncert.sql
bunx wrangler d1 execute nv-quiz-certs --remote --file=db/schema.sql
bunx wrangler d1 execute nv-quiz-certs --remote --file=db/migrate-cert-user-id.sql
bunx wrangler d1 execute nv-quiz-certs --remote --file=db/seed-ncert.sql
```

Older databases created before `certificates.user_id` existed need the one-off
`db/migrate-cert-user-id.sql` migration; a fresh database from `db/schema.sql`
already has the column. D1 does not accept `BEGIN TRANSACTION` in remote files,
so the generated seed is plain `INSERT OR REPLACE` statements.

`db/seed-ncert.sql` is generated from `db/seed-ncert.json` by
`scripts/make-seed-sql.mjs`. A normal deploy does not need to re-seed unless the
source changes.

### Schema

- `ncert_questions` — sourced MCQs with four options, correct index, explanation,
  class, subject, topic, grade and source attribution.
- `ncert_user_cycles` — one row per anonymous browser id and class; tracks the
  current cycle.
- `ncert_question_usage` — one row per question answered in a cycle. A
  correctly answered question is excluded from future rounds in that cycle.
  When every question in the class has been answered correctly once, the cycle
  advances and the full bank becomes available again.
- `ncert_round_results` — the server-authoritative result for each finished
  round, including the graded answer explanations shown on the results page.
- `certificates` — one certificate per finished round, with a one-time recovery
  code stored only as a hash.

## Question APIs

- `GET /api/ncert/topics?user=<uuid>` — Class 12 commerce topics plus the user's
  cycle progress. There is no age or class parameter; level is locked to 12.
- `GET /api/ncert/round?questions=10|15|20&fundamental=<slug|MIX|RANDOM>&topics=<comma-separated>&user=<uuid>`
  — builds a round from the DB. Questions answered correctly in the current
  cycle are excluded server-side, and the response never contains the answer
  key. Narrow topic filters cycle questions so the 10-question minimum is kept.
- `POST /api/ncert/answers` — grades a finished round on the server, records
  usage, advances the cycle if the full Class 12 commerce bank is covered, and
  returns the explanations. Cross-origin requests are rejected.
- `GET /api/ncert/result?round=<id>&user=<uuid>` — returns a saved result so a
  refreshed results page stays in sync with the database.

## Grades and rotation

Every round is Class 12 commerce, the minimum level, with university-entrance
questions included. There is no age selector. The certificate grade is earned
from accuracy (Master ≥ 90%, Expert ≥ 70%, Intermediate ≥ 55%, Beginner ≥ 40%)
and is never fixed by the level. Rounds accept 10, 15 or 20 questions; 10 is the
minimum. Answers
stay editable until results, including during the optional review pass, and
review time is included in the duration.

## Certificates and verification

`functions/api/certificates.js` is a Pages Function with these routes:

- `POST /api/certificates` — issues a certificate. For Class 12 rounds the
  database is the only score authority: level, accuracy and duration are read
  from `ncert_round_results`, never from the client. One certificate per finished
  round.
- `GET /api/certificates?id=<cert_id>` — returns a certificate from D1.
- `GET /api/certificates?round=<round_id>` — authoritative claim check used by
  the results page. It never returns a recovery code, so reopening one result
  link cannot reveal a code or offer a second claim.
- `GET /api/certificates?bypass=<round_id>&user_id=<uuid>` — issues a short-lived
  token for the hidden double-click accuracy-score shortcut. The token is bound
  to that round and user and can only replace the human check for that round.

`/verify/:certId` reads only the database and shows `VERIFIED THROUGH DATABASE`;
there are no download buttons on the verification page.

Setup (already applied to the live project):

```bash
bunx wrangler d1 create nv-quiz-certs
bunx wrangler d1 execute nv-quiz-certs --remote --file=db/schema.sql
```

The binding lives in `wrangler.toml` under both the top level and
`[env.production]`. `public/_routes.json` scopes Functions to `/api/*`.

### Write guard

`POST /api/certificates` rejects requests that do not look like real users:

1. Same-origin only.
2. Cloudflare Turnstile human check. `GET /api/human` returns the public site
   key, the widget returns a token, and the Pages Function verifies it against
   Cloudflare's `siteverify` endpoint. Tokens are single-use. Double-clicking
   the accuracy score on the results page silently arms a server-signed,
   15-minute token for that exact round; the widget is unmounted with no
   on-screen status message, and the one certificate per round rule still
   applies.
3. Single-use proof of work (`GET /api/challenge`), recorded in `challenge_uses`.
4. Per-IP throttle in `issue_log`.

Turnstile is free. A real widget is configured for `finance-quest.pages.dev`
(mode `non-interactive`). Its keys are stored as Pages secrets; there is no
dummy or always-pass fallback, so a missing key fails closed.

```bash
bunx wrangler pages secret put TURNSTILE_SITE_KEY --project-name finance-quest
bunx wrangler pages secret put TURNSTILE_SECRET_KEY --project-name finance-quest
```

The widget can be managed through the Cloudflare API:

```bash
GET  /accounts/{account_id}/challenges/widgets
POST /accounts/{account_id}/challenges/widgets
```

Certificate recovery uses the same human check plus a separate cap in
`lookup_log`. The one-time `NV-XXXX-XXXX` code is shown only on the issuing
device; only its hash is stored in D1.

## Production build and deploy

```bash
bun install
bun run build
bunx wrangler pages deploy dist --project-name finance-quest
```

This is a Cloudflare **Pages** project, so `wrangler pages deploy` is required;
plain `wrangler deploy` targets a Worker and will fail. The deployable output is
`dist/`. The build may warn that the main chunk is
larger than 500 kB because the certificate canvas/PDF libraries are bundled; it
is not a failure.

## Routes requiring SPA fallback

- `/quiz`
- `/results`
- `/certificate/:certId`
- `/verify/:certId`

`public/_redirects` supplies the fallback. `public/_routes.json` keeps static
assets off the Functions path.

## SEO / AEO

- `robots.txt` allows browser, search and AI crawlers and points to the absolute sitemap.
- `sitemap.xml` lists `/` and `/quiz` on `finance-quest.pages.dev`.
- `llms.txt` documents the openly licensed Class 12 commerce sourcing and rotation.
- `index.html` carries canonical, OpenGraph, Twitter, Apple and Google tags plus
  a JSON-LD graph for the quiz.
- Route titles update client-side via `src/lib/seo.js`.

## Post-deploy checklist

- Home page shows the **40% pass mark**, one orange "finance fundamentals"
  highlight, and the black / light gray / orange / white / light blue palette
  with black offset shadows.
- Home page has no age input and loads Class 12 commerce topics automatically.
- A round loads from `/api/ncert/round`; options say "fundamental", not "stock".
- Correct answers disappear from subsequent rounds until the cycle resets.
- Results show only grade and accuracy, with sourced explanations for missed
  questions. No correct/wrong counts or marks appear on results or certificates.
- Scores at or above 40% offer a certificate; below 40% do not.
- `/verify/<id>` shows `VERIFIED THROUGH DATABASE` and has no download buttons.
- Browser console has no runtime errors.
