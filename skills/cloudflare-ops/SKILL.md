---
name: cloudflare-ops
description: Cloudflare 全栈边缘计算、全量 API 管理、网络安全与隧道穿透运维。使用 cf (cloudflare)、wrangler 与 cloudflared CLI 进行 Workers/Pages 边缘部署、本地模拟调试 (cf dev / wrangler dev)、自然语言 API 命令检索 (cf cli search)、D1 数据库管理与迁移、KV 与 R2 存储、Cloudflare Tunnel 内网穿透与公网暴露 (cloudflared tunnel)、Cloudflare Access (Zero Trust) 身份认证代理、DNS 记录与 SSL 证书配置。当用户需要通过 cf/wrangler 部署 Workers/Pages、检索或调用 Cloudflare 全量 API、配置内网穿透隧道、操作 D1/KV/R2 存储、管理 Cloudflare DNS 或调试 Zero Trust 访问时使用。
origin: ECC
---

# Cloudflare 全栈边缘运维

管理 Cloudflare 边缘计算平台、全量公共 API、分布式存储、Zero Trust 安全访问与网络隧道全生命周期。重点关注边缘函数可靠性、D1 关系型数据库迁移、内网穿透隧道稳定性与 Zero Trust 身份鉴权。

## 何时激活

* **统一 CLI 与全量 API 管理 (`cf`)**：通过 `cf cli search` 自然语言检索 2,900+ Cloudflare API 命令、使用 `cloudflare.config.ts` 进行 Workers 开发部署 (`cf dev` / `cf build` / `cf deploy`)、管理多账号 Auth Profile
* **Workers / Pages 边缘部署**：本地开发与热重载 (`wrangler dev` / `cf dev`)、一键部署上线 (`wrangler deploy` / `pages deploy` / `cf deploy`)、实时请求日志流追踪 (`wrangler tail`)
* **边缘存储操作**：
  * **D1 SQL 数据库**：创建数据库、执行 SQL 脚本、管理 Schema 数据库迁移 (`wrangler d1 migrations`)
  * **KV 键值存储**：创建命名空间、读写删除 Key-Value 缓存 (`wrangler kv`)
  * **R2 对象存储**：创建 Bucket、上传下载静态资产、配置 CORS 策略 (`wrangler r2`)
  * **Vectorize 向量库**：创建并管理向量检索索引 (`wrangler vectorize`)
* **Cloudflare Tunnel (内网穿透)**：无公网 IP 暴露本地 Web 服务 (`cloudflared tunnel`)、配置 Ingress 规则、运行生产隧道守护进程
* **Cloudflare Access (Zero Trust)**：通过命令行使用 Cloudflare Access 保护的私有应用、获取 Access Token、配置 SSH/TCP 代理
* **DNS 与域名管理**：查询、添加或修改 Cloudflare DNS 解析记录
* **用户触发语**：“部署到 Cloudflare Workers / Pages”、“用 cf cli 搜索/调用 Cloudflare API”、“本地启动 Wrangler / cf dev 调试”、“创建 Cloudflare D1 数据库 / 迁移”、“配置 Cloudflare Tunnel 内网穿透”、“连接 Cloudflare Access 保护的服务”

---

## 工具要求与认证

### 1. 核心 CLI 工具与选型分工
* **`cf`（别名 `cloudflare`）**：Cloudflare 新一代统一 CLI，覆盖 2,900+ 全量公共 API 与 Workers 开发部署（基于 `cloudflare.config.ts`）。需 **Node.js**（暂不支持 Bun），安装：`npm install --global cf`。若系统已有同名 `cf` 命令冲突，请改用 `cloudflare`。
* **`wrangler`**：Workers / Pages 存量项目（`wrangler.toml` / `wrangler.jsonc`）与 D1/KV/R2/Tail 标准开发工具（推荐使用 `npx wrangler`）。
* **`cloudflared`**：Cloudflare Zero Trust / Tunnel 专用轻量客户端。

