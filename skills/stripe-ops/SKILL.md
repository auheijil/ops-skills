---
name: stripe-ops
description: Stripe 支付集成、Webhook 本地联调与 API 资源运维。使用 stripe CLI 进行身份认证 (stripe login)、本地 Webhook 事件转发与签名调试 (stripe listen)、模拟触发测试事件 (stripe trigger)、实时 API 请求日志流追踪 (stripe logs tail)、多步骤测试数据编排 (stripe fixtures) 以及商品、定价、客户、订阅、PaymentIntent 与退款等核心资源管理。当用户需要调试 Stripe Webhook、模拟支付与订阅事件、排查 Stripe API 错误、初始化测试数据或通过 CLI 管理 Stripe 资源时使用。
origin: ECC
---

# Stripe 支付与 CLI 运维

管理 Stripe 支付开发、本地 Webhook 调试、API 实时日志排查与测试/生产资源全生命周期。重点关注本地事件转发可靠性、Webhook 签名与幂等校验、测试数据编排 (Fixtures) 以及 Test / Live 环境隔离。

## 何时激活

* **Webhook 本地联调**：将 Stripe 测试事件实时转发到本地服务 (`stripe listen --forward-to`)，获取本地签名密钥 (`whsec_...`)
* **支付与订阅事件模拟**：触发特定测试事件 (`stripe trigger payment_intent.succeeded` / `checkout.session.completed` / `customer.subscription.updated`) 验证业务回调链路
* **API 实时日志与排错**：终端流式查看实时 API 请求与错误堆栈 (`stripe logs tail`)，按状态码、HTTP 方法或路径过滤
* **测试数据与场景编排**：通过 JSON Fixtures 批量创建关联的 Customer、Product、Price 与 Subscription (`stripe fixtures`)
* **Stripe 资源直接操作**：通过 CLI 创建或查询 `products`、`prices`、`customers`、`subscriptions`、`payment_intents`、`refunds`、`events`
* **多项目与环境切换**：通过 `--project-name` 管理多账号配置，使用 `--live` 显式区分生产操作
* **用户触发语**：“本地调试 Stripe Webhook”、“用 stripe cli 触发支付事件”、“查看 Stripe 实时日志”、“通过 Stripe CLI 创建商品/价格/订阅”、“用 fixtures 初始化 Stripe 测试数据”

---

## 工具要求与认证

### 1. 核心 CLI 工具
* **`stripe`**：Stripe 官方开发者 CLI（macOS 可用 `brew install stripe/stripe-cli/stripe`，Windows 可用 `scoop install stripe` 或下载官方 Release 二进制）
* 验证安装与版本：`stripe --version`

### 2. 身份登录、多项目与环境隔离
Stripe CLI 默认在 **Test 模式（沙盒）** 下运行，本地配置文件通常保存于 `~/.config/stripe/config.toml`。

```bash
# 1. 浏览器 OAuth 交互式登录（有效期默认 90 天）
stripe login

# 2. 为不同项目/账号隔离配置 Profile
stripe login --project-name my-saas

# 3. 执行命令时指定项目或临时覆盖 API Key
stripe customers list --project-name my-saas
stripe customers list --api-key sk_test_YOUR_KEY_HERE

# 4. 显式切换到 Live 生产模式执行只读/管理命令（谨慎使用）
stripe products list --live
```

> **安全红线**：`sk_live_` 生产密钥与 `.env` 中的 `whsec_` 严禁提交至代码仓库；非必要不在 CLI 中使用 `--live` 执行写操作。

---

## Webhook 本地调试与事件触发

无需部署到公网或配置内网穿透，即可在本地完整验证 Stripe Webhook 接收与签名校验逻辑。

### 1. 实时转发事件到本地服务 (`stripe listen`)
```bash
# 1. 将所有测试事件转发到本地接口（终端会输出临时签名密钥 whsec_...）
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# 2. 仅监听指定事件，减少无关噪音
stripe listen \
  --events payment_intent.succeeded,checkout.session.completed,customer.subscription.updated,customer.subscription.deleted \
  --forward-to localhost:3000/api/webhooks/stripe

# 3. 仅打印当前环境使用的 Webhook Signing Secret（方便写入 .env.local）
stripe listen --print-secret

# 4. 自动加载 Dashboard 中已配置的 Webhook 端点规则
stripe listen --load-from-webhooks-api --forward-to localhost:3000/api/webhooks/stripe
```

### 2. 模拟触发测试事件 (`stripe trigger`)
在另一个终端执行 `trigger`，会自动生成测试对象并向 `stripe listen` 推送事件（包含关联子事件）：

```bash
# 1. 模拟一次性支付成功
stripe trigger payment_intent.succeeded

# 2. 模拟 Checkout 结账完成
stripe trigger checkout.session.completed

# 3. 模拟订阅创建、续费或发票支付失败
stripe trigger customer.subscription.created
stripe trigger invoice.payment_succeeded
stripe trigger invoice.payment_failed

# 4. 重发历史指定事件进行回归调试
stripe events resend evt_1234567890
```

---

## 实时 API 日志追踪 (`stripe logs`)

像 `tail -f` 一样在终端实时监控发往 Stripe API 的请求与响应状态：

