---
name: google-ops
description: Google 生态全栈操作与云资源管理。涵盖 Google Cloud (gcloud CLI)、Firebase (firebase CLI)、OAuth 2.0 凭据 (Auth.js/NextAuth 客户端 ID 与 Secret 获取与配置)、服务账号与 API Key 管理、API 服务启用 (Maps, Gemini, Vision)、Cloud Run/Functions 部署、Cloud Storage 存储桶以及 Cloud Logging 日志调试。当用户需要配置 Google 登录凭据、管理 Google API、部署到 GCP/Firebase 或排查 Google 服务故障时使用。
origin: ECC
---

# Google 操作

全面管理 Google 生态与 Google Cloud Platform (GCP) 资源，重点关注身份认证 (OAuth/Auth.js)、API 凭据管理、无服务器托管、存储与线上监控。

## 何时激活

* **OAuth 认证与凭据获取**：为 NextAuth / Auth.js / Supabase / 移动端获取 `AUTH_GOOGLE_ID` 和 `AUTH_GOOGLE_SECRET`、配置 OAuth 同意屏幕与重定向 URI (`redirect_uris`)
* **服务账号与 API Key**：创建服务账号 (`Service Account`)、下载 JSON 凭据、创建并限制 API Key (如 Gemini API, Google Maps API)
* **API 与服务管理**：启用/停用 Google APIs (如 `oauth2.googleapis.com`, `generativelanguage.googleapis.com`, `maps.googleapis.com`, `aiplatform.googleapis.com`)
* **应用托管与部署**：使用 Cloud Run 部署容器化应用、使用 Firebase Hosting 托管前端网页、管理 Cloud Functions
* **对象存储 (GCS)**：创建和管理 Cloud Storage 存储桶、上传下载资产、配置 CORS 与公共读取权限
* **日志排错与监控**：读取实时运行日志 (`gcloud logging`)、排查 403 权限错误、500 服务故障与配额超限
* **用户触发语**：“获取 Google Client ID / Secret”、“配置 Google 登录”、“启用 Google API”、“部署到 Cloud Run / Firebase”、“创建 GCP 服务账号”

---

## 工具要求与认证

### 1. 核心 CLI 工具
* **Google Cloud SDK (`gcloud`)**：官方核心命令行，管理所有 GCP 资源
* **Firebase CLI (`firebase`)**：管理 Firebase 认证、Hosting 网页托管、Firestore 与 Storage

### 2. 登录与项目切换
```bash
# 登录 Google 账号并授权本地环境
gcloud auth login

# 登录 Application Default Credentials (ADC，供本地开发代码调用)
gcloud auth application-default login

# 查看当前活跃账号与项目
gcloud config list

# 列出所有项目并切换工作项目
gcloud projects list
gcloud config set project <PROJECT_ID>
```

---

## 1. 身份认证与 OAuth 凭据 (Auth.js / NextAuth)

为 Web 应用（如 Next.js / Mkdirs / Remix）一键配置 Google OAuth 登录凭据。

### 核心工作流与凭据提取

```bash
# 1. 确保启用 OAuth 2.0 依赖 API
gcloud services enable oauth2.googleapis.com identitytoolkit.googleapis.com

# 2. 创建 Web 应用 OAuth 2.0 Client 凭据
gcloud alpha oauth-client-credentials create \
  --display-name="Web App Auth Client" \
  --client-type=web \
  --redirect-uris="http://localhost:3000/api/auth/callback/google,https://yourdomain.com/api/auth/callback/google" \
  --format="json"

# 3. 列出当前项目所有 OAuth Client 凭据
gcloud alpha oauth-client-credentials list

# 4. 获取指定 Client 的 ID 和 Secret 并格式化为环境变量
# 输出 AUTH_GOOGLE_ID 与 AUTH_GOOGLE_SECRET
gcloud alpha oauth-client-credentials describe <CLIENT_ID> --format="json"
```

### 快捷写入 `.env.local`
提取凭据后格式化写入项目环境变量：
```bash
AUTH_GOOGLE_ID="xxxxxxxx.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="GOCSPX-xxxxxxxxxxxxxxxx"
```

### 常用控制台直达（未安装 SDK 时的备用入口）
* **凭据管理页面**：`https://console.cloud.google.com/apis/credentials`
* **OAuth 同意屏幕**：`https://console.cloud.google.com/apis/credentials/consent`
* **Auth.js 回调规范**：`http://localhost:3000/api/auth/callback/google` 和 `https://<生产域名>/api/auth/callback/google`

---

## 2. API 服务与 API Key 管理

### 1. 常用 API 服务管理
```bash
# 查询已启用的 API 服务
gcloud services list --enabled

# 快速启用开发常用 API 服务
gcloud services enable \
  generativelanguage.googleapis.com \
  aiplatform.googleapis.com \
  maps.googleapis.com \
  vision.googleapis.com \
  translate.googleapis.com \
  sheets.googleapis.com \
  drive.googleapis.com
```

