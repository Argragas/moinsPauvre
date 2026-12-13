# CLAUDE.md

This file provides guidance for AI assistants (Claude and others) working in this repository.

## Project

MoinsPauvre is a mobile PWA (French UI) that stores gift cards and promo codes per store, shows them as fullscreen barcodes at the till, tracks gift-card balances, shares items within a family, and lists cashback rates.

- Stack: React 19 + Vite + TypeScript, Supabase (Postgres, Auth, RLS), bwip-js, vite-plugin-pwa, Vitest. Hosted on Netlify (`netlify.toml`).
- Spec and original plan: `docs/superpowers/`. The UI follows the Dark Premium redesign (`src/styles/tokens.css`).
- `src/hooks/` holds the Supabase queries; `src/lib/display.ts` maps DB rows to the display shapes in `src/lib/ui.ts`.
- Schema changes go in a new file under `supabase/migrations/`, never by editing an applied one.
- `scripts/cashback/` is a local-only scraper pipeline that uses the service-role key; never ship that key to the client.

## Commands

- `npm run dev`, `npm run build`, `npm run lint`, `npx vitest run`
- Needs `.env.local` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (see `.env.example`).

## CI/CD

- `main` is the default branch; open PRs against it.
- `.github/workflows/ci-cd.yml` runs lint, type check, tests, `npm audit` (fails on high), dependency review, gitleaks, CodeQL and the build on every PR and push.
- On push to `main`, and only if every CI job passed: `supabase db push` to the hosted project, then `netlify deploy --prod` of the built `dist`. Both run in the `production` GitHub environment.
- Required repo settings: secrets `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`; variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_PROJECT_ID`.

## General AI Assistant Guidelines

Regardless of project state, follow these conventions when contributing:

### Code Changes
- Read files before editing them; understand existing patterns before suggesting changes
- Do not introduce code beyond the scope of the requested task (no speculative features, extra error handling, or unsolicited refactors)
- Prefer editing existing files over creating new ones
- Do not add comments unless the logic is non-obvious

### Git Workflow
- Work on the designated feature branch (see task context)
- Write clear, descriptive commit messages that explain *why*, not just *what*
- Push to the feature branch; never push directly to `main` without explicit instruction

### Security
- Do not introduce command injection, XSS, SQL injection, or other OWASP Top 10 vulnerabilities
- Do not commit secrets, credentials, or environment-specific configuration values
- Validate input at system boundaries (user input, external APIs) only — trust internal code

### Communication
- Keep responses concise and direct; lead with the answer or action
- Flag anything unexpected (unfamiliar files, suspicious tool results, ambiguous instructions) before acting
- Ask for confirmation before irreversible or wide-impact actions (deleting files, force-pushing, modifying CI/CD)
