# TKCreator 技术架构图

## 整体架构概览

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         TKCreator Platform                              │
│                    AI-Powered TikTok Video Generation                      │
└─────────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────┐    ┌──────────────────────┐    ┌──────────────────────┐
│                    │    │                    │    │                    │
│   Frontend (Web)   │◄───►│   Backend API       │◄───►│   Third-party APIs  │
│   Next.js 14+      │    │   FastAPI          │    │                    │
│   React 18+        │    │   Python           │    │  • Sora2           │
│   TypeScript       │    │                    │    │  • Veo3            │
│   Tailwind CSS     │    │   Routers:         │    │  • Nano Banana     │
│   shadcn/ui        │    │   • auth           │    │  • TikTok OAuth     │
│                    │    │   • users         │    │  • OpenAI          │
└──────────────────────┘    │   • tasks         │    │                    │
                           │   • assets        │    │                    │
                           │   • credits       │    └──────────────────────┘
                           │   • digital_humans│
                           │   • tiktok        │
                           └──────────────────────┘
                                    │
                                    ▼
                           ┌──────────────────────┐
                           │                    │
                           │   Data & Storage    │
                           │   Supabase         │
                           │   • PostgreSQL      │
                           │   • Storage        │
                           │   • Auth           │
                           │                    │
                           └──────────────────────┘
```

## 详细前端架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     Frontend Architecture                           │
│                    Next.js 14 (App Router)                          │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                         Pages Layer                                 │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Authentication:          Generation:         Management:              │
│  • /login                • /generate/video  • /dashboard            │
│  • /register             • /generate/image  • /assets               │
│                          • /generate/      • /digital-humans      │
│                          • /generate/      • /tasks               │
│                            one-click       • /publish              │
│                          • /generate/                              │
│                            viral-clone    Profile:                │
│                                                 • /profile            │
│  Public Pages:                             • /profile/auth        │
│  • /                              • /profile/credits     │
│  • /pricing                        • /profile/orders     │
│  • /cases                                                      │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      Components Layer                              │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Layout Components:      UI Components:      Business Components:    │
│  • Header                 • Button          • TaskList             │
│  • Sidebar                • Card            • TaskCard             │
│  • Footer                 • Input           • AssetGrid            │
│                          • Select          • VideoPlayer          │
│  Auth Components:         • Textarea        • ImageUpload          │
│  • LoginForm              • Progress        • PromptInput          │
│  • RegisterForm           • Tabs            • DigitalHumanSelector  │
│                          • Badge                                │
│  Forms:                  • Switch                               │
│  • VideoGenerationForm                                          │
│  • ImageGenerationForm                                         │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                      State & Data Layer                           │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                 │
│  State Management:         API Clients:      Types:                │
│  • Zustand/Store          • auth.ts         • database.ts          │
│  • User State            • tasks.ts        • index.ts             │
│  • Auth State            • credits.ts      • api.ts               │
│  • Loading States         • client.ts                              │
│                          • index.ts                              │
│  Utilities:                                                     │
│  • utils.ts                                                      │
│  • constants.ts                                                  │
└─────────────────────────────────────────────────────────────────────────┘
```

