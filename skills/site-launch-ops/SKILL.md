---
name: site-launch-ops
description: >-
  通用新网站上线前全流程 SOP 技能（覆盖静态站点 Cloudflare Pages 与全栈 Next.js / OpenNext Cloudflare Workers + D1）。
  适用于已有一套功能可用的网站代码，准备正式上线到公网前的完整准备工作：
  包括品牌脱敏与商业化合规（独立 /pricing、ToS/Privacy 价格一致性、域名邮箱）、
  代码安全与支付防伪加固（明文 Token/Key 扫描、防前端绕过付费、Webhook 验签）、
  GitHub Private 仓库创建与安全推送、Spaceship 域名 DNS 接入与 Cloudflare 完整部署配置
  （Workers/Pages、D1 远程迁移、Secrets、SSL Full strict、301 重定向、缓存破除、Email Routing）、
  上线前二次安全复查与页内 SEO 体检（robots.txt、sitemap.xml、TDK、H 标签去重、关键词与内容厚度、
  首页正文 Guides 强内链、Canonical、JSON-LD、防软 404）、
  以及支付网关上线验证、GSC/GA4/pvuv 监控接入与端到端 QA 验收。
  当用户需要“把新网站上线”、“上线前检查”、“建 GitHub 私有库并部署 Cloudflare”、“做上线前安全与 SEO 体检”时激活使用。
---

# 通用新网站上线前全流程 SOP（`site-launch-ops`）

本技能沉淀自真实独立站（静态工具站与 Next.js + D1 + 在线支付全栈站）从本地可用代码到公网生产环境上线的完整实战与踩坑经验。

> **核心原则**：所有安全加固、合规校验、边缘重定向与 SEO 内链修复，必须在正式对外曝光、提交 GSC 和提交支付审核**之前**完成，避免新站因密钥泄露、前端可绕过付费、条款价格不一致、旧快照或软 404 埋下长期隐患。

---

## 前置安全门禁：`ops.env` 凭据隔离规范（必读）

执行 GitHub 建库、Cloudflare 部署、Spaceship DNS 修改或支付后台校验前，**严禁要求用户在聊天框直接粘贴明文 Token/Key**。

1. **缺省检测与引导**
   - 先在终端静默检查所需环境变量是否已存在（仅检查布尔状态 `[bool]$env:KEY`，**绝对禁止打印值**）。
   - 若缺少某个 Token/Key，立即暂停当前外部操作，指导用户参考完整模板 [`ops.env.example`](./ops.env.example) 在固定用户目录下创建或补全 **`$HOME/.ops/ops.env`**（位于项目代码仓之外，永不入库）。常用核心键名如下（完整列表见 `ops.env.example`，**支付网关严格区分测试 Key 与生产 Key**）：

   ```env
   # 固定路径：$HOME/.ops/ops.env（格式：KEY=VALUE，多行 PEM 用 \n 转义）

   # GitHub / Spaceship / Cloudflare
   GH_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   SPACESHIP_API_KEY=sp_key_xxxxxxxxxxxxxxxxxxxxxxxx
   SPACESHIP_API_SECRET=sp_secret_xxxxxxxxxxxxxxxxxxxxxxxx
   CLOUDFLARE_API_TOKEN=cfat_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   CLOUDFLARE_ACCOUNT_ID=0123456789abcdef0123456789abcdef
   CLOUDFLARE_D1_DATABASE_ID=00000000-0000-0000-0000-000000000000

   # 运行时安全密钥 & 邮件（按需）
   ENTITLEMENT_SECRET=replace_with_32_plus_char_random_secret_string
   RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

   # 支付（严格区分测试 vs 生产，严禁把测试 Key 推到线上）
   WAFFO_STORE_ID=STO_xxxxxxxxxxxxxxxxxxxxxx
   WAFFO_TEST_MERCHANT_ID=MER_test_xxxxxxxxxxxx
   WAFFO_MERCHANT_ID=MER_live_xxxxxxxxxxxx
   WAFFO_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----
   WAFFO_PUBLIC_KEY=-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----
   CREEM_TEST_API_KEY=creem_test_xxxxxxxxxxxxxxxxxxxxxxxx
   CREEM_API_KEY=creem_xxxxxxxxxxxxxxxxxxxxxxxx
   CREEM_WEBHOOK_SECRET=whsec_live_xxxxxxxxxxxxxxxx
   ```

