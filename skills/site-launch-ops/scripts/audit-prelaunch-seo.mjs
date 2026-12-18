#!/usr/bin/env node
// Pre-launch static HTML & Technical SEO auditor for site-launch-ops
// Usage: node audit-prelaunch-seo.mjs ./dist --domain https://example.com

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const distDir = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : './dist');
const domainIdx = args.indexOf('--domain');
const baseUrl = (domainIdx !== -1 && args[domainIdx + 1] ? args[domainIdx + 1] : '').replace(/\/+$/, '');

let errors = 0;
let warnings = 0;

function err(msg) { console.error(`  [ERROR] ${msg}`); errors++; }
function warn(msg) { console.warn(`  [WARN]  ${msg}`); warnings++; }
function ok(msg) { console.log(`  [OK]    ${msg}`); }

console.log(`Auditing static build in: ${distDir}\n`);

// 1. robots.txt & sitemap.xml
const robotsPath = path.join(distDir, 'robots.txt');
const sitemapPath = path.join(distDir, 'sitemap.xml');

if (!fs.existsSync(robotsPath)) err('Missing robots.txt');
else {
  const robots = fs.readFileSync(robotsPath, 'utf8');
  if (!/Sitemap:\s*https?:\/\//i.test(robots)) warn('robots.txt does not declare a Sitemap URL');
  if (/Disallow:\s*\/\s*$/m.test(robots)) err('robots.txt blocks entire site (Disallow: /)');
  else ok('robots.txt present and allows crawling');
}

const sitemapUrls = [];
if (!fs.existsSync(sitemapPath)) err('Missing sitemap.xml');
else {
  const sm = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
  const lastmods = [...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map(m => m[1].trim());
  sitemapUrls.push(...locs);
  ok(`sitemap.xml contains ${locs.length} URL(s)`);
  if (/<changefreq>|<priority>/i.test(sm)) warn('sitemap.xml contains deprecated <changefreq>/<priority> tags');
  if (lastmods.length > 3 && new Set(lastmods).size === 1) {
    warn(`All ${lastmods.length} sitemap URLs share identical <lastmod> (${lastmods[0]}) — only update lastmod when a page truly changes`);
  }
  for (const loc of locs) {
    if (baseUrl && !loc.startsWith(baseUrl)) err(`Sitemap URL does not match domain ${baseUrl}: ${loc}`);
    if (loc !== `${baseUrl}/` && loc.endsWith('/')) warn(`Sitemap URL has trailing slash: ${loc}`);
  }
}

// 2. Discover HTML pages
const htmlFiles = [];
function collectHtml(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectHtml(full);
    else if (entry.isFile() && entry.name === 'index.html') htmlFiles.push(full);
  }
}
collectHtml(distDir);

const validRoutes = new Set(['/']);
for (const f of htmlFiles) {
  const relDir = path.relative(distDir, path.dirname(f)).replace(/\\/g, '/');
  validRoutes.add(relDir ? `/${relDir}` : '/');
}

const allH2ByPage = [];

for (const file of htmlFiles) {
  const relDir = path.relative(distDir, path.dirname(file)).replace(/\\/g, '/');
  const route = relDir ? `/${relDir}` : '/';
  const expectedUrl = baseUrl ? (route === '/' ? `${baseUrl}/` : `${baseUrl}${route}`) : route;
  const html = fs.readFileSync(file, 'utf8');

  console.log(`\nPage: ${route}`);

  const title = (html.match(/<title>([^<]+)<\/title>/i) || [])[1]?.trim() || '';
  const desc = (html.match(/<meta\s+name="description"\s+content="([^"]*)"/i) || [])[1]?.trim() || '';
  const canon = (html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i) || [])[1]?.trim() || '';
  const mainHtml = (html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || html;
  const mainText = mainHtml.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const h1s = [...mainHtml.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
  const h2s = [...mainHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());

  if (!title) err('Missing <title>');
  else if (title.length > 60) warn(`Title too long (${title.length} chars > 60): "${title}"`);
  else ok(`Title (${title.length}c): "${title}"`);

  if (!desc) err('Missing meta description');
  else if (desc.length < 100 || desc.length > 165) warn(`Description length (${desc.length} chars) outside ideal 120-155 range`);
  else ok(`Description (${desc.length}c)`);

  if (h1s.length !== 1) err(`Expected exactly 1 <h1>, found ${h1s.length}`);
  else {
    if (h1s[0].toLowerCase() === title.toLowerCase()) warn('H1 is identical to Title — vary phrasing slightly');
    ok(`H1: "${h1s[0].slice(0, 75)}"`);
  }

  if (!canon) err('Missing rel="canonical"');
  else if (baseUrl && canon !== expectedUrl) err(`Canonical mismatch: got "${canon}", expected "${expectedUrl}"`);
  else ok(`Canonical: ${canon}`);

  if (baseUrl && sitemapUrls.length && !sitemapUrls.includes(expectedUrl)) {
    err(`Page ${expectedUrl} is missing from sitemap.xml`);
  }

  // SoftwareApplication.url check
  const softUrlMatch = html.match(/"@type"\s*:\s*"SoftwareApplication"[\s\S]*?"url"\s*:\s*"([^"]+)"/);
  if (softUrlMatch && baseUrl && softUrlMatch[1] !== expectedUrl) {
    err(`SoftwareApplication.url is "${softUrlMatch[1]}" instead of "${expectedUrl}" (triggers Alternate Page in GSC)`);
  }

  // Visible text length
  if (mainText.length < 3000) warn(`Thin content: only ${mainText.length} visible chars in <main>`);
  else ok(`Visible content length: ${mainText.length} chars`);

  // Internal dead links check
  const hrefs = [...html.matchAll(/href="(\/[^"#?]*)"/g)].map(m => m[1]);
  const dead = [...new Set(hrefs)].filter(h => {
    if (h.startsWith('/public/') || h.startsWith('/src/') || h.startsWith('/favicon') || h.startsWith('/cdn-cgi/')) return false;
    const norm = h === '/' ? '/' : h.replace(/\/+$/, '');
    return !validRoutes.has(norm);
  });
  if (dead.length > 0) err(`Dead internal links found: ${dead.join(', ')}`);
  else ok('Zero dead internal links');

  allH2ByPage.push({ route, primaryH2: h2s[0] || '' });
}

// 3. Check 404.html hygiene
const f404 = path.join(distDir, '404.html');
if (fs.existsSync(f404)) {
  console.log('\nPage: /404.html');
  const html404 = fs.readFileSync(f404, 'utf8');
  if (!/name="robots"\s+content="noindex/i.test(html404)) err('404.html missing noindex robots meta');
  else ok('404.html has noindex');
  if (/rel="canonical"/i.test(html404)) err('404.html should NOT contain rel="canonical"');
  else ok('404.html has no canonical tag');
  if (/"@type"\s*:\s*"SoftwareApplication"/i.test(html404)) warn('404.html should not output SoftwareApplication JSON-LD');
}

// 4. Cross-page primary H2 duplicate check
const h2Map = new Map();
for (const { route, primaryH2 } of allH2ByPage) {
  if (!primaryH2) continue;
  if (!h2Map.has(primaryH2)) h2Map.set(primaryH2, []);
  h2Map.get(primaryH2).push(route);
}
for (const [h2, routes] of h2Map.entries()) {
  if (routes.length > 1) warn(`Duplicate primary H2 "${h2}" shared across: ${routes.join(', ')}`);
}

console.log(`\nAudit finished: ${errors} error(s), ${warnings} warning(s).`);
process.exit(errors > 0 ? 1 : 0);