### 2. 服务账号 (Service Account) 与凭据下载
```bash
# 1. 创建专用服务账号
gcloud iam service-accounts create <SA_NAME> \
  --display-name="App Service Account"

# 2. 为服务账号授予权限角色（如 Storage 读写、Gemini 访问）
gcloud projects add-iam-policy-binding <PROJECT_ID> \
  --member="serviceAccount:<SA_NAME>@<PROJECT_ID>.iam.gserviceaccount.com" \
  --role="roles/storage.objectAdmin"

# 3. 生成并下载服务账号私钥 JSON 文件
gcloud iam service-accounts keys create ./gcp-service-account-key.json \
  --iam-account="<SA_NAME>@<PROJECT_ID>.iam.gserviceaccount.com"
```

### 3. API Key 创建与安全限制
```bash
# 创建通用 API Key
gcloud services api-keys create --display-name="Frontend App Key"

# 查看所有 API Key 列表
gcloud services api-keys list

# 限制 API Key 仅允许调用特定服务（如仅限 Google Maps）
gcloud services api-keys update <KEY_ID> \
  --api-target=service=maps.googleapis.com
```

---

## 3. 应用托管与部署 (Cloud Run / Firebase)

### 1. Cloud Run 容器无服务器部署
```bash
# 从当前代码目录自动构建镜像并部署到 Cloud Run
gcloud run deploy <SERVICE_NAME> \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 3000

# 传入环境变量并部署
gcloud run deploy <SERVICE_NAME> \
  --set-env-vars NODE_ENV=production,DATABASE_URL="postgresql://..."

# 查看运行中的服务详情与访问 URL
gcloud run services describe <SERVICE_NAME> --region us-central1 --format="value(status.url)"
```

### 2. Firebase 静态与全栈托管
```bash
# 登录 Firebase CLI
firebase login

# 初始化当前目录的项目绑定
firebase init hosting

# 部署静态页面或 Next.js 应用到 Firebase Hosting
firebase deploy --only hosting
```

---

## 4. 对象存储 (Cloud Storage)

```bash
# 1. 创建存储桶 (Bucket)
gcloud storage buckets create gs://<BUCKET_NAME> --location=ASIA-EAST1

# 2. 上传文件/文件夹并设置公开读取
gcloud storage cp -r ./public/images gs://<BUCKET_NAME>/images
gcloud storage buckets add-iam-policy-binding gs://<BUCKET_NAME> \
  --member=allUsers --role=roles/storage.objectViewer

# 3. 配置跨域资源共享 (CORS)
gcloud storage buckets update gs://<BUCKET_NAME> --cors-file=cors.json
```

---

## 5. 日志追踪与故障排查

### 1. 实时日志排查
```bash
# 查看 Cloud Run 服务的实时运行日志（包含 stderr 和 stdout）
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=<SERVICE_NAME>" \
  --limit=50 \
  --format="table(timestamp,severity,textPayload)"

# 仅筛选严重错误日志 (ERROR / CRITICAL)
gcloud logging read "severity>=ERROR" --limit=20
```

### 常见故障诊断表

| 现象 | 可能原因 | 解决步骤 |
| --- | --- | --- |
| **403: access_denied / redirect_uri_mismatch** | OAuth 重定向 URI 未完全匹配 | 检查 `redirect-uris` 是否包含完整协议端口路径，与当前页面完全一致 |
| **API not enabled (403)** | 目标 Google API 尚未激活 | 运行 `gcloud services enable <API_NAME>` 启用服务 |
| **Billing not enabled** | 项目未绑定结算账户 | 进入 `https://console.cloud.google.com/billing` 绑定付款方式 |
| **Permission Denied / IAM Error** | 当前账号或服务账号缺少对应 Role | 运行 `gcloud projects add-iam-policy-binding` 授予所需最小权限 |

---

## 质量门禁与安全规范

在交付任何 Google 操作或凭据配置前：

* [ ] **凭据安全**：下载的 Service Account JSON Key 和 `AUTH_GOOGLE_SECRET` 必须加入 `.gitignore`，严禁上传至公共代码仓库。
* [ ] **环境隔离**：生产环境与本地开发使用不同的 OAuth Client ID 或配置不同的重定向 URI，避免本地调试干扰线上用户。
* [ ] **API 范围最小化**：OAuth Consent Screen 仅申请业务必需的 Scope（如 `openid`, `profile`, `email`），避免触发 Google 冗长的人工审核。
* [ ] **API Key 限制**：所有前端暴露的 Google API Key 必须配置 HTTP Referrer（域名限制）或 API 访问限制。