2. **绝对禁止明文读取或回显（红线）**
   - 用户填写好 `$HOME/.ops/ops.env` 后，Agent **绝对不能**使用 `read_file`、`Get-Content` 直接打印、或 `echo` 任何一行密钥内容到上下文/终端日志中。
   - **唯一允许的用法**：在执行命令的同一条 Shell 会话中，静默将 `$HOME/.ops/ops.env` 加载为当前进程环境变量，随后直接引用 `$env:KEY_NAME`：

   ```powershell
   # 静默加载 ops.env 到当前 Shell 环境变量（不打印任何值）
   Get-Content "$HOME/.ops/ops.env" | ForEach-Object {
     $line = $_.Trim()
     if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
       $k, $v = $line -split "=", 2
       [Environment]::SetEnvironmentVariable($k.Trim(), $v.Trim(), "Process")
     }
   }
   # 仅可校验是否加载成功（只输出 True/False）
   Write-Output "CF_READY=$([bool]$env:CLOUDFLARE_API_TOKEN -and [bool]$env:CLOUDFLARE_ACCOUNT_ID)"
   ```

---

## 快速执行总览

| 阶段 | 核心目标 | 配套脚本 / 工具 |
| :--- | :--- | :--- |
| **Phase 0** | 品牌脱敏、商业化合规（`/pricing` + 条款一致）与品牌资产准备 | 全局搜索 + 人工核对 |
| **Phase 1** | 明文 Token/Key 扫描、支付/鉴权安全加固、`.gitignore` 与 `git diff` 校验 | [`scripts/scan-secrets.mjs`](./scripts/scan-secrets.mjs) |
| **Phase 2** | 创建 GitHub Private 仓库、核对远端防推错库并安全推送 | `gh` / `git` |
| **Phase 3** | 域名 DNS 接入、Cloudflare 部署（Pages / Workers+D1）与全套边缘配置 | `wrangler` / `opennextjs-cloudflare` / Cloudflare API |
| **Phase 4** | 上线前二次安全复查 + 页内与技术 SEO 深度体检（含正文内链架构） | [`scripts/audit-prelaunch-seo.mjs`](./scripts/audit-prelaunch-seo.mjs) |
| **Phase 5** | 支付生产验证、统计监控（GSC/GA4/pvuv）、端到端 QA 清单与首日提交 | Browser + `wrangler d1` + GSC |

---

## Phase 0：品牌清理、商业化合规与基础资产准备

在建库与部署前，先确保站点身份干净、商业合规且结构聚焦：

1. **彻底清理旧站 / 竞品残留**
   - 全局搜索替换所有旧域名、参考站品牌名、旧联系邮箱、第三方广告脚本及旧站 GA4/GSC ID。
   - 检查 `package.json`、`manifest.json`、代码注释、OG 图片与 JSON-LD 中的品牌名称与 URL。
2. **品牌 Logo 与多尺寸 Favicon 一次配齐**
   - 替换所有位置的占位图标（顶栏、页脚、弹窗、邮件模板、OG 分享图），统一使用正式品牌 Logo。
   - 根目录准备 `/favicon.ico`（含 48×48 多尺寸，避免图标过小导致 Google 搜索长期显示默认地球图标），并在 `<head>` / `app/icon.svg` 声明 `favicon.svg`、`apple-touch-icon.png` 及 512×512 `logo.png`。
3. **上线语言与页面克制策略**
   - **首期页面克制**：上线「首页 + 3~5 个搜索意图明确的核心落地页」，不一次性铺几十个薄内容空壳页，避免稀释新站抓取预算。
   - **海外收款与上线初期的语言策略**：若尚未做好全套多语言本地化与合规翻译，生产环境优先只展示单一主语言（如英文），本地开发可保留多语言开关；单语言站点**不做**基于浏览器的自动语言跳转，也**不设**无意义的 `hreflang`。
4. **收费站点必配商业化合规（Waffo / Creem / Stripe 过审硬门槛）**
   - **独立定价页 `/pricing`**：绝不能只在弹窗里临时显示价格！必须有独立的 `/pricing` 页面，在一处清晰列出所有付费项的名称、精确价格、计费周期（如 `one-time purchase`）与包含权益。
   - **全站价格 100% 一致**：`/pricing`、`/terms`（服务条款第 3 条价格清单）、站内弹窗 UI、结账 API 的价格和商品名称必须**精确到分**完全一致（条款与页面价格不一致是 MoR 审核被拒的最高频原因）。
   - **条款与域名邮箱**：补齐 `/terms`（含退款政策）与 `/privacy`，联系邮箱必须使用官方域名邮箱（如 `support@yourdomain.com`，通过 Phase 3 Email Routing 免费转发），避免使用个人免费邮箱。

