---
name: vercel-ops
description: Vercel 项目部署、环境配置、域名解析、日志调试与云资源管理。使用 vercel CLI 进行预览/生产部署、环境变量同步 (env pull/add/ls)、本地构建模拟 (dev/build)、实时日志追踪 (logs/inspect)、回滚与别名配置。当用户需要部署到 Vercel、排查线上构建与运行时错误、管理环境变量或配置域名时使用。
origin: ECC
---

# Vercel 操作

管理 Vercel 项目全生命周期，重点关注部署可靠性、环境一致性、构建优化与线上故障排查。

## 何时激活

* 执行项目部署（预览环境 Preview 或生产环境 Production）
* 同步、添加、修改或检查环境变量（`.env.local` 同步与加密配置）
* 关联项目 (`vercel link`) 或切换团队 (`vercel switch`)
* 本地模拟 Vercel 云端构建或 Serverless 运行时 (`vercel dev` / `vercel build`)
* 排查构建失败、函数超时 (504)、500 运行时异常或实时访问日志
* 管理自定义域名、DNS 解析记录、SSL 证书或别名重定向
* 执行生产版本紧急回滚 (`vercel rollback`)
* 用户说“部署到 Vercel”、“拉取环境变量”、“Vercel 构建失败”、“查看线上日志”、“配置 Vercel 域名”

## 工具要求与认证

* 所有 Vercel 操作优先使用官方 **Vercel CLI** (`vercel` 或 `npx vercel`)
* 验证登录状态与当前作用域：
  ```bash
  # 检查当前登录账号与团队
  vercel whoami

  # 登录 Vercel（交互式）
  vercel login

  # 切换团队/工作空间
  vercel switch
  ```

---

## 项目连接与本地开发

### 1. 关联远程项目
在操作环境变量或部署前，确保本地项目与 Vercel 远程项目关联：

```bash
# 交互式连接或自动绑定已有项目
vercel link

# 指定项目与团队非交互式绑定
vercel link --project <project-name> --scope <team-slug> --yes
```

### 2. 本地开发与构建模拟
```bash
# 启动包含 Vercel 运行时环境的本地开发服务器（支持 Edge/Serverless Functions）
vercel dev

# 本地模拟 Vercel 云端生产构建输出（生成 .vercel/output）
vercel build

# 基于本地 build 输出直接进行预打包部署
vercel deploy --prebuilt
```

---

## 部署管理

### 部署策略与工作流

1. **预览部署（Preview）**：用于功能验证、分支测试与 PR 预览。
2. **预打包部署（Prebuilt）**：先在本地或 CI 执行 `vercel build`，验证无误后再推送，节省远程构建资源并提前暴露构建错误。
3. **生产部署（Production）**：仅在预览验证通过且所有测试通过后执行。

```bash
# 1. 触发预览部署（返回 Preview URL）
vercel deploy

# 2. 触发生产部署（部署至生产别名/域名）
vercel deploy --prod

# 3. 传入特定环境变量进行单次构建
vercel deploy --build-env NEXT_PUBLIC_API_URL="https://api.example.com"

# 4. 跳过构建缓存强制全新构建
vercel deploy --force
```

### 部署回滚 (Rollback)
当线上生产环境发生不可逆故障时，立即回退到最近已知健康部署：

```bash
# 交互式选择历史部署进行回滚
vercel rollback

# 快速回滚至指定的部署 ID / URL
vercel rollback <deployment-url-or-id>
```

---

## 环境变量管理

环境变量分为三个环境阶段：`development`（本地开发）、`preview`（分支预览）、`production`（线上生产）。

### 常用管理命令

```bash
# 1. 拉取远程环境变量到本地 .env.local（包含开发和预览配置）
vercel env pull .env.local

# 2. 拉取指定环境（如 production）的配置
vercel env pull .env.production.local --environment=production

# 3. 查看当前配置的所有环境变量清单（不暴露密文）
vercel env ls

# 4. 添加环境变量（支持指定环境：development, preview, production）
# 交互式添加：
vercel env add <KEY_NAME>

# 管道非交互式添加：
echo "my-secret-key-value" | vercel env add SECRET_KEY production

# 5. 删除环境变量
vercel env rm <KEY_NAME> production --yes
```

### 敏感数据规范
* 严禁将包含真实密钥的 `.env.local` 提交至 Git 仓库。
* 新增第三方 API Key 或 DB 凭证后，务必同步配置至生产环境，并提示重新部署生效。

---

## 监控与日志排错

### 1. 实时访问与函数日志追踪
```bash
# 查看指定部署的实时日志流（类似 tail -f）
vercel logs <deployment-url>

# 查看生产环境最近的实时日志
vercel logs --prod

# 筛选特定时间段或仅查看错误日志
vercel logs <deployment-url> --status=error
```

### 2. 部署状态与详情诊断
```bash
# 检查部署元数据、构建用时、函数区域与错误信息
vercel inspect <deployment-url>

# 检查当前项目下的最近部署列表
vercel ls
```

### 常见故障排查表

| 现象 | 可能原因 | 解决步骤 |
| --- | --- | --- |
| **Build Error / Syntax Error** | 依赖缺失、TypeScript 校验失败、Lint 报错 | 本地运行 `pnpm build` 或 `vercel build` 观察完整堆栈并修复代码 |
| **FUNCTION_INVOCATION_TIMEOUT (504)** | Serverless/Edge 函数超过最大执行时长 | 检查外部 API 耗时、优化数据库查询或在 `vercel.json` 调整 `maxDuration` |
| **Missing Env Var / 500** | 线上缺少必需环境变量 | 运行 `vercel env ls` 对比本地配置，补充缺失键后使用 `vercel deploy --prod --force` |
| **404 on Dynamic Routes** | 重定向规则错误或缺少 rewrites | 检查 `vercel.json` 中的 `rewrites` / `redirects` 配置或框架路由规范 |

---

## 域名与别名管理

```bash
# 列出项目关联的所有自定义域名与 SSL 状态
vercel domains ls

# 为当前项目添加自定义域名
vercel domains add example.com

# 检查域名 DNS 配置与验证状态
vercel domains inspect example.com

# 为指定部署手动绑定或更新别名
vercel alias set <deployment-url> api.example.com

# 列出所有别名
vercel alias ls
```

---

## 质量门禁与安全规范

在完成任何 Vercel 部署或配置任务之前：

* [ ] 本地构建验证：已通过本地 `pnpm build` 或 `vercel build`，无类型及语法错误
* [ ] 环境变量完整性：关键业务配置与 Secret 已同步添加至对应目标环境（Preview/Production）
* [ ] 构建缓存与预检：重大版本发布建议排查构建日志，确认无废弃 API 或死链警告
* [ ] 验证部署访问：部署完成后验证 HTTPS 响应状态码及核心 API 端点连通性
* [ ] 回滚预案：生产部署前记录当前稳定版本部署 URL，确保出现异常可秒级回滚