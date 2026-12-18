# ⚡ Ops Skills for AI Coding Agents

> A curated collection of production-grade **DevOps & Cloud Operations Skills** designed for modern AI Coding Agents (Claude Code, DeepSeek Harness, Cursor, Codex, OpenClaw, Antigravity).

---

## 📦 Included Skills Catalog

| Skill Name | Description | Key CLI / Workflows |
|---|---|---|
| [`github-ops`](skills/github-ops/SKILL.md) | GitHub repository management, issue triage, PR review, CI/CD debugging, release notes generation & security monitoring. | `gh issue`, `gh pr`, `gh run`, `gh release` |
| [`vercel-ops`](skills/vercel-ops/SKILL.md) | Vercel deployment management, environment variables sync (`env pull/add`), preview/prod deployments, runtime log streaming & domain routing. | `vercel deploy`, `vercel env`, `vercel logs`, `vercel link` |
| [`supabase-ops`](skills/supabase-ops/SKILL.md) | Supabase fullstack local development, database migrations (`db diff/push/reset`), TypeScript type generation, and Edge Functions deployment. | `supabase start`, `supabase db diff`, `supabase gen types`, `supabase functions` |
| [`google-ops`](skills/google-ops/SKILL.md) | Google Cloud & Firebase ecosystem management. One-click OAuth 2.0 credentials extraction (`AUTH_GOOGLE_ID/SECRET`), API enablement, Cloud Run & Storage. | `gcloud oauth-client-credentials`, `gcloud services`, `gcloud run`, `firebase` |
| [`creem-ops`](skills/creem-ops/SKILL.md) | Creem global payments & Merchant of Record (MoR) operations. Product pricing, recurring subscriptions, checkout sessions, customer portal & webhook access sync. | `creem products`, `creem checkouts`, `creem subscriptions`, `creem customers` |
| [`resend-ops`](skills/resend-ops/SKILL.md) | Modern transactional & marketing email platform operations. React Email template rendering, domain DNS verification (DKIM/SPF), contact audience & webhook event streaming. | `resend emails send`, `resend domains`, `resend contacts`, `resend webhooks` |
| [`cloudflare-ops`](skills/cloudflare-ops/SKILL.md) | Cloudflare fullstack edge compute, unified API CLI (`cf`), Workers/Pages deployment, D1/KV/R2 storage, Cloudflare Tunnel & Zero Trust Access. | `cf cli search`, `wrangler deploy`, `wrangler d1`, `cloudflared tunnel` |
| [`site-launch-ops`](skills/site-launch-ops/SKILL.md) | End-to-end pre-launch SOP for static & fullstack sites: secret scanning, GitHub Private repo setup, Cloudflare Pages/Workers/D1 config, on-page SEO & QA audit scripts. | `scan-secrets.mjs`, `audit-prelaunch-seo.mjs`, `wrangler pages deploy` |
| [`spaceship-ops`](skills/spaceship-ops/SKILL.md) | Spaceship.com domain lifecycle, Nameserver switching (e.g., to Cloudflare), batch DNS record management & async operations via official REST API. | `spaceship.dev/api/v1`, Nameservers, DNS Records |
| [`stripe-ops`](skills/stripe-ops/SKILL.md) | Stripe payments integration, local webhook forwarding & signature debugging, test event triggers, live API logs & fixtures orchestration. | `stripe listen`, `stripe trigger`, `stripe logs tail`, `stripe fixtures` |
| [`waffo-ops`](skills/waffo-ops/SKILL.md) | Waffo Pancake global payments & Merchant of Record (MoR) operations: CLI webhook forwarding, RSA-SHA256 signing, hosted checkout & subscriptions. | `pancake login`, `pancake listen`, `@waffo/pancake-ts` |

---

## 🚀 Installation & Usage

### 1. Claude Code
Install to your user global or local workspace:
```bash
# Global installation (all projects)
mkdir -p ~/.claude/skills/github-ops
curl -sSL https://raw.githubusercontent.com/auheijil/ops-skills/main/skills/github-ops/SKILL.md > ~/.claude/skills/github-ops/SKILL.md

# Or clone the repository into your skills directory
git clone https://github.com/auheijil/ops-skills.git ~/.claude/skills/ops-skills
```

### 2. DeepSeek Harness (DSH)
```bash
git clone https://github.com/auheijil/ops-skills.git temp-skills
cp -r temp-skills/skills/* ~/.dsh/skills/
rm -rf temp-skills
```

### 3. OpenClaw / Agent Skills Ecosystem
Copy the specific `SKILL.md` into your project's `.agents/skills/<skill-name>/SKILL.md` or root `.skills/` directory.

---

## 💡 Quick Overview of Each Skill

