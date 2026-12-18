---
name: spaceship-ops
description: Spaceship.com 域名、DNS 解析记录、联系人与异步操作 API 运维。基于 Spaceship 官方 REST API (https://spaceship.dev/api/v1) 与 API Manager 凭据 (X-API-Key / X-API-Secret)，管理域名查询/注册/续费/Nameserver 切换、DNS 记录批量读写与删除 (A/AAAA/CNAME/MX/TXT/CAA 等)、联系人配置以及异步操作轮询 (async-operations)。当用户需要自动化配置 Spaceship 域名 DNS、切换 Nameserver（如接入 Cloudflare）、查询域名资产或排查 Spaceship API 限流/权限问题时使用。
origin: ECC
---

# Spaceship 域名与 DNS API 运维

管理 Spaceship.com 域名资产、权威 DNS 解析记录、联系人信息与异步长耗时任务。Spaceship 目前未提供域名/DNS 官方通用 CLI，运维以官方 **REST API (`https://spaceship.dev/api/v1`)** 为核心，亦可选用社区 CLI 封装。

## 何时激活

* **DNS 记录管理**：查询、批量写入/更新（单次最多 500 条）或删除域名的 `A`、`AAAA`、`CNAME`、`MX`、`TXT`、`CAA`、`SRV`、`NS` 等解析记录
* **域名资产与生命周期**：列出名下域名、查询域名详情、修改 Nameserver（如迁移到 Cloudflare DNS）、发起域名续费或注册
* **异步任务追踪**：处理返回 `HTTP 202 Accepted` 的域名注册/转移等长耗时请求，轮询 `spaceship-async-operationid` 状态
* **权限与限流排查**：配置最小权限 Scope、处理 `429 Too Many Requests` 与 `Retry-After` 退避重试
* **用户触发语**：“修改 Spaceship 域名 DNS”、“把 Spaceship 域名 NS 改到 Cloudflare”、“查询 Spaceship 域名列表”、“调用 Spaceship API 添加 TXT/A 记录”

---

## 凭据获取与认证配置

### 1. API Key 生成地址与官方文档
* **API Key 管理后台**：`https://www.spaceship.com/application/api-manager/`
* **官方 API 文档**：`https://docs.spaceship.dev/`
* **API Base URL**：`https://spaceship.dev/api/v1`

### 2. 请求头认证规范
Spaceship 不使用 Bearer Token，所有请求必须**原样**携带以下两个请求头（勿做 Base64 或 URL 编码）：

```bash
export SPACESHIP_API_KEY="your_api_key"
export SPACESHIP_API_SECRET="your_api_secret"
```

```http
X-API-Key: your_api_key
X-API-Secret: your_api_secret
Content-Type: application/json
```

### 3. 最小权限 Scope 建议
在 API Manager 创建密钥时按需勾选 Scope，避免授予不必要的高危计费权限：

| Scope | 用途 |
| --- | --- |
| `dnsrecords:read` / `dnsrecords:write` | 读取与修改 DNS 解析记录（日常运维推荐仅开此项） |
| `domains:read` / `domains:write` | 查询域名列表/详情、修改 Nameserver 与联系人 |
| `domains:billing` / `domains:transfer` | 域名注册、续费、恢复与转移（涉及扣费，谨慎开启） |
| `contacts:read` / `contacts:write` | 读写域名注册联系人模板 |
| `asyncoperations:read` | 查询异步操作执行状态 |

> **安全红线**：`SPACESHIP_API_KEY` 与 `SPACESHIP_API_SECRET` 严禁写入源码或提交到 Git 仓库。

---

## DNS 记录管理 (`/v1/dns/records/{domain}`)

支持记录类型：`A`、`AAAA`、`ALIAS`、`CAA`、`CNAME`、`HTTPS`、`MX`、`NS`、`PTR`、`SRV`、`SVCB`、`TLSA`、`TXT`。

### 1. 分页查询 DNS 记录 (`GET`)
使用 `take` 和 `skip` 进行分页查询：

```bash
curl -s -X GET "https://spaceship.dev/api/v1/dns/records/example.com?take=50&skip=0" \
  -H "X-API-Key: $SPACESHIP_API_KEY" \
  -H "X-API-Secret: $SPACESHIP_API_SECRET" | jq .
```

### 2. 批量新增/更新 DNS 记录 (`PUT`)
单次请求最多可提交 **500 条**记录；可选 `force: true` 跳过冲突检查：

```bash
curl -s -X PUT "https://spaceship.dev/api/v1/dns/records/example.com" \
  -H "X-API-Key: $SPACESHIP_API_KEY" \
  -H "X-API-Secret: $SPACESHIP_API_SECRET" \
  -H "Content-Type: application/json" \
  -d '{
    "force": false,
    "items": [
      {
        "type": "A",
        "name": "@",
        "address": "203.0.113.10",
        "ttl": 300
      },
      {
        "type": "TXT",
        "name": "@",
        "value": "v=spf1 include:_spf.mx.cloudflare.net ~all",
        "ttl": 300
      }
    ]
  }'
```

### 3. 删除指定 DNS 记录 (`DELETE`)
```bash
curl -s -X DELETE "https://spaceship.dev/api/v1/dns/records/example.com" \
  -H "X-API-Key: $SPACESHIP_API_KEY" \
  -H "X-API-Secret: $SPACESHIP_API_SECRET" \
  -H "Content-Type: application/json" \
  -d '[
    {
      "type": "TXT",
      "name": "_acme-challenge",
      "value": "old-token-value"
    }
  ]'
```

---

## 域名与 Nameserver 管理 (`/v1/domains`)

### 1. 查询域名列表与详情
```bash
# 1. 列出名下域名
curl -s -X GET "https://spaceship.dev/api/v1/domains?take=20&skip=0" \
  -H "X-API-Key: $SPACESHIP_API_KEY" \
  -H "X-API-Secret: $SPACESHIP_API_SECRET" | jq .

# 2. 获取单个域名详情（含到期时间、状态、当前 Nameservers）
curl -s -X GET "https://spaceship.dev/api/v1/domains/example.com" \
  -H "X-API-Key: $SPACESHIP_API_KEY" \
  -H "X-API-Secret: $SPACESHIP_API_SECRET" | jq .
```

### 2. 修改域名 Nameservers（例如接入 Cloudflare）
```bash
curl -s -X PUT "https://spaceship.dev/api/v1/domains/example.com/nameservers" \
  -H "X-API-Key: $SPACESHIP_API_KEY" \
  -H "X-API-Secret: $SPACESHIP_API_SECRET" \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "custom",
    "hosts": [
      "aria.ns.cloudflare.com",
      "bob.ns.cloudflare.com"
    ]
  }'
```

### 3. 域名生命周期与联系人接口速查
* `POST /v1/domains/{domain}/register`：注册域名（需 `domains:billing` 与联系人 ID）
* `POST /v1/domains/{domain}/renew`：续费域名（需 `domains:billing`）
* `POST /v1/domains/{domain}/restore`：从赎回期恢复域名
* `PUT /v1/domains/{domain}/contacts`：更新域名联系人
* `GET/PUT /v1/contacts` & `/v1/contacts/attributes`：读取与保存联系人模板

---

## 异步操作轮询 (`async-operations`)

域名注册、转移等长耗时接口会返回 **`HTTP 202 Accepted`**，并在响应头中附带 `spaceship-async-operationid`。需轮询以下接口确认最终状态：

```bash
# 查询异步任务状态（返回 pending / success / failed）
curl -s -X GET "https://spaceship.dev/api/v1/async-operations/<operationId>" \
  -H "X-API-Key: $SPACESHIP_API_KEY" \
  -H "X-API-Secret: $SPACESHIP_API_SECRET" | jq .
```

---

## 社区 CLI 备选（非官方）

如偏好命令行封装而非直接调用 `curl`/SDK，可选用社区开源工具（注意核验其权限范围）：
* **`SpaceCorps/Spaceship-Cli`**（Rust，`crates.io`: `spaceship-cli`）：覆盖域名、DNS、联系人等全量接口，支持系统钥匙串保存密钥。
* **`@crafter/spaceship-cli`**（Node.js，`npx @crafter/spaceship-cli`）：面向自动化与 Agent 工作流。
* **`spaceship-domains-cli`**（`npm`）：仅限 DNS 记录操作的轻量级工具。

---

## 质量门禁与限流规范

在自动化脚本或批量操作 Spaceship API 前：

* [ ] **最小权限密钥**：仅需管理 DNS 时，API Key 严格只勾选 `dnsrecords:read` / `dnsrecords:write`，切勿附带 `domains:billing`。
* [ ] **限流与退避**：DNS 接口限流约 **300 次 / 300 秒 / 域名**，域名详情接口限流更严（约 **5 次 / 300 秒**）；收到 `HTTP 429` 时必须读取 `Retry-After` 响应头并退避等待。
* [ ] **批量合并写入**：修改多条 DNS 记录时优先合并到单次 `PUT /v1/dns/records/{domain}`（最多 500 条），避免高频逐条请求触发限流。
* [ ] **NS 切换前置检查**：修改 `nameservers` 切换至第三方 DNS（如 Cloudflare）前，务必先在目标 DNS 服务商导入完整解析记录，防止切换瞬间服务中断。