---

## Phase 1：代码安全扫描、支付防伪加固与推库前门禁

**绝对不要在未扫描、未核对 `git diff` 前执行 `git push`。**

### 1. 运行自动化密钥与安全扫描脚本

在项目根目录执行：

```bash
node "~/.gemini/config/skills/site-launch-ops\scripts\scan-secrets.mjs" .
```

如需顺带检测残留的旧域名或竞品词，传入 `--forbidden`：

```bash
node "~/.gemini/config/skills/site-launch-ops\scripts\scan-secrets.mjs" . --forbidden "olddomain.com,oldbrand"
```

### 2. 明文凭据与前端暴露清查

- **明文凭据清零**：确认源码、脚本、JSON 配置、HTML 注释中无以下明文凭据：
  - GitHub PAT（`ghp_`、`github_pat_`、`gho_`）
  - Cloudflare API Token（`cfat_`、Global API Key）
  - 支付与云密钥（Stripe `sk_live_`/`rk_live_`、Waffo `WAFFO_PRIVATE_KEY`、Creem `creem_`、AWS `AKIA`、Google `AIza`、OpenAI/Anthropic `sk-`、Resend `re_`、Supabase `service_role`）
  - RSA/PEM 私钥块（`-----BEGIN ... PRIVATE KEY-----`）与数据库连接串（`postgres://`、`mongodb+srv://`）
- **前端环境变量红线**：Next.js / Vite 中以 `NEXT_PUBLIC_` 或 `VITE_` 开头的变量会直接打包进浏览器 JS，**严禁**将任何私钥、Webhook Secret、管理员口令放入 `NEXT_PUBLIC_*`。
- **`.gitignore` 完整性**：确保 `.env`、`.env.*`（保留 `.env.example` 模板即可）、`.dev.vars`、`*.pem`、`*.key`、`node_modules/`、`.next/`、`.open-next/`、`.tmp/` 及本地临时 token 文件全部被忽略。
- **Git 历史清查**：若项目此前有过本地提交，执行 `git log --stat -n 10` 确认历史 commit 中未曾误提交过 `.env` 或密钥文件（一旦推送过，即使删除也必须立即吊销轮换密钥）。

### 3. 全栈业务与支付安全加固（避坑核心）

- **零前端信任原则（防白嫖漏洞）**：
  - 绝不能仅靠 URL 参数（如 `?paid=1`）或浏览器 `localStorage` 判断用户是否付费！
  - 必须走**服务端订单 + 支付商 Webhook 验签（RSA-SHA256 / HMAC-SHA256）+ 服务端确认接口 → 写入 `httpOnly` 签名 Cookie 或数据库权益表**。
- **生产环境严禁模拟支付**：
  - 测试环境使用的 Mock/模拟支付接口必须在生产环境彻底禁用（强校验 `NODE_ENV !== "production"` 或显式关闭测试开关），防止线上被恶意直接请求接口解锁权益。
- **XSS 与错误边界**：
  - 用户输入插入 `innerHTML` 时必须经过 `escapeHtml()` 转义；外链 `target="_blank"` 附带 `rel="noopener"`；无 `eval()` / `new Function()`。
  - API 路由鉴权失败返回 `401`/`403`，捕获异常时不向前端返回完整数据库报错或堆栈详情。

---

## Phase 2：创建 GitHub Private 仓库并安全推送

1. **确认认证状态、工作目录与改动清单**
   ```bash
   gh auth status
   pwd
   git status
   git diff --stat
   ```
   > **避坑**：
   > - 多项目/多副本开发时，务必核对当前目录路径与 `git remote -v`，严防改错目录或推送到旧仓库。
   > - Next.js 开发服务器等工具可能会自动改写 `AGENTS.md` 等文件，提交前若发现无关文件被改动，用 `git checkout -- <file>` 还原，确保只提交预期代码。

