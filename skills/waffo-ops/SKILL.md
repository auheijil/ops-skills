---
name: waffo-ops
description: Waffo Pancake (pancake.waffo.ai) 全球支付与 Merchant of Record (MoR) 集成运维。使用官方 @waffo/pancake-cli (pancake login / pancake listen)、集成向导 (npx @waffo/waffo-integrate)、迁移工具 (npx @waffo/pancake-migrate)、@waffo/pancake-ts 等服务端 SDK 与 REST API，完成 Sandbox/Production 环境配置、本地 Webhook 事件转发、商品与优惠券管理、RSA-SHA256 请求签名 (WAFFO_MERCHANT_ID / WAFFO_PRIVATE_KEY)、Hosted Checkout 与订阅计费接入及 Webhook 公钥验签 (WAFFO_PUBLIC_KEY)。当用户需要通过 pancake CLI 调试 Waffo 支付、转发本地 Webhook、配置 Waffo 环境变量与 RSA 密钥或校验 Waffo Webhook 时使用。
origin: ECC
---

# Waffo Pancake 支付与 MoR 运维

管理 Waffo Pancake (`https://pancake.waffo.ai/`) 全球支付与 Merchant of Record (MoR) 全生命周期，重点关注 **`@waffo/pancake-cli` 本地联调与 Webhook 转发**、Sandbox/Production 环境隔离、RSA-SHA256 非对称请求签名、Checkout 与订阅计费接入，以及 Webhook 公钥验签与幂等响应。

## 何时激活

* **CLI 登录与本地 Webhook 转发**：安装并登录 `@waffo/pancake-cli` (`pancake login`)，通过 `pancake listen --store-id STO_xxx --forward-to` 将测试事件实时转发到本地服务
* **快速初始化与平台迁移**：运行官方交互式集成向导 (`npx @waffo/waffo-integrate`)、从 Stripe/Creem 迁移商品定价 (`npx @waffo/pancake-migrate`)，或接入 `@waffo/pancake-ts` / Go / Next.js SDK
* **商品目录与优惠券管理**：通过 `pancake` CLI 查询商品、管理定价层级或生成折扣优惠券
* **凭据与环境变量配置**：配置 `WAFFO_MERCHANT_ID` (`MER_...`)、`WAFFO_PRIVATE_KEY` (PEM 格式 `\n` 转义) 与 `WAFFO_PUBLIC_KEY`
* **结账与订阅集成**：创建一次性买断或周期订阅订单（获取 `orderAction.webUrl` / `deeplinkUrl` 跳转收银台）
* **Webhook 回调与验签**：配置 `notifyUrl` / `refundNotifyUrl` / `chargebackNotifyUrl`，校验 `X-SIGNATURE` / `X-Waffo-Signature` 并返回 `{"message": "success"}`
* **用户触发语**：“安装并登录 pancake cli”、“用 pancake listen 转发本地 Webhook”、“接入 Waffo Pancake 支付”、“配置 Waffo 环境变量/私钥”、“调试 Waffo Webhook 签名”、“用 Waffo 创建订阅/结账链接”

---

## 凭据获取与工具要求

### 1. 控制台与文档入口
* **商户控制台与 API Key 生成**：`https://pancake.waffo.ai/` → **API & Development**
* **官方文档索引**：`https://waffo.com/docs/llms.txt`（主站：`https://waffo.com`）

### 2. 官方 CLI、集成向导与 SDK
```bash
# 1. 全局安装官方 Pancake CLI 并登录（推荐优先使用浏览器 OAuth 登录）
npm i -g @waffo/pancake-cli@next && pancake login

# 2. 无头/CI 环境使用 API Key 隐藏输入登录
pancake login --key-login

# 3. 本地转发测试 Webhook 事件（无需手动配内网穿透）
pancake listen --store-id STO_xxx --forward-to http://localhost:3000/api/webhooks/waffo-local

# 4. 运行官方交互式集成向导（支持 Node.js / Go / Python / Java / PHP）
npx @waffo/waffo-integrate

# 5. 从 Stripe / Creem 迁移商品与价格到 Waffo
npx @waffo/pancake-migrate

# 6. TypeScript / Node.js 项目安装官方 SDK
npm install @waffo/pancake-ts
```

