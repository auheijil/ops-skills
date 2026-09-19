---
name: creem-ops
description: Creem 跨境支付与 Merchant of Record (MoR) 管理。使用 creem CLI 进行商品与定价创建 (products create/list)、结账收银台生成 (checkouts create)、订阅生命周期管控 (subscriptions cancel/pause/resume/scheduled)、客户与账单门户链接 (customers billing)、交易与退款查询 (transactions list/get)、Webhook 签名验证以及店铺健康监控心跳。当用户需要集成 Creem 支付、管理海外订阅与全球税费合规、生成结账链接或排查订单交易时使用。
origin: ECC
---

# Creem 支付与 MoR 运维

管理 Creem 全球支付与 Merchant of Record (MoR) 全生命周期，重点关注跨境税费合规 (VAT/GST)、商品与周期计费定价、订阅生命周期、Webhook 权限同步与店铺健康监控。

## 何时激活

* **商品与计费配置**：创建一次性买断或周期订阅商品 (`creem products create`)，配置 SaaS 税务类别与计费周期
* **结账与收款会话**：生成收银台结账链接 (`creem checkouts create`)、传递 `referenceId` / 用户元数据、绑定优惠码
* **订阅全生命周期**：管理订阅状态（激活、宽限期退订 `scheduled`、即时取消、暂停与恢复计费）
* **客户服务与账单门户**：根据邮箱查询客户、生成免密自助账单门户链接 (`creem customers billing`)、查看开票信息
* **交易审计与故障排错**：查询交易明细 (`creem transactions list`)、排查 `past_due` 欠费告警、处理退款与拒付
* **Webhook 与权限集成**：配置 Webhook 签名验证、对接 `onGrantAccess` / `onRevokeAccess` 事件流
* **用户触发语**：“配置 Creem 支付”、“创建 Creem 商品”、“生成结账链接”、“取消订阅”、“查询 Creem 交易”、“配置 Creem Webhook”

---

## 工具要求与认证

### 1. 核心 CLI 工具
* 安装与运行：全局 `npm install -g @creem_io/cli`，或直接通过 `npx @creem_io/cli <command>` 运行
* 验证安装：`creem --version`

### 2. 身份登录与环境切换
Creem CLI 会根据 API Key 前缀自动识别并切换测试/生产环境：

| Key 前缀 | 运行环境 | API 基础端点 |
| --- | --- | --- |
| `creem_test_` | Test (沙盒测试) | `https://test-api.creem.io` |
| `creem_` | Live (线上生产) | `https://api.creem.io` |

```bash
# 1. 登录（推荐优先使用测试 Key）
creem login --api-key creem_test_YOUR_KEY_HERE

# 2. 检查当前认证状态与商户信息
creem whoami

# 3. 查看或切换环境配置
creem config show
creem config set environment test
```

> **安全红线**：生产 API Key 严禁提交至代码仓库，本地配置文件存放于 `~/.creem/config.json`。

---

## 商品与定价管理

> **金额单位注意**：Creem 所有金额均以**分 (Cents)** 为单位计算（例如 `$19.99` 写作 `1999`，`$99.00` 写作 `9900`）。

### 1. 创建商品
```bash
# 创建按月订阅的 SaaS 商品（单位：分）
creem products create \
  --name "Pro Plan" \
  --description "Monthly pro subscription with all premium features" \
  --price 1999 \
  --currency USD \
  --billing-type recurring \
  --billing-period every-month \
  --tax-category saas

# 创建一次性买断商品
creem products create \
  --name "Lifetime License" \
  --description "One-time payment for lifetime access" \
  --price 9900 \
  --currency USD \
  --billing-type onetime \
  --tax-category digital-goods-service
```

**参数参考：**
* `--billing-type`: `onetime`（一次性）, `recurring`（循环订阅）
* `--billing-period`: `every-month`（月付）, `every-three-months`（季付）, `every-six-months`（半年付）, `every-year`（年付）
* `--tax-category`: `saas`（软件即服务）, `digital-goods-service`（数字产品）, `ebooks`（电子书）

### 2. 查询与检索商品
```bash
# 列出所有商品（支持 --json 自动化解析）
creem products list --json

# 分页查询
creem products list --page 1 --limit 10

# 获取单个商品详情
creem products get prod_XXXXX --json
```

---

## 结账与收银台 (Checkouts)

```bash
# 1. 快速生成结账会话并指定支付成功跳转页
creem checkouts create \
  --product prod_XXXXX \
  --success-url "https://yourapp.com/dashboard?payment=success" \
  --json

# 2. 查询结账会话状态与支付结果
creem checkouts get chk_XXXXX --json | jq '{status: .status, order_id: .order_id}'
```