2. **初始化仓库并创建 Private 私有库**
   ```bash
   # 若尚未初始化 Git
   git init -b main

   # 运行类型检查 / Lint 确认无报错
   npm run typecheck

   # 核对暂存文件（确认无 .env、无密钥、无 .tmp）
   git add <files>   # 或 git status 确认无误后 git add -A
   git commit -m "Initial release: production-ready site"

   # 创建 GitHub 私有仓库并绑定 origin 推送
   gh repo create <owner>/<repo-name> --private --source=. --remote=origin --push
   ```
   若仓库已存在，则显式校验并推送：
   ```bash
   git remote set-url origin https://github.com/<owner>/<repo-name>.git
   git remote -v
   git push -u origin main
   ```

---

## Phase 3：域名接入与 Cloudflare 完整部署配置

### 1. 域名 DNS 迁移（如 Spaceship → Cloudflare）

1. 在 Cloudflare 添加站点，获取分配的两条 Nameserver（如 `*.ns.cloudflare.com`）。
2. 在域名注册商（如 Spaceship API / 控制台）将域名 Nameserver 切换为 Cloudflare 的两条 NS，等待解析生效。
3. 核对 DNS 记录（`@` 与 `www` 指向 Cloudflare Pages/Workers 自定义域，其余验证用 TXT 记录按要求设为 `DNS only`）。

### 2. 部署到 Cloudflare（按技术栈二选一）

> **Windows 环境通用避坑**：
> 若本地开启了代理（如 `127.0.0.1:7890`），Node/Wrangler 不会自动读取系统代理，**必须**在终端显式注入：
> ```powershell
> $env:HTTP_PROXY="http://127.0.0.1:7890"
> $env:HTTPS_PROXY="http://127.0.0.1:7890"
> $env:NODE_USE_ENV_PROXY="1"
> ```
> 若 `.env.local` 中含有 `CLOUDFLARE_ACCOUNT_ID=your_...` 或占位符 `CLOUDFLARE_API_TOKEN`，`wrangler` 会优先读取导致报 `code: 7003` 或 `code: 9106`。执行前请通过前置规范的 `$HOME/.ops/ops.env` 静默注入 `$env:CLOUDFLARE_ACCOUNT_ID` 与 `$env:CLOUDFLARE_API_TOKEN`（直接以环境变量覆盖占位符，严禁在命令或对话中明文写死 Token）。

#### 路径 A：全栈 Next.js（OpenNext Cloudflare Workers + D1）
1. **D1 远程数据库初始化/迁移**（**上线前必做**，否则线上创建数据会报 500 或 `Not found`）：
   ```powershell
   npx wrangler d1 execute <db-name> --remote --file=./migrations/0001_init.sql
   ```
   > **提示**：Cloudflare 控制台网页版 D1 `/tables` 视图偶尔无法访问或加载，直接用 `npx wrangler d1 execute <db-name> --remote --command "SELECT ..."` 查表最可靠。
2. **构建并部署 Worker**（Windows 下 `esbuild` 写系统 `AppData\Local\Temp` 可能报 `Access is denied`，需临时将 `TEMP`/`TMP` 指到项目内可写目录）：
   ```powershell
   New-Item -ItemType Directory -Force -Path ".tmp" | Out-Null
   $env:TEMP = "$PWD\.tmp"
   $env:TMP  = "$PWD\.tmp"
   npm run cf:deploy   # 即 opennextjs-cloudflare build && opennextjs-cloudflare deploy
   Remove-Item -Recurse -Force ".tmp" -ErrorAction SilentlyContinue
   ```
3. **配置生产环境 Secrets 与变量**：
   - `.env.local` 不会上传到 Cloudflare！必须通过 `npx wrangler secret put <KEY>` 或 Cloudflare Worker Dashboard → Settings → Variables and Secrets 录入全部生产密钥（数据库、加密盐值、支付商 Key/Webhook Secret 等）。

#### 路径 B：纯静态站点（Cloudflare Pages）
```powershell
npm run build
npx wrangler pages deploy ./dist --project-name <project-name> --branch main
```

### 3. Cloudflare 边缘必配清单（缺一不可）

