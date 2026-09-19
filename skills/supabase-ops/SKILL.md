---
name: supabase-ops
description: Supabase 全栈开发、数据库迁移、Edge Functions、类型生成与云平台管理。使用 supabase CLI 进行本地开发环境启动 (start/stop/status)、Schema 迁移管理 (migration/db diff/db push/reset)、TypeScript 类型自动生成 (gen types)、Edge Functions 开发与部署 (functions serve/deploy)、环境变量与 Secrets 管理 (secrets set/list)、数据种子填充 (seed) 以及远程项目链接 (link)。当用户需要本地开发 Supabase、修改数据库 Schema、部署 Edge 函数、生成数据库类型或管理 Supabase 资源时使用。
origin: ECC
---

# Supabase 操作

管理 Supabase 本地开发生命周期与远程云端资源，重点关注数据库迁移安全性、行级安全策略 (RLS)、TypeScript 类型一致性与 Edge Functions 部署。

## 何时激活

* **本地开发栈管理**：启动/停止本地 Supabase 容器环境 (`supabase start` / `supabase stop` / `supabase status`)
* **数据库 Schema 变更与迁移**：创建迁移文件、对比本地/远程 Schema 差异 (`supabase db diff`)、推送迁移 (`supabase db push`)、重置本地库 (`supabase db reset`)
* **类型生成 (Typegen)**：从数据库 Schema 自动生成前端/后端强类型 TypeScript 定义 (`supabase gen types typescript`)
* **Edge Functions 边缘函数**：新建、本地模拟运行、调试与部署 Deno 边缘函数 (`supabase functions serve` / `deploy`)
* **远程项目绑定与配置**：关联远程 Supabase 项目 (`supabase link`)、管理远程 Secrets (`supabase secrets set`)
* **数据种子与测试**：执行 SQL 种子数据填充 (`supabase/seed.sql`)、运行 pgTAP 单元测试 (`supabase test db`)
* **用户触发语**：“启动本地 Supabase”、“生成 Supabase 类型”、“执行数据库迁移”、“部署 Supabase Edge 函数”、“拉取远程数据库 Schema”

---

## 工具要求与认证

* 运行方式：优先使用全局 `supabase` 或项目本地 `npx supabase` / `pnpm supabase`
* 依赖环境：本地运行依赖 **Docker** 或兼容容器引擎 (Docker Desktop, OrbStack, Podman, Rancher)
* 登录与项目关联：
  ```bash
  # 1. 登录 Supabase 账号（使用个人访问令牌 Personal Access Token）
  supabase login

  # 2. 关联远程云端项目 (获取 Project Ref)
  supabase link --project-ref <your-project-ref>

  # 3. 检查当前本地与远程项目连接状态
  supabase projects list
  ```

---

## 本地开发环境管理

### 1. 项目初始化与启动
```bash
# 初始化当前目录为 Supabase 项目（生成 supabase/ 目录与 config.toml）
supabase init

# 启动本地完整 Supabase 堆栈（Postgres, Auth, Storage, Studio, Inbucket 邮件调试）
supabase start

# 查看本地服务运行状态、API 端口、服务密钥 (anon_key, service_role_key)
supabase status

# 停止本地容器（保留数据卷）
supabase stop

# 彻底重置并清理本地数据容器
supabase stop --no-backup
```

---

## 数据库与迁移工作流

数据库变更遵循**声明式**或**迁移驱动（Migration-Driven）**最佳实践。

### 1. 差异生成与新建迁移
```bash
# 1. 在本地 Studio 或 SQL 编辑器修改后，自动生成差异迁移文件
supabase db diff -f add_users_profile

# 2. 手动创建空的迁移 SQL 文件
supabase migration new create_orders_table

# 3. 查看本地待应用的迁移列表与远程同步状态
supabase migration list
```

### 2. 迁移应用与本地重置
```bash
# 重置本地数据库（重新执行 supabase/migrations 下的所有迁移文件，并重新加载 seed.sql）
supabase db reset

# 检查本地 SQL 语法与潜在风险（如缺少 RLS 警告）
supabase db lint
```

### 3. 推送至远程生产/预发布环境
```bash
# 将本地未应用的迁移文件安全推送至已链接的远程数据库
supabase db push

# 从远程数据库反向拉取 Schema 变更到本地迁移文件
supabase db pull
```

---

## TypeScript 类型生成

保持应用代码与数据库表结构强类型同步：

```bash
# 1. 从本地开发数据库生成 TypeScript 类型
supabase gen types typescript --local > types/supabase.ts

# 2. 从已链接的远程项目生成 TypeScript 类型
supabase gen types typescript --linked > types/supabase.ts

# 3. 指定生成特定 Schema（默认 public）
supabase gen types typescript --local --schema public,auth > types/supabase.ts
```

*典型应用示例 (`types/supabase.ts`)*:
```typescript
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/supabase';

export const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
```

---

## Edge Functions 边缘函数

Supabase Edge Functions 基于 Deno 运行时构建，具备低延迟与全球分布式部署能力。

### 1. 创建与本地调试
```bash
# 创建新的边缘函数（生成 supabase/functions/<function-name>/index.ts）
supabase functions new send-welcome-email

# 本地启动函数服务（支持热重载，自动加载本地 .env 配置）
supabase functions serve --env-file ./supabase/.env.local

# 单独调试指定函数并禁用 JWT 鉴权验证
supabase functions serve send-welcome-email --no-verify-jwt
```

### 2. 部署与远程管理
```bash
# 部署单个边缘函数到已链接的远程项目
supabase functions deploy send-welcome-email

# 部署所有函数并附带特定环境变量
supabase functions deploy --no-verify-jwt

# 列出远程所有运行中的边缘函数
supabase functions list

# 下载远程函数代码到本地
supabase functions download <function-name>
```

---

## 环境变量与 Secrets 管理

```bash
# 1. 查看远程项目配置的所有 Secrets
supabase secrets list

# 2. 为远程 Edge Functions 设置环境变量/密钥
supabase secrets set STRIPE_SECRET_KEY="sk_live_..." RESEND_API_KEY="re_..."

# 3. 批量从本地 .env 文件同步 Secrets 到远程
supabase secrets set --env-file ./supabase/.env.production

# 4. 删除指定的 Secret
supabase secrets unset STRIPE_SECRET_KEY
```

---

## 数据库分支与 CI/CD 自动化

```bash
# 1. 创建 Git 预览分支对应的数据库分支 (Database Branch)
supabase branches create feature-auth

# 2. 列出所有活跃的数据库预览分支
supabase branches list

# 3. 运行本地数据库单元测试 (pgTAP)
supabase test db
```

---

## 质量门禁与安全规范

在推送迁移或交付 Supabase 配置前：

* [ ] **RLS（行级安全）强制检查**：所有新建公开数据表必须显式 `ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;` 并创建对应 Policies，运行 `supabase db lint` 确认无泄露。
* [ ] **类型一致性**：每次修改 Schema 并执行迁移后，必须重新运行 `supabase gen types typescript` 确保前端/后端代码编译通过。
* [ ] **破坏性变更防范**：严禁在生产迁移中直接执行未经过验证的 `DROP COLUMN` 或 `DROP TABLE`；重命名列应使用多阶段迁移。
* [ ] **Key 权限隔离**：前端 Web 应用严禁暴露 `service_role_key`，仅允许使用 `anon_key` 并配合 RLS。
* [ ] **种子数据可重现**：确保 `supabase/seed.sql` 能够被 `supabase db reset` 顺畅加载，保证团队新成员一键初始化。