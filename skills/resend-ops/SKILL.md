---
name: resend-ops
description: 交易型与营销邮件自动化、域名 DNS 验证、React Email 模板、广播与 Webhook 运维。使用 resend CLI 发送单封/批量邮件 (emails send/batch)、渲染并预览 React Email 模板 (.tsx)、管理发信域名与 DNS 记录 (domains create/verify)、受众与联系人分群 (contacts/segments)、退订黑名单 (suppressions) 以及 Webhook 本地调试 (webhooks listen)。当用户需要测试邮件发送、排查邮件送达率、验证发信域名或配置邮件工作流时使用。
origin: ECC
---

# Resend 邮件服务操作

管理 Resend 现代邮件平台全生命周期，重点关注交易型邮件高送达率、发信域名 DNS 合规 (SPF/DKIM/DMARC)、React Email 组件化模板、受众广播与本地 Webhook 联调。

## 何时激活

* **邮件测试与发送**：发送单封测试邮件、批量投递 (`emails batch`)、指定定时发送 (`--scheduled-at`)
* **React Email 模板渲染**：直接使用本地 React Email 文件 (`.tsx`) 渲染并投递邮件
* **发信域名与 DNS 运维**：添加新域名、查询并验证 DKIM / SPF / MX 记录 (`domains verify`)
* **受众与联系人管理**：导入联系人 CSV、管理营销分群 (`segments`)、处理订阅主题 (`topics`)
* **退信与黑名单治理**：查询被标记为 Bounce / Complaint 的抑制地址并进行解封 (`suppressions`)
* **Webhook 与本地联调**：本地监听邮件事件流 (`webhooks listen`)，追踪投递、打开与点击状态
* **系统环境诊断**：执行 `resend doctor` 排查 API Key、发信域名健康度与网络配置
* **用户触发语**：“发送测试邮件”、“检查 Resend 域名验证”、“调试 React Email 模板”、“查看邮件投递日志”、“配置 Resend Webhook”

---

## 工具要求与认证

### 1. 核心 CLI 工具
* 运行方式：优先使用全局 `resend` 命令，或直接通过 `npx resend-cli <command>` 执行
* 环境自检：`npx resend-cli doctor`

### 2. 身份登录与多 Profile 管理
CLI 优先级为：`--api-key` 参数 > `RESEND_API_KEY` 环境变量 > 本地存储凭据。

```bash
# 1. 交互式登录（保存 API Key 到系统安全钥匙串）
resend login

# 2. 非交互式登录（CI/CD 或脚本）
resend login --key re_123456789

# 3. 检查当前认证状态与发信额度
resend whoami

# 4. 多账号/环境切换（开发 / 生产）
resend auth switch production
resend domains list --profile production
```

---

## 邮件发送与测试

### 1. 单封邮件发送
```bash
# 1. 基础纯文本/HTML 邮件发送
resend emails send \
  --from "Acme <onboarding@yourdomain.com>" \
  --to delivered@resend.dev \
  --subject "欢迎加入 Acme" \
  --text "感谢您的注册！"

# 2. 使用本地 HTML 文件作为邮件正文
resend emails send \
  --from "Acme <newsletter@yourdomain.com>" \
  --to user@example.com \
  --subject "三月产品月刊" \
  --html-file ./emails/newsletter.html

# 3. 抄送、密送与回复地址
resend emails send \
  --from "Acme <billing@yourdomain.com>" \
  --to user@example.com \
  --cc finance@yourdomain.com \
  --reply-to support@yourdomain.com \
  --subject "您的订阅发票" \
  --text "发票详情请查看附件。" \
  --attachment ./invoice.pdf
```

### 2. React Email 模板直发
无需预先在云端创建模板，直接渲染本地 React 组件 (`.tsx`) 并发送：

```bash
# 渲染并发送 React Email 模板
resend emails send \
  --from "Acme <hello@yourdomain.com>" \
  --to user@example.com \
  --subject "重置您的密码" \
  --react-email ./emails/reset-password.tsx
```