*在前端/服务端集成时，务必携带内部用户 ID（`referenceId` / `metadata`），用于 Webhook 回调时精确绑定用户权限。*

---

## 订阅生命周期管理

### 1. 订阅列表与健康筛选
```bash
# 列出所有活跃订阅
creem subscriptions list --status active --json

# 筛查处于欠费/重试中的订阅（重点风控）
creem subscriptions list --status past_due --json

# 筛查已过期的订阅
creem subscriptions list --status expired --json
```

### 2. 变更与退订操作
```bash
# 1. 周期结束时取消（【推荐】客户可继续使用直至当前计费周期结束）
creem subscriptions cancel sub_XXXXX --mode scheduled

# 2. 立即强制取消（即时切断权益）
creem subscriptions cancel sub_XXXXX

# 3. 暂停计费
creem subscriptions pause sub_XXXXX

# 4. 恢复计费
creem subscriptions resume sub_XXXXX
```

**订阅状态清单：** `active`, `trialing`, `paused`, `past_due`, `expired`, `canceled`, `scheduled_cancel`。

---

## 客户与账单门户

```bash
# 1. 根据邮箱查询客户画像
creem customers get --email user@example.com --json

# 2. 根据客户 ID 查询
creem customers get cust_XXXXX --json

# 3. 生成免密客户自助账单门户（用于更新信用卡、下载 Invoice 账单、管理订阅）
creem customers billing cust_XXXXX
```

---

## 交易审计与店铺健康监控

### 1. 交易明细与导出
```bash
# 查询最近 20 笔交易
creem transactions list --limit 20 --json

# 过滤指定商品的交易
creem transactions list --product prod_XXXXX --json

# 查看单笔交易详情（含税费拆分与结算信息）
creem transactions get txn_XXXXX --json
```

### 2. 店铺健康心跳（Heartbeat 巡检）
定时执行以下脚本可快速评估店铺健康度与风险订阅：

```bash
#!/bin/bash
echo "=== Creem Store Health Check ==="
ACTIVE=$(creem subscriptions list --status active --json | jq 'length')
PAST_DUE=$(creem subscriptions list --status past_due --json | jq 'length')
EXPIRED=$(creem subscriptions list --status expired --json | jq 'length')

echo "Active Subscriptions: $ACTIVE"
echo "Past Due (At Risk):   $PAST_DUE"
echo "Expired:              $EXPIRED"

if [ "$PAST_DUE" -gt 0 ]; then
  echo "⚠️ Warning: Found $PAST_DUE subscriptions in past_due status!"
fi
```

---

## Webhook 与业务鉴权对接

在服务端处理 Creem 事件以实现自动化发货与权限开关：

### 核心事件映射与权限处理

| Webhook 事件 | 触发时机 | 业务权限动作 |
| --- | --- | --- |
| `checkout.completed` | 一次性买断支付成功 | 发放终身权益 / 激活 License |
| `subscription.paid` | 首次订阅或续费成功扣款 | **授予/延续会员权益 (`onGrantAccess`)** |
| `subscription.trialing` | 免费试用开启 | 授予试用期权益 |
| `subscription.paused` | 用户/商家主动暂停订阅 | **冻结/收回权益 (`onRevokeAccess`)** |
| `subscription.expired` | 扣款多次失败后宽限期结束 | **永久收回权益 (`onRevokeAccess`)** |
| `subscription.scheduled_cancel` | 用户设置期末退订 | 保持权益生效，标记为即将过期 |
| `refund.created` / `dispute.created` | 发生退款或客户争议拒付 | 冻结对应账户并通知运营 |

### 签名校验标准 (HMAC-SHA256)
```typescript
import * as crypto from 'crypto';

export function verifyCreemSignature(payload: string, signature: string, secret: string): boolean {
  const computed = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(signature));
}
```

---

## 质量门禁与合规安全规范

在上线 Creem 支付或完成配置前：

* [ ] **沙盒先行**：所有支付与 Webhook 链路必须先在 `creem_test_` 环境通过全流程测试，验证成功跳转与权限下发。
* [ ] **金额精度验证**：确认传入 API 的所有金额均为 `分 (Cents)`，避免发生 100 倍金额误差。
* [ ] **退订体验友好**：除非遭遇欺诈，面向用户的退订操作优先采用 `--mode scheduled`（期末生效），避免引起客户投诉。
* [ ] **Webhook 幂等性**：服务端处理 `subscription.paid` 和 `checkout.completed` 必须根据 `evt_id` 或 `order_id` 做幂等去重防重复发货。
* [ ] **合规与 KYC**：上线 Live 真实收款前，确认已在 Creem 控制台 Balances -> Payout Account 完成身份验证。