### 1. `github-ops`
Focuses on repository maintenance and automated developer workflows:
- **Issue Triage**: Automatic categorization by priority (`critical`, `high`, `medium`, `low`) and label tagging.
- **PR Review & Merge Readiness**: Checks CI status, merge conflicts, and stale PRs.
- **CI/CD Failure Diagnostics**: Automatically extracts failed log sections with `gh run view --log-failed`.
- **Release Automation**: Generates changelogs and drafts GitHub Releases.

### 2. `vercel-ops`
Manages full lifecycle of Vercel projects:
- **Environment Sync**: Pulls `.env.local` from cloud environments safely.
- **Prebuilt & Deployments**: Simulates build locally before zero-downtime production releases.
- **Instant Rollbacks**: Seconds-level rollback during production incidents.
- **Live Logs**: Streams runtime errors and serverless function timeouts (`504` / `500`).

### 3. `supabase-ops`
Declarative and migration-driven database management:
- **Local Dev Stack**: Launches local Postgres, Auth, Storage, Studio in containers.
- **Schema Migrations**: `supabase db diff` to capture schema mutations safely.
- **Type Generation**: Keeps frontend TypeScript types strictly in sync with database tables.
- **Edge Functions**: Local emulation and global edge deployments.

### 4. `google-ops`
Complete Google Cloud Platform (GCP) & Firebase suite:
- **OAuth 2.0 Credentials**: Quickly generates and extracts `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET` with valid Redirect URIs for NextAuth/Auth.js.
- **API Enablement**: Activates Google APIs (Gemini, Maps, Vision, Sheets) in one line.
- **Cloud Run & Firebase**: Serverless container and static/SSR web hosting.

### 5. `creem-ops`
Merchant of Record (MoR) & global cross-border payments:
- **Products & Pricing**: Creates recurring SaaS plans (monthly/yearly) or one-time purchases in cents.
- **Checkout Links**: Generates checkout URLs with custom metadata and `referenceId`.
- **Subscription Lifecycle**: Scheduled cancellation (`--mode scheduled`), pause, and resume.
- **Webhooks & Access**: HMAC-SHA256 signature verification and access grant/revoke sync.

### 6. `resend-ops`
Transactional email automation & deliverability:
- **React Email Rendering**: Directly renders local `.tsx` templates and dispatches emails.
- **DNS Verification**: Validates DKIM, SPF, and DMARC records for custom domains.
- **Audience & Contacts**: CSV import, segmentation, and broadcast campaigns.
- **Local Webhook Listen**: Tunnel-free webhook event streaming during local development.

### 7. `cloudflare-ops`
Fullstack Cloudflare edge operations & API automation:
- **Unified `cf` & `wrangler` CLI**: Natural-language API discovery (`cf cli search`), Workers & Pages local dev and production deployment.
- **Edge Storage**: D1 SQL migrations, KV namespaces, R2 buckets & Vectorize indexes.
- **Tunnels & Zero Trust**: Exposes local services via `cloudflared tunnel` and manages Cloudflare Access policies.

### 8. `site-launch-ops`
Production pre-launch SOP & automated audit toolkit:
- **Security Gate**: Automated plaintext secret/token scanner (`scripts/scan-secrets.mjs`) and `.gitignore` hygiene check before pushing to GitHub Private repos.
- **Cloudflare Production Setup**: Custom domains, Full (strict) SSL, 301 redirect rules (`www` / trailing slash), ES Module cache-busting, D1 migrations & Email Routing.
- **Pre-Launch SEO & QA Audit**: Automated static SEO auditor (`scripts/audit-prelaunch-seo.mjs`) verifying `robots.txt`, `sitemap.xml`, TDK, H-tag deduplication, canonicals, JSON-LD & 404 hygiene.

### 9. `spaceship-ops`
Automated domain & DNS management via Spaceship REST API:
- **Nameserver Switching**: Seamless migration of domains to Cloudflare DNS.
- **Batch DNS Operations**: Programmatic CRUD for A, AAAA, CNAME, MX, TXT, and CAA records with async operation polling.

### 10. `stripe-ops`
Stripe payments & webhook local development workflow:
- **Webhook Forwarding**: Local event forwarding and signing secret verification via `stripe listen`.
- **Event Simulation & Logs**: Trigger test payment/subscription lifecycle events (`stripe trigger`) and stream live API logs (`stripe logs tail`).

### 11. `waffo-ops`
Waffo Pancake global Merchant of Record (MoR) integration:
- **Local CLI & SDKs**: Sandbox/Production setup, webhook forwarding (`pancake listen`), and `@waffo/pancake-ts` server SDK.
- **RSA-SHA256 Security**: Request signing with merchant private key and webhook payload verification with platform public key.

---

## 🛡️ License

MIT License © 2026 [auheijil](https://github.com/auheijil).