### 3. 批量发送 (Batch) 与定时发送
```bash
# 1. 定时在未来特定时间发送（支持自然语言或 ISO-8601）
resend emails send \
  --from "Acme <promo@yourdomain.com>" \
  --to user@example.com \
  --subject "早鸟优惠即将开启" \
  --text "优惠将在明日开启！" \
  --scheduled-at "tomorrow at 9am"

# 2. 从 JSON 文件批量发送（单次最多 100 封）
resend emails batch --file ./batch-emails.json

# 3. 取消尚未投递的定时邮件
resend emails cancel <email_id>
```

---

## 域名管理与 DNS 验证

### 1. 添加与配置发信域名
```bash
# 1. 创建发信域名并指定区域（如 us-east-1, eu-west-1）
resend domains create --name mail.yourdomain.com --region us-east-1

# 2. 列出所有域名及其验证状态 (verified / pending)
resend domains list --json

# 3. 获取域名的全量 DNS 解析记录（包含 DKIM 签名、SPF TXT 记录、MX 记录）
resend domains get <domain_id> --json

# 4. 在 DNS 提供商配置解析后，触发即时验证
resend domains verify <domain_id>
```

---

## 受众、联系人与广播 (Audience & Broadcasts)

### 1. 联系人管理
```bash
# 1. 新增单个订阅联系人
resend contacts create --email steve@example.com --first-name Steve --last-name Jobs

# 2. 批量从 CSV 文件导入联系人
resend contacts imports create \
  --file ./subscribers.csv \
  --column-map '{"email":"Email","firstName":"First Name"}' \
  --on-conflict upsert

# 3. 查看导入进度
resend contacts imports list
```

### 2. 分群与全员广播 (Broadcasts)
```bash
# 1. 创建受众分群
resend segments create --name "Pro_Active_Users"

# 2. 创建并立即发送广播邮件
resend broadcasts create \
  --from "Acme <newsletter@yourdomain.com>" \
  --subject "重要功能更新" \
  --segment-id <segment_id> \
  --html-file ./broadcast.html \
  --send
```

---

## 抑制与防骚扰名单 (Suppressions)

当用户退订、邮件地址失效 (Bounce) 或触发垃圾邮件投诉 (Complaint) 时，Resend 会将其自动移入抑制名单。

```bash
# 1. 查询所有被抑制的邮件列表（可按原因过滤：bounce, complaint, manual）
resend suppressions list --origin bounce --json

# 2. 手动将恶意/测试地址加入抑制名单
resend suppressions add test-spam@example.com

# 3. 客户申诉或排错完成后，从抑制名单移除以恢复发信
resend suppressions delete user@example.com --yes
```

---

## 监控、日志与 Webhook 调试

### 1. API 诊断与请求日志
```bash
# 1. 运行全局环境诊断检查
resend doctor --json

# 2. 查看最近的 API 调用日志（包含请求响应体与 HTTP 状态码）
resend logs list --limit 20

# 3. 查看单次请求的完整 Payload 与错误原因
resend logs get <log_id>
```

### 2. 本地 Webhook 事件流监听
在开发环境中无需公网 IP 即可实时捕获邮件投递事件（`email.sent`, `email.delivered`, `email.bounced`, `email.opened`）：

```bash
# 监听邮件事件并转发至本地应用服务器
resend webhooks listen \
  --events email.delivered email.bounced email.opened \
  --forward-to http://localhost:3000/api/webhook/resend
```

---

## 质量门禁与防垃圾邮件规范

在执行正式发信或邮件上线前：

* [ ] **发信域名全量验证**：发信邮箱必须来自状态为 `verified` 的已认证自定义域名（测试环境仅允许使用 `onboarding@resend.dev` 且只能发给自己）。
* [ ] **DNS 三件套检查**：确保 DKIM、SPF（`include:amazonses.com` 或 Resend 指定记录）及 DMARC (`p=none`/`p=quarantine`) 解析均已生效。
* [ ] **React Email 跨客户端兼容性**：使用标准 `@react-email/components`，避免外联未经内联的外部 CSS 类，确保在 Gmail / Outlook 中正常渲染。
* [ ] **退订链接完备**：所有营销与广播类邮件必须在 Footer 区域提供明确的退订入口。
* [ ] **幂等防重发**：自动化队列或重试机制中必须附带 `--idempotency-key`，防止因网络波动导致用户收到重复邮件。