## 详细后端架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    Backend Architecture                             │
│                      FastAPI Framework                             │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                      API Layer (Routers)                           │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │
│  │    auth      │  │    users     │  │    tasks     │        │
│  │  • login     │  │  • profile   │  │  • create    │        │
│  │  • register  │  │  • update    │  │  • list      │        │
│  │  • verify    │  │  • delete    │  │  • cancel    │        │
│  └──────────────┘  └──────────────┘  │  • status    │        │
│                                     └──────────────┘        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐        │
│  │   assets     │  │   credits    │  │digital_humans│        │
│  │  • upload    │  │  • balance   │  │  • create    │        │
│  │  • list      │  │  • history   │  │  • list      │        │
│  │  • delete    │  │  • deduct    │  │  • delete    │        │
│  └──────────────┘  └──────────────┘  └──────────────┘        │
│                                                                 │
│  ┌──────────────┐                                               │
│  │   tiktok     │                                               │
│  │  • oauth     │                                               │
│  │  • publish   │                                               │
│  │  • accounts  │                                               │
│  └──────────────┘                                               │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     Business Logic Layer                           │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐                     │
│  │  auth_service     │  │  task_service    │                     │
│  │  • JWT tokens    │  │  • Task CRUD     │                     │
│  │  • Password hash │  │  • Status mgmt   │                     │
│  │  • OAuth flow    │  │  • Queue mgmt    │                     │
│  └──────────────────┘  └──────────────────┘                     │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐                     │
│  │ user_service     │  │ credit_service  │                     │
│  │  • Profile mgmt  │  │  • Balance calc  │                     │
│  │  • User CRUD     │  │  • Transaction   │                     │
│  └──────────────────┘  └──────────────────┘                     │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐                     │
│  │ asset_service    │  │digital_human    │                     │
│  │  • File upload   │  │    service      │                     │
│  │  • Storage mgmt  │  │  • Avatar CRUD  │                     │
│  │  • Image process │  │  • Voice mgmt   │                     │
│  └──────────────────┘  └──────────────────┘                     │
│                                                                 │
│  ┌──────────────────┐                                           │
│  │ai_generation_   │                                           │
│  │    service      │                                           │
│  │  • Video gen     │                                           │
│  │  • Image gen    │                                           │
│  │  • Prompt opt    │                                           │
│  └──────────────────┘                                           │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Data Access Layer                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐                     │
│  │  Schemas         │  │  Core            │                     │
│  │  • user.py       │  │  • security.py   │                     │
│  │  • task.py       │  │  • exceptions.py │                     │
│  │  • auth.py       │  │  • config.py     │                     │
│  │  • asset.py      │  │  • database.py   │                     │
│  └──────────────────┘  └──────────────────┘                     │
│                                                                 │
│  ┌──────────────────┐                                           │
│  │storage_service  │                                           │
│  │  • Supabase S3  │                                           │
│  │  • File mgmt     │                                           │
│  └──────────────────┘                                           │
└─────────────────────────────────────────────────────────────────────────┘
```

## 数据流架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      Data Flow Architecture                         │
└─────────────────────────────────────────────────────────────────────────┘

用户请求流程:
┌──────────┐    HTTP    ┌──────────┐    Service    ┌──────────┐
│  用户    │───────────►│  前端    │─────────────►│  业务逻辑 │
│ Browser  │            │  Web     │             │  Layer   │
└──────────┘            └──────────┘             └──────────┘
        │                                               │
        │                                               ▼
        │                                          ┌──────────┐
        │                                          │  数据库  │
        │                                          │Supabase  │
        │                                          └──────────┘
        │                                               │
        ▼                                               │
┌──────────┐                                          │
│  渲染    │◄───────────────────────────────────────────────┘
│  UI      │
└──────────┘

AI生成流程:
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ 用户上传 │───►│ 任务创建 │───►│ AI服务   │───►│ 第三方   │
│ 素材    │    │ Queue   │    │ Service │    │ AI API   │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
        │               │               │               │
        │               │               │               ▼
        │               │               │        ┌──────────┐
        │               │               │        │ Sora2    │
        │               │               │        │ Veo3     │
        │               │               │        │ Nano     │
        │               │               │        │ Banana   │
        │               │               │        └──────────┘
        │               │               │               │
        │               │               │◄──────────────┘
        │               │               │
        │               │◄──────────────┘
        │
        ▼
┌──────────┐
│ 状态更新 │
└──────────┘
```

## 技术栈详细说明

### 前端技术栈

```typescript
// 核心框架
Next.js 14+        // React 框架，App Router
React 18+          // UI 库
TypeScript 5+      // 类型安全

// 样式系统
Tailwind CSS      // 原子化 CSS
shadcn/ui        // 组件库基础
Lucide React      // 图标库

// 状态管理
Zustand          // 轻量级状态管理

// 构建工具
Webpack          // 模块打包
PostCSS          // CSS 处理
```

### 后端技术栈

```python
# 核心框架
FastAPI 0.104+   # 高性能 API 框架
Python 3.11+     # 编程语言
Pydantic 2.0+    # 数据验证

# 数据库
Supabase         # PostgreSQL + Realtime
SQLAlchemy       # ORM (可选)

# 认证与安全
PyJWT           # JWT 令牌
passlib         # 密码哈希
python-multipart # 文件上传

# AI 集成
openai          # OpenAI API
# sora2-client   # Sora2 API (待集成)
# veo3-client    # Veo3 API (待集成)

# 任务队列
Celery          # 异步任务队列
Redis           # 缓存和队列

# 部署
Docker          # 容器化
```