* `pancake` CLI 还支持商品目录查询、定价管理、折扣优惠券生成等操作（JSON 输出对脚本和 Agent 友好，可通过 `pancake --help` 查看完整子命令）。
* 其他官方 SDK 仓库：`waffo-com/waffo-pancake-sdk-go`、`waffo-com/waffo-pancake-sdk-nextjs`。

### 3. 环境变量与密钥规范
Waffo 采用 **RSA 非对称密钥** 体系，且 **Sandbox（测试）** 与 **Production（生产）** 密钥必须在控制台分开生成：

```dotenv
# 商户 ID（通常以 MER_ 开头）
WAFFO_MERCHANT_ID=MER_your_merchant_id

# 商户 RSA 私钥（用于请求签名；单行环境变量需保留 \n 转义）
WAFFO_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"

# Waffo 平台公钥（用于验证 Webhook 回调签名）
WAFFO_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"
```

> **安全红线**：`WAFFO_PRIVATE_KEY` 严禁硬编码或提交到 Git 仓库，也不要在聊天对话中粘贴真实私钥原文。

---

## 认证签名与支付流程

### 1. 服务端请求签名机制
直接调用 REST API（如 `/api/v1/order/create`）时，需使用 `WAFFO_PRIVATE_KEY` 对请求做 **RSA-SHA256** 签名，并在请求头携带：
* `X-Merchant-Id`：商户 ID
* `X-Timestamp`：请求时间戳
* `X-Signature`：基于私钥生成的签名

*(推荐直接使用 `@waffo/pancake-ts` 等官方 SDK，自动处理签名拼接与头部注入。)*

### 2. Checkout 与订阅流程
1. **服务端下单**：调用下单/订阅接口，传入商品、金额、币种及回调地址 `notifyUrl`（支持一次性买断与周/月/年周期订阅）。
2. **获取收银台动作 (`orderAction`)**：接口返回 `orderAction`，其中包含网页收银台地址 `webUrl`（或移动端 `deeplinkUrl`）。
3. **前端跳转支付**：引导用户跳转至 `webUrl` 完成全球支付方式（银行卡、Apple Pay、Google Pay 等）结算。
4. **异步确认权益**：**禁止仅凭前端回跳判断支付成功**，必须以服务端 Webhook 通知为准。

---

## Webhook 回调与验签规范

### 1. 回调地址配置
* **支付/订单通知**：可在创建订单/订阅时动态传入 `notifyUrl`，或在控制台全局配置。
* **退款/拒付/绑卡通知**：在控制台分别配置 `refundNotifyUrl`、`chargebackNotifyUrl`、`tokenizationNotifyUrl`。

### 2. 请求结构与验签要求
Waffo 会向你的端点发送 **HTTPS POST** 请求，请求体包含 `eventType`（如 `PAYMENT_NOTIFICATION`）与 `result` 字段：

```json
{
  "eventType": "PAYMENT_NOTIFICATION",
  "result": {
    "orderId": "...",
    "status": "..."
  }
}
```

服务端处理必须满足以下两点：
1. **公钥验签**：使用 `WAFFO_PUBLIC_KEY` 与原始请求体（Raw Body）校验请求头中的 `X-SIGNATURE`（或 `X-Waffo-Signature`）。
2. **标准成功响应**：验签并完成幂等处理后，**必须返回以下 JSON**（HTTP 200），否则 Waffo 会判定投递失败并触发重试：

```json
{
  "message": "success"
}
```

---

## 质量门禁与安全规范

在上线 Waffo Pancake 支付前：

* [ ] **环境完全隔离**：确认 Sandbox 测试密钥与 Production 生产密钥未混用，上线前已使用沙盒测试卡完成支付、退款与订阅全流程验证。
* [ ] **私钥格式完整**：检查环境变量中的 `WAFFO_PRIVATE_KEY` 保留了完整的 PEM 头尾及 `\n` 换行符，避免 RSA 签名解析报错。
* [ ] **Raw Body 验签与幂等**：Webhook 路由必须保留原始请求体进行 `WAFFO_PUBLIC_KEY` 验签，并基于订单/事件 ID 做幂等去重。
* [ ] **标准 ACK 响应**：确认 Webhook 接口在成功处理后返回 `{"message": "success"}`，防止平台持续重试回调。
