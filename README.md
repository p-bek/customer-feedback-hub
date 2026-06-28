# Customer Feedback Hub

A B2B/enterprise platform for collecting, analyzing, and acting on customer
feedback — **NPS, CSAT, and free-text comments** — with **AI-powered theme &
sentiment extraction** running on a local LLM (Ollama), with a deterministic
rule-based fallback so everything works with zero external dependencies.

Built with Next.js (App Router) + TypeScript, Tailwind CSS, SQLite + Drizzle ORM,
and Recharts. Runs entirely locally on a single SQLite file — no infra required.

---

## Features

- **Overview dashboard** — NPS, CSAT, response volume, sentiment split, and top
  themes, all sliceable by survey, plan, region, and channel.
- **Public response forms** — anonymous `/s/:surveyId` collection pages for NPS
  and CSAT surveys, separate from the authenticated analytics app.
- **Responses workspace** — filter by survey/sentiment/theme/segment, full-text
  search comments, paginate, and export to CSV.
- **AI theme & sentiment engine** — per-comment analysis via Ollama (Zod-validated
  structured output), batch processing, and a keyword/lexicon rule-based fallback.
  Each response tracks its `analysisSource` (`none | rules | llm`).
- **Theme management** — CRUD themes with colors + keywords, per-theme volume and
  sentiment breakdowns, and manual tagging on individual responses.
- **Survey builder** — create NPS/CSAT/custom surveys, add/remove questions,
  publish/close, and share a public link.
- **RBAC + multi-tenancy** — `admin` / `analyst` / `viewer` roles enforced across
  the UI and every server action; all data scoped by `orgId`.

---

## Tech stack

| Layer      | Choice                                             |
| ---------- | -------------------------------------------------- |
| Framework  | Next.js (App Router) + TypeScript                  |
| Styling    | Tailwind CSS                                        |
| Database   | SQLite (single file) via Drizzle ORM + better-sqlite3 |
| Charts     | Recharts                                            |
| AI         | Local Ollama (`/api/chat`, JSON mode) + Zod        |
| Auth       | Lightweight signed-cookie sessions + scrypt hashing |

> **Auth note:** the plan referenced Auth.js. To keep the project fully
> self-contained and dependency-light for local/portfolio use, auth is
> implemented as credentials login with scrypt password hashing and a
> signed (HMAC) session cookie. Roles and multi-tenancy are fully enforced.

---

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Create the database schema + seed demo data
#    (1 org, 3 users, 8 themes, 2 surveys, ~210 responses)
npm run db:seed

# 3. Start the dev server
npm run dev
```

Then open http://localhost:4000 and sign in.

### Demo accounts

| Email               | Role    | Can do                                        |
| ------------------- | ------- | --------------------------------------------- |
| `admin@acme.test`   | Admin   | Everything (surveys, users, analysis)         |
| `analyst@acme.test` | Analyst | Themes, manual tagging, run analysis, export  |
| `viewer@acme.test`  | Viewer  | Read-only dashboards & reports                |

Password for all: `password123`

---

## AI analysis (optional)

The AI engine works out of the box using rule-based analysis. To enable the LLM:

1. Install [Ollama](https://ollama.com) and pull a model:
   ```bash
   ollama pull llama3.2
   ```
2. (Optional) configure `OLLAMA_BASE_URL` / `OLLAMA_MODEL` — see `.env.example`.
3. On the **Responses** page, click **Analyze pending** (analyst/admin), or run
   AI analysis on a single response from its detail page.

When Ollama is unavailable, the app transparently falls back to the deterministic
keyword + sentiment lexicon, and records `analysisSource = "rules"`.

---

## Scripts

| Script              | Description                              |
| ------------------- | ---------------------------------------- |
| `npm run dev`       | Start the dev server                     |
| `npm run build`     | Production build                         |
| `npm run start`     | Start the production server              |
| `npm run db:generate` | Generate Drizzle migrations from schema |
| `npm run db:migrate`  | Apply migrations                        |
| `npm run db:seed`     | Reset + seed demo data                  |
| `npm run db:studio`   | Open Drizzle Studio                     |

---

## Project structure

```
src/
  app/
    (app)/            # authenticated app shell + pages (dashboard, responses, …)
    actions/          # server actions (auth, responses, surveys, themes, users)
    api/responses/    # filtered list + CSV export route handler
    login/            # sign-in
    s/[surveyId]/     # public, anonymous response form
  components/         # UI primitives, charts, filter bar, client widgets
  db/                 # Drizzle schema, client (+ lazy migrations), seed
  lib/                # auth, rbac, metrics, ai (Ollama + rules), queries, utils
drizzle/              # generated SQL migrations
```

---

## Data model

`organizations → users` · `surveys → questions` · `responses → answers` ·
`themes ↔ responses` (via `response_themes`). Every business table carries an
`orgId` and all queries are scoped to the signed-in user's organization.