| 配置模块 | 推荐配置 | 解决的核心问题 |
| :--- | :--- | :--- |
| **Custom Domains** | 绑定根域名 `example.com` 与 `www.example.com` | 统一入口并自动签发边缘证书 |
| **SSL/TLS** | 加密模式设为 `Full (strict)`；开启 **Always Use HTTPS** | 强制 `http://` 单跳 **301** 到 `https://`，防止 GSC 出现 `http://` 重复曝光 |
| **Redirect Rules #1（去 www）** | `www.example.com/*` → `https://example.com/$1`（**301**） | 彻底合并 `www` 与裸域权重，避免重复入口返回 200 |
| **Redirect Rules #2（去尾斜杠）** | 匹配非首页带尾斜杠路径 `/path/` → `https://example.com/path`（**301**） | 与 `sitemap.xml` 及 `canonical` 无尾斜杠规范严格一致 |
| **无重定向直出 200** | 静态站同时生成 `dist/<slug>/index.html` 与 `dist/<slug>.html`；Next.js 默认无尾斜杠路由直出 | 避免访问 `/slug` 时触发 308 跳转，消除 GSC「网页会自动重定向」警告 |
| **安全响应头** | 配置 `X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`、`Referrer-Policy: strict-origin-when-cross-origin` | 基础 Web 安全加固（Pages 写 `dist/_headers`，Next.js 在 `next.config` 或 Middleware 设置） |
| **ES Module 缓存破除** | 纯静态站构建时给 CSS/JS 入口及子模块 `import` 注入 `?v=<hash>`（Next.js 自带 chunk hash 可跳过） | 防止 Cloudflare 默认 `max-age=14400` 导致老访客加载旧 JS 子模块 |
| **Email Routing（域名邮箱）** | 开启 Cloudflare Email Routing，创建 `support@example.com` 转发至真实个人邮箱并完成收件验证 | 零成本获得官方域名邮箱，用于页脚联系、支付审核与目录外链注册 |

### 4. 部署后边缘跳转实测

用 `curl` / `Invoke-WebRequest` 验证以下 5 类入口（确认只跳一次且状态码正确）：
- `https://example.com/` → `200`
- `http://example.com/` → `301` → `https://example.com/`
- `https://www.example.com/` → `301` → `https://example.com/`
- `https://example.com/<inner-page>` → `200`（无重定向）
- `https://example.com/<inner-page>/` → `301` → `https://example.com/<inner-page>`

---

## Phase 4：正式上线前二次安全复查与页内 SEO 体检

### 1. 二次安全复查（生产环境视角）

- 确认所有测试/沙盒模式已在生产关闭（如 `ALLOW_MOCK_PAYMENT` 未开启、非测试卡密钥）。
- 确认隐私数据路由（如用户个人树 `/tree`、私密贺卡 `/gift`）返回 `noindex, nofollow` 且不被 `sitemap.xml` 暴露。
- 确认线上页面源码与前端 JS Chunk 中不包含任何服务端 Secret、内部调试接口或真实管理员路径。

### 2. 运行自动化 SEO 体检脚本（静态产物适用）

```bash
node "~/.gemini/config/skills/site-launch-ops\scripts\audit-prelaunch-seo.mjs" ./dist --domain https://example.com
```
（Next.js 动态站点则直接核对线上渲染 HTML 源码，逐项对照下方标准。）

### 3. 页内与技术 SEO 逐项核对标准

1. **`robots.txt` 与 `sitemap.xml`**
   - `robots.txt` 必须声明 `User-agent: *`、`Allow: /`、`Sitemap: https://example.com/sitemap.xml`，屏蔽 `/api/` 等无需抓取路径，且无误屏蔽重要落地页。
   - `sitemap.xml` 仅包含返回 `200` 的公开规范 URL（绝对 `https://` 路径、无尾斜杠、与 `canonical` 100% 一致）；去除已失效的 `<changefreq>` 和 `<priority>`。
   - **`lastmod` 铁律**：只在页面实质内容变更当天更新该条记录，**禁止**每次部署把全站所有 URL 的 `lastmod` 刷成当天。
2. **TDK（Title / Description / H1）**
   - `Title` 控制在 **≤ 60 字符**，核心关键词前置，**不挂 `| domain.com` 超长尾巴**防止 SERP 截断。
   - `Description` 控制在 **120–155 字符**，自然包含目标主词与核心卖点。
   - `H1` 每页唯一，必须命中目标主词，但**不与 `Title` 一字不差**（避免机械重复）。
3. **H 标签层级、关键词密度与去模板化（防 GSC「备用网页」）**
   - 页面 `H2` 只用于真正的主题分区标题，**禁止**把页尾 CTA 标语、弹窗标题或导航块写成 `H2`。
   - 多个内页之间**严禁共用同一套 `H2`/`H3` 模板标题**（换词照搬极易触发 Google 判定为「备用网页」不收录）。
   - 正文内容厚度：核心工具页 / 落地页建议达到 **8,000+ 可见字符**（或足以完整解答搜索意图的深度内容），自然覆盖主词与同族长尾变体，不堆砌关键词、不写违规绝对化承诺。
