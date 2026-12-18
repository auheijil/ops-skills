#!/usr/bin/env node
// Pre-push security & secret scanner for site-launch-ops
// Usage: node scan-secrets.mjs [targetDir] [--forbidden "old.com,oldbrand"]

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const targetDir = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : '.');
const forbiddenIdx = args.indexOf('--forbidden');
const forbiddenTerms = forbiddenIdx !== -1 && args[forbiddenIdx + 1]
  ? args[forbiddenIdx + 1].split(',').map(s => s.trim()).filter(Boolean)
  : [];

const IGNORE_DIRS = new Set(['.git', 'node_modules', 'dist', '.wrangler', '.next', '.vercel', 'coverage']);
const BINARY_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.avif', '.heic', '.woff', '.woff2', '.ttf', '.eot', '.zip', '.pdf', '.mp4', '.mov']);

const SECRET_RULES = [
  { name: 'GitHub PAT (classic)', regex: /\bghp_[A-Za-z0-9]{36}\b/g },
  { name: 'GitHub Fine-Grained PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/g },
  { name: 'GitHub OAuth Token', regex: /\bgho_[A-Za-z0-9]{36}\b/g },
  { name: 'Cloudflare API Token', regex: /\bcfat_[A-Za-z0-9_-]{20,}\b/g },
  { name: 'AWS Access Key ID', regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'Stripe Live Secret Key', regex: /\b[sr]k_live_[A-Za-z0-9]{20,}\b/g },
  { name: 'OpenAI / Anthropic API Key', regex: /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{24,}\b/g },
  { name: 'Google API Key', regex: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { name: 'Resend API Key', regex: /\bre_[A-Za-z0-9_]{24,}\b/g },
  { name: 'PEM Private Key', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { name: 'Database URL with Credentials', regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s]+:[^@\s]+@[^\s'"]+/gi },
  { name: 'Generic Hardcoded Secret Assignment', regex: /(?:api[_-]?key|api[_-]?secret|access[_-]?token|private[_-]?key|client[_-]?secret)\s*[:=]\s*['"][A-Za-z0-9_\-\/+=]{16,}['"]/gi }
];

const findings = [];
let scannedFiles = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(targetDir, fullPath);

    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      walk(fullPath);
      continue;
    }

    if (/^\.env(\.|$)/i.test(entry.name) && entry.name !== '.env.example') {
      findings.push({ severity: 'HIGH', file: relPath, line: 0, rule: 'Sensitive .env file present in repo', sample: entry.name });
      continue;
    }

    const ext = path.extname(entry.name).toLowerCase();
    if (BINARY_EXTS.has(ext)) continue;

    let content;
    try {
      const stat = fs.statSync(fullPath);
      if (stat.size > 2 * 1024 * 1024) continue;
      content = fs.readFileSync(fullPath, 'utf8');
    } catch {
      continue;
    }

    scannedFiles++;
    const lines = content.split(/\r?\n/);

    lines.forEach((line, idx) => {
      for (const rule of SECRET_RULES) {
        rule.regex.lastIndex = 0;
        const m = rule.regex.exec(line);
        if (m) {
          const masked = m[0].length > 10 ? `${m[0].slice(0, 6)}***${m[0].slice(-4)}` : '***';
          findings.push({ severity: 'HIGH', file: relPath, line: idx + 1, rule: rule.name, sample: masked });
        }
      }
      for (const term of forbiddenTerms) {
        if (line.toLowerCase().includes(term.toLowerCase())) {
          findings.push({ severity: 'WARN', file: relPath, line: idx + 1, rule: `Forbidden residual term (${term})`, sample: line.trim().slice(0, 90) });
        }
      }
    });
  }
}

walk(targetDir);

console.log(`Scanned ${scannedFiles} text files in ${targetDir}`);
if (findings.length === 0) {
  console.log('PASS: Zero plaintext secrets or forbidden residual terms found.');
  process.exit(0);
}

console.log(`\nFound ${findings.length} issue(s):`);
for (const f of findings) {
  console.log(`  [${f.severity}] ${f.file}:${f.line} — ${f.rule} (${f.sample})`);
}

const hasHigh = findings.some(f => f.severity === 'HIGH');
process.exit(hasHigh ? 1 : 0);