### 2. 身份登录与认证优先级
`cf` 与 `wrangler` 均优先读取环境变量 `CLOUDFLARE_API_TOKEN`（CI/CD 与无头环境推荐），未配置时使用 OAuth 网页登录凭据。

```bash
# 1. cf CLI 浏览器 OAuth 登录与多账号 Profile 管理
cf auth login
cf auth whoami
cf auth list                 # 查看已配置账号列表
cf auth activate <profile>   # 切换当前激活账号

# 2. wrangler 浏览器 OAuth 登录与账号检查
npx wrangler login
npx wrangler whoami

# 3. cloudflared 证书授权登录（用于创建隧道与 DNS 路由）
cloudflared tunnel login
```

---

## Cloudflare 统一 CLI (`cf`) 与全量 API 运维

`cf` 将 Cloudflare 全量公共 API 映射为标准 CLI 命令，且 `stdout` 默认输出纯净 JSON（分页元数据输出到 `stderr`），可与 `jq` 及存量 Wrangler 项目无缝配合。

### 1. 自然语言命令检索 (`cf cli search`)
面对 2,900+ API 子命令时，无需死记语法，直接用自然语言检索匹配的命令及 JSON 元信息：

```bash
# 检索创建 D1 数据库、列出 Zones 或管理规则的相关命令
cf cli search "create D1 database"
cf cli search "list DNS records"
```

### 2. 新一代 Workers 开发与部署 (`cloudflare.config.ts`)
```bash
# 1. 本地启动开发服务器（自动识别 Vite/Astro 等框架）
cf dev

# 2. 构建与部署 Workers 项目
cf build
cf deploy
```

---

## Workers & Pages 边缘计算

### 1. 本地开发与实时模拟
```bash
# 1. 启动本地边缘模拟开发服务器（支持热重载，本地模拟 D1/KV/R2）
npx wrangler dev

# 2. 连接远程线上资源进行本地调试
npx wrangler dev --remote
```

### 2. 生产部署与日志流追踪
```bash
# 1. 部署当前 Worker 到边缘节点
npx wrangler deploy

# 2. 部署前端静态网站或全栈框架到 Cloudflare Pages
npx wrangler pages deploy ./dist --project-name my-site

# 3. 查看线上实时的请求日志流与错误堆栈（类似 tail -f）
npx wrangler tail

# 4. 筛选特定状态码的请求日志
npx wrangler tail --status error
```

### 3. 环境变量与 Secrets 管理
```bash
# 1. 设置加密密钥（交互式输入，安全存储在云端）
npx wrangler secret put DATABASE_URL

# 2. 列出当前 Worker 的 Secrets 键名清单
npx wrangler secret list

# 3. 批量从本地 .dev.vars 同步开发环境变量
# 本地在 .dev.vars 文件中写入 KEY=VALUE，wrangler dev 会自动加载
```

---

## 边缘数据与存储 (D1 / KV / R2 / Vectorize)

### 1. D1 关系型 Serverless 数据库
```bash
# 1. 创建 D1 数据库（记录输出的 database_id 填入 wrangler.toml）
npx wrangler d1 create prod-db

# 2. 本地执行 SQL 脚本（开发测试）
npx wrangler d1 execute prod-db --local --file=./schema.sql

# 3. 远程线上执行 SQL 脚本
npx wrangler d1 execute prod-db --remote --command="SELECT count(*) FROM users;"

# 4. 创建并应用 Schema 数据库迁移
npx wrangler d1 migrations create prod-db add_orders_table
npx wrangler d1 migrations apply prod-db --local   # 本地测试迁移
npx wrangler d1 migrations apply prod-db --remote  # 线上正式迁移
```

### 2. KV 键值分布式缓存
```bash
# 1. 创建 KV 命名空间
npx wrangler kv namespace create CACHE_KV

# 2. 读写操作
npx wrangler kv key put --binding=CACHE_KV "user:1001" '{"name":"Alice"}' --remote
npx wrangler kv key get --binding=CACHE_KV "user:1001" --remote
```