```bash
# 1. 实时追踪所有 API 请求日志
stripe logs tail

# 2. 仅过滤错误响应（例如 4xx / 5xx）
stripe logs tail --filter-status-code 400 --filter-status-code 402 --filter-status-code 500

# 3. 按 HTTP 方法或接口路径过滤
stripe logs tail --filter-http-method POST --filter-request-path /v1/checkout/sessions
```

---

## 核心资源管理 (Resources)

所有资源命令均遵循 `stripe <resource> <operation> [flags]` 语法，可通过 `stripe <resource> --help` 查看完整字段。

> **金额单位注意**：Stripe 所有金额均以**最小货币单位（如美元为美分 Cents）**计算（例如 `$19.99` 写作 `1999`，`$20.00` 写作 `2000`；零小数货币如 `jpy` 直接传整数）。

### 1. 商品与定价 (Products & Prices)
```bash
# 1. 创建商品
stripe products create --name="Pro Plan" --description="Monthly SaaS subscription"

# 2. 为商品创建按月循环价格 ($20.00/月)
stripe prices create \
  --product=prod_XXXXX \
  --unit-amount=2000 \
  --currency=usd \
  --recurring[interval]=month

# 3. 列出商品与价格
stripe products list --limit=10
stripe prices list --product=prod_XXXXX
```

### 2. 客户与订阅 (Customers & Subscriptions)
```bash
# 1. 创建客户并附加元数据
stripe customers create \
  --email="user@example.com" \
  --name="Alice" \
  -d "metadata[user_id]=usr_1001"

# 2. 查询客户详情
stripe customers retrieve cus_XXXXX

# 3. 列出活跃订阅或取消订阅
stripe subscriptions list --status=active
stripe subscriptions cancel sub_XXXXX
```

### 3. 支付意图与退款 (PaymentIntents & Refunds)
```bash
# 1. 创建启用自动支付方式的 PaymentIntent ($10.99)
stripe payment_intents create \
  --amount=1099 \
  --currency=usd \
  --automatic-payment-methods[enabled]=true

# 2. 查询 PaymentIntent 状态
stripe payment_intents retrieve pi_XXXXX

# 3. 对指定 PaymentIntent 发起退款
stripe refunds create --payment-intent=pi_XXXXX
```

---

## 编排测试数据 (Fixtures)

使用 `stripe fixtures` 执行声明式 JSON 模板，一键串联创建 Customer、Product、Price、Subscription 等多步依赖资源。可通过 `${name:json_path}` 引用前序步骤的输出结果。

*示例模板 `seed-pro-subscription.json`*:
```json
{
  "_meta": {
    "template_version": 0
  },
  "fixtures": [
    {
      "name": "customer",
      "path": "/v1/customers",
      "method": "post",
      "params": {
        "email": "test-pro@example.com",
        "name": "Test Pro User"
      }
    },
    {
      "name": "product",
      "path": "/v1/products",
      "method": "post",
      "params": {
        "name": "Pro Plan"
      }
    },
    {
      "name": "price",
      "path": "/v1/prices",
      "method": "post",
      "params": {
        "product": "${product:id}",
        "unit_amount": 2000,
        "currency": "usd",
        "recurring": {
          "interval": "month"
        }
      }
    }
  ]
}
```

```bash
# 运行 Fixture 批量初始化测试环境
stripe fixtures ./seed-pro-subscription.json
```

---

## Webhook 签名校验与幂等处理

服务端接收 `stripe listen` 或线上 Webhook 请求时，必须使用原始请求体（Raw Body）与 `Stripe-Signature` 请求头进行签名验证：

```typescript
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function handleStripeWebhook(rawBody: Buffer | string, signature: string) {
  // 1. 必须传入未解析的 rawBody 校验签名
  const event = stripe.webhooks.constructEvent(
    rawBody,
    signature,
    process.env.STRIPE_WEBHOOK_SECRET! // 本地调试时使用 stripe listen 输出的 whsec_...
  );

  // 2. 业务处理前需按 event.id 做幂等去重
  switch (event.type) {
    case 'checkout.session.completed':
      // 开通购买权益
      break;
    case 'invoice.payment_succeeded':
      // 续费/延续订阅周期
      break;
    case 'customer.subscription.deleted':
      // 收回订阅权益
      break;
  }
}
```

---

## 质量门禁与安全规范

在上线 Stripe 支付或交付 Webhook 集成前：

* [ ] **凭据与环境隔离**：`sk_live_`、`rk_live_` 与线上 `whsec_` 严禁提交到版本库；本地测试务必确认未携带 `--live` 标志。
* [ ] **Raw Body 签名校验**：确认 Webhook 路由保留了原始请求体（未被 JSON 中间件提前反序列化），防止 `constructEvent` 验签失败。
* [ ] **事件幂等去重**：服务端必须基于 `event.id` 持久化去重，防止 Stripe 重试投递或 `stripe events resend` 导致重复发货/扣减。
* [ ] **最小货币单位核对**：确认所有传入 `unit_amount` / `amount` 的数值均为最小货币单位（如美分），避免 100 倍金额误差。
* [ ] **全链路事件覆盖**：本地使用 `stripe listen` + `stripe trigger` 完整验证支付成功、续费成功、扣款失败 (`invoice.payment_failed`) 与订阅取消场景。