4. **站内上下文内链（决定新站内页能否被收录的关键！）**
   - **仅在页脚互链远远不够**！页脚链接权重低且全站重复，新站内页极易一直停留在「已抓取-尚未编入索引」。
   - **首页正文「Guides」区块**：必须在首页正文中（如功能介绍与 FAQ 之间）设立专门的指南/资源区块，把核心内容页直接链出来，且**锚文本必须直接使用目标关键词**（严禁使用 `Read more` / `Learn more`）。
   - **内容页底部 Related 互链**：每篇内页底部加 2~3 条相关主题的上下文互链，形成主题集群。
   - **0 死链**：扫描全站确保无指向 404 的 `href`。
5. **Canonical 与结构化数据（JSON-LD）**
   - 每个公开页面的 `<link rel="canonical">` 必须**严格自指本页**。
   - **`SoftwareApplication` / `WebApplication` 避坑**：JSON-LD 中的 `"url"` 字段**必须写成当前页面 URL，严禁全站写死首页 URL**。
   - `FAQPage` 结构化数据条数与页面可见问答必须 100% 一一对应；`featureList` 声明的功能必须与页面真实功能一致。
   - 内页顶部配备可见面包屑 + `BreadcrumbList` 结构化数据。
6. **404 页面防 Soft-404 规范**
   - 访问任意不存在的 URL，服务器必须真实返回 HTTP `404`。
   - 404 页面包含 `<meta name="robots" content="noindex, follow" />`，且**不包含** `<link rel="canonical">`、`og:url` 及 `SoftwareApplication` Schema。
   - **前端路由避坑**：SPA / 客户端组件在未知路径上水合后，**必须保持 404 视图与 `noindex` 状态，严禁覆盖渲染成首页**。

---

## Phase 5：支付对接验证、监控接入、E2E QA 与首日收尾

1. **支付网关与合规上线检查（若有收费功能）**
   - 完成支付商要求的域名所有权验证（如 `<meta name="waffo-verify" ...>` 或 DNS TXT）。
   - 在支付商后台配置生产环境 **Webhook URL**（如 `https://example.com/api/webhooks/waffo`），并核对回调签名公钥/Secret 已写入 Cloudflare 生产环境变量。
   - **冷启动兜底机制**：若上线初期支付仍在审核中，可先通过环境变量切换为「限时免费（保留原价划线展示，下方提示限时免费）」或先启用已过审的备用通道，审核通过后一键切回正式收费。
   - **实测闭环**：上线前在生产/预发验证「发起结账 → 支付回调/确认 → D1/Cookie 权益落库 → 刷新页面权限依然保留」完整闭环，确保**付款成功后用户 100% 拿到对应权益**。
2. **统计与站长工具接入**
   - **GSC（Google Search Console）**：通过 Cloudflare DNS TXT（设为 `DNS only`）完成资源属性验证。
   - **GA4**：确认 `gtag.js` 放在全局 Root Layout 中（覆盖所有路由页面），且 `G-XXXXXXXXXX` 为当前新站的数据流 ID。
   - **轻量统计（如 `pvuv.ai`）**：将 `<script defer src="https://www.pvuv.ai/f.js" data-site="..." data-api="https://in.pvuv.ai"></script>` 接入全局模板，并在后台核对允许采集的域名（裸域与 `www` 区分清楚）。
3. **上线前功能 QA 清单与传播闭环**
   - 在代码仓/文档生成一份功能检查清单，模拟真实用户逐项跑通：核心创建流程、分享链接/口令打开、付费解锁、导出/下载、异常输入报错、404 实测。
   - **检查传播闭环**：确保被分享页/受赠页（如 `/tree`、`/gift`）底部或显眼位置留有转化入口（如 `Make your own →`），把单次浏览流量转化为新创作者。
   - **多视口手机端验收**：在 `320×568`、`375×812`、`390×844`、`768×1024`、`1280×800` 下确认 0 横向溢出、按钮可触控（≥ 40px）、移动端输入框字号 ≥ 16px（防 iOS 自动放大）。
4. **上线首日收尾动作**
   - 在 GSC 提交 `https://example.com/sitemap.xml`。
   - 对首页与最核心的 1~2 个页面执行**一次**「请求编入索引」。
   - 记录上线日期、初始页面数与 D1/统计基线，进入收录与转化观察周期。