### 3. R2 对象存储 (兼容 S3 API)
```bash
# 1. 创建 R2 存储桶
npx wrangler r2 bucket create app-assets

# 2. 上传文件至 R2
npx wrangler r2 object put app-assets/logo.png --file=./public/logo.png

# 3. 列出存储桶内容
npx wrangler r2 object get app-assets/logo.png
```

---

## Cloudflare Tunnel 隧道穿透 (cloudflared)

无需公网 IP 和开放防火墙端口，将本地开发服务器或内网服务安全发布至互联网。

### 1. 快速临时穿透 (Quick Tunnel / TryCloudflare)
无需登录账号，一秒生成临时公网 `*.trycloudflare.com` URL：

```bash
# 快速将本地 3000 端口映射到临时公网 HTTPS 地址
cloudflared tunnel --url http://localhost:3000
```

### 2. 生产固定隧道 (Named Tunnel)
```bash
# 1. 创建命名隧道（生成凭据 JSON 文件）
cloudflared tunnel create my-web-tunnel

# 2. 绑定自定义域名路由（自动在 Cloudflare DNS 创建 CNAME 记录）
cloudflared tunnel route dns my-web-tunnel app.yourdomain.com

# 3. 启动隧道并指定本地目标服务
cloudflared tunnel run --url http://localhost:3000 my-web-tunnel
```

*配置文件示例 (`~/.cloudflared/config.yml`)*:
```yaml
tunnel: <TUNNEL_UUID>
credentials-file: ~/.cloudflared/<TUNNEL_UUID>.json

ingress:
  - hostname: app.yourdomain.com
    service: http://localhost:3000
  - service: http_status:404
```

---

## Cloudflare Access 身份代理 (Zero Trust)

通过 CLI 安全连接被 Cloudflare Access 保护的内部 API、SSH 堡垒机或数据库。

### 1. 命令行认证与 Token 获取
```bash
# 1. 在浏览器中打开 SSO 登录页完成身份验证并获取 JWT Token
cloudflared access login https://internal.yourdomain.com

# 2. 获取当前的 Service Token / JWT 供脚本或 API 调用
cloudflared access token -app=https://internal.yourdomain.com
```

### 2. SSH 与 TCP 代理穿透
在 `~/.ssh/config` 中配置自动代理，通过 Access 零信任网关无缝 SSH 登录内网主机：

```text
Host server.internal.net
  ProxyCommand cloudflared access ssh --hostname %h
```

---

## DNS 解析与域名运维

```bash
# 1. 列出指定区域的所有 DNS 解析记录
npx wrangler dns list --zone-name yourdomain.com

# 2. 添加 CNAME 或 A 记录
npx wrangler dns record create --zone-name yourdomain.com --type CNAME --name api --content app.yourdomain.com --proxied
```

---

## 质量门禁与安全规范

在推送 Workers 代码或配置 Tunnel 前：

* [ ] **账号与 Profile 核验**：执行写操作或部署前，先通过 `cf auth whoami` / `npx wrangler whoami` 确认当前激活账号与环境，避免多账号 Profile 误操作生产资源。
* [ ] **凭据隔离**：生产 `CLOUDFLARE_API_TOKEN` 与 Tunnel 凭据 JSON (`~/.cloudflared/*.json`) 必须加入 `.gitignore`。
* [ ] **D1 迁移原子性**：生产执行 `d1 migrations apply --remote` 前，必须先在 `--local` 模式验证可重现性。
* [ ] **Wrangler.toml 绑定检查**：检查 `compatibility_date` 为最新，确认 `d1_databases`, `kv_namespaces`, `r2_buckets` 绑定名称与代码完全一致。
* [ ] **Tunnel 兜底规则**：`config.yml` 的 `ingress` 规则末尾必须包含 `- service: http_status:404` 兜底，防止流量未匹配造成空指针异常。