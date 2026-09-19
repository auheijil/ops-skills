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

---

## 🛡️ License

MIT License © 2026 [auheijil](https://github.com/auheijil).