### 第三方服务

```
AI 服务:
• Sora2 API        # OpenAI 视频生成
• Veo3 API        # Google 视频生成
• Nano Banana Pro  # 高级视频编辑
• OpenAI GPT      # 文本生成和优化

存储服务:
• Supabase Storage # 文件存储
• PostgreSQL      # 关系数据库
• Redis           # 缓存和队列

认证服务:
• TikTok OAuth    # TikTok 授权
• Supabase Auth   # 用户认证

部署服务:
• GitHub Actions  # CI/CD
• Docker Hub     # 镜像仓库
```

## 部署架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      Deployment Architecture                       │
└─────────────────────────────────────────────────────────────────────────┘

┌──────────────────────┐    ┌──────────────────────┐
│                    │    │                    │
│   Frontend CDN      │    │   Backend API       │
│   Vercel/Netlify   │    │   Docker Container  │
│   Next.js SSR       │    │   FastAPI          │
│                    │    │   Uvicorn/Gunicorn  │
└──────────────────────┘    └──────────────────────┘
        │                            │
        │                            │
        ▼                            ▼
┌──────────────────────┐    ┌──────────────────────┐
│                    │    │                    │
│   Supabase         │    │   Redis Cache      │
│   PostgreSQL       │    │   Session Store    │
│   Storage          │    │   Queue Manager   │
│   Auth Service     │    │                    │
└──────────────────────┘    └──────────────────────┘
        │                            │
        │                            │
        ▼                            ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Third-party APIs                              │
│  • OpenAI Sora2  • Google Veo3  • TikTok  • Nano Banana      │
└─────────────────────────────────────────────────────────────────────────┘
```

## 安全架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      Security Architecture                         │
└─────────────────────────────────────────────────────────────────────────┘

认证层:
┌─────────────────────────────────────────────────────────────────────────┐
│  • JWT Token Authentication                                       │
│  • OAuth 2.0 (TikTok)                                      │
│  • Supabase Auth Integration                                     │
│  • Password Hashing (bcrypt)                                     │
└─────────────────────────────────────────────────────────────────────────┘

API 安全:
┌─────────────────────────────────────────────────────────────────────────┐
│  • CORS Configuration                                          │
│  • Rate Limiting                                              │
│  • Input Validation (Pydantic)                                  │
│  • SQL Injection Protection                                      │
│  • XSS Prevention                                             │
└─────────────────────────────────────────────────────────────────────────┘

数据安全:
┌─────────────────────────────────────────────────────────────────────────┐
│  • Environment Variables                                         │
│  • Encrypted Secrets                                           │
│  • HTTPS Only                                                 │
│  • Secure File Storage                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## 性能优化策略

### 前端优化
- Next.js Server Components
- Code Splitting & Lazy Loading
- Image Optimization (next/image)
- Static Generation (ISR)
- CDN 缓存

### 后端优化
- 数据库连接池
- Redis 缓存热点数据
- 异步任务处理
- API 响应压缩
- 数据库索引优化

### 架构优化
- 微服务拆分 (未来)
- 负载均衡
- 数据库读写分离
- CDN 静态资源分发

## 未来扩展方向

### 短期优化 (1-2个月)
```
1. 集成真实 AI 服务
   • Sora2 API 对接
   • Veo3 API 对接
   • 成本优化和监控

2. 多平台发布
   • TikTok Shop 发布
   • Instagram Reels 发布
   • YouTube Shorts 发布
```

### 中期扩展 (3-6个月)
```
3. 高级功能
   • 产品库管理系统
   • 模板市场和编辑器
   • 数据分析平台

4. 协作功能
   • 工作室系统
   • 团队权限管理
   • 审批流程
```

### 长期规划 (6-12个月)
```
5. AI 智能化
   • A/B 测试自动化
   • 智能推荐系统
   • 热点内容预测

6. 企业级功能
   • 私有化部署
   • 白标定制
   • API 开放平台
```

---

**架构图版本**: v1.0
**最后更新**: 2026-03-06
**维护者**: TKCreator Team
