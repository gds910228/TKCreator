# TKCreator - AI 驱动的 TikTok 视频生成平台

**版本**: 1.0.0 | **状态**: ✅ 开发完成，测试通过 | **最后更新**: 2026-02-16

跨境电商 AI 视频广告平台，从内容生成到多渠道分发的新一代 AI 广告平台。

---

## 📋 目录

- [功能特性](#-功能特性)
- [页面列表](#-页面列表)
- [技术栈](#-技术栈)
- [项目结构](#-项目结构)
- [快速开始](#-快速开始)
- [API 文档](#-api-文档)
- [数据库结构](#-数据库结构)
- [核心业务逻辑](#-核心业务逻辑)
- [部署说明](#-部署说明)
- [开发指南](#-开发指南)

---

## ✨ 功能特性

### 核心功能

| 功能 | 描述 | 状态 |
|------|------|------|
| 🎬 视频生成 | 使用 Sora2、Veo3 等 AI 模型生成视频 | ✅ 完成 |
| 🖼️ 图片生成 | 使用 Nano Banana Pro 生成产品图片 | ✅ 完成 |
| 🚀 一键成片 | 选择模板，输入产品信息快速生成 | ✅ 完成 |
| 🔥 爆款复刻 | AI 分析热门视频并复刻风格 | ✅ 完成 |
| 👤 数字人 | 创建和管理 AI 数字人主播 | ✅ 完成 |
| 📱 TikTok 发布 | 直连 TikTok 官方 API 发布 | ✅ 完成 |
| 📊 任务管理 | 查看和管理所有生成任务 | ✅ 完成 |
| 💰 积分系统 | 灵活的积分消费和管理 | ✅ 完成 |

### 特色功能

- **多 AI 模型支持**: Sora2 官方/渠道版、Veo3 Fast/Frames、Nano Banana Pro
- **智能积分计算**: 根据模型、时长、数量自动计算消耗
- **实时任务状态**: 任务进度实时更新，支持取消操作
- **数字人矩阵**: 支持创建多种类型数字人（高级、Sora2、Veo3）
- **素材库管理**: 上传、管理图片/视频/音频素材
- **优秀案例**: 查看平台优质作品和模板

---

## 📄 页面列表

### 前端页面 (共 14 个)

| 页面 | 路由 | 描述 |
|------|------|------|
| Landing Page | `/` | 产品首页，展示功能特性和定价 |
| 登录 | `/login` | 密码登录/验证码登录 |
| 注册 | `/register` | 手机号注册账户 |
| Dashboard | `/dashboard` | 用户工作台，显示任务和快捷入口 |
| 视频生成 | `/generate/video` | AI 视频生成页面 |
| 图片生成 | `/generate/image` | AI 图片生成页面 |
| 一键成片 | `/generate/one-click` | 模板化快速生成 |
| 爆款复刻 | `/generate/viral-clone` | 热门视频复刻 |
| 数字人 | `/digital-humans` | 数字人创建和管理 |
| 素材库 | `/assets` | 素材上传和管理 |
| TikTok 发布 | `/publish` | TikTok 视频发布 |
| 优秀案例 | `/cases` | 平台优质作品展示 |
| 定价 | `/pricing` | 套餐价格页面 |
| 个人中心 | `/profile` | 用户设置和积分管理 |

---

## 🛠️ 技术栈

### 前端 (TKCreator-web)

| 技术 | 版本 | 用途 |
|------|------|------|
| **框架** | Next.js 15 | App Router, SSR/SSG |
| **语言** | TypeScript | 类型安全 |
| **样式** | Tailwind CSS | 原子化 CSS |
| **图标** | Lucide React | 图标库 |
| **状态管理** | Zustand | 轻量状态管理 |
| **HTTP 客户端** | fetch/axios | API 调用 |
| **UI 组件** | Radix UI | 无头组件库 |

### 后端 (TKCreator-api)

| 技术 | 版本 | 用途 |
|------|------|------|
| **框架** | FastAPI | Python Web 框架 |
| **语言** | Python 3.11+ | 后端开发 |
| **数据库** | PostgreSQL | 关系型数据库 |
| **ORM** | Supabase Client | 数据库客户端 |
| **认证** | JWT (python-jose) | Token 认证 |
| **验证** | Pydantic | 数据验证 |

### 基础设施

| 服务 | 用途 |
|------|------|
| Supabase | 数据库 + Auth + 存储 |
| 阿里云短信 | 验证码发送 |
| AWS S3 / 阿里云 OSS | 文件存储 |
| TikTok API | 视频发布 |

---

## 📁 项目结构

```
tiktok/
├── TKCreator-web/                 # Next.js 15 前端项目
│   ├── src/
│   │   ├── app/                   # App Router 页面
│   │   │   ├── (auth)/            # 认证页面组
│   │   │   │   ├── login/
│   │   │   │   └── register/
│   │   │   ├── (dashboard)/       # 工作台页面组
│   │   │   │   ├── dashboard/
│   │   │   │   ├── generate/
│   │   │   │   │   ├── video/
│   │   │   │   │   ├── image/
│   │   │   │   │   ├── one-click/
│   │   │   │   │   └── viral-clone/
│   │   │   │   └── tasks/
│   │   │   ├── profile/
│   │   │   ├── assets/
│   │   │   ├── digital-humans/
│   │   │   ├── publish/
│   │   │   ├── cases/
│   │   │   ├── pricing/
│   │   │   └── page.tsx           # Landing Page
│   │   ├── components/
│   │   │   ├── ui/                # 基础 UI 组件
│   │   │   └── layout/            # 布局组件
│   │   ├── lib/
│   │   │   ├── api/               # API 客户端
│   │   │   └── store.ts           # Zustand 状态
│   │   └── types/
│   │       └── database.ts        # TypeScript 类型
│   ├── package.json
│   ├── tailwind.config.js
│   └── .env.local
│
├── TKCreator-api/                 # FastAPI 后端项目
│   ├── app/
│   │   ├── main.py                # FastAPI 入口
│   │   ├── routers/               # API 路由
│   │   │   ├── auth.py            # 认证
│   │   │   ├── users.py           # 用户
│   │   │   ├── tasks.py           # 任务
│   │   │   ├── assets.py          # 素材
│   │   │   ├── credits.py         # 积分
│   │   │   ├── digital_humans.py  # 数字人
│   │   │   └── tiktok.py          # TikTok
│   │   ├── services/              # 业务逻辑
│   │   ├── schemas/               # Pydantic 模型
│   │   ├── core/                  # 核心功能
│   │   └── config.py              # 配置
│   ├── requirements.txt
│   └── .env
│
├── TKCreator-tasks/               # 异步任务队列
│   └── src/
│       ├── tasks/
│       └── index.ts
│
├── supabase/
│   └── migrations/                # 数据库迁移
│
├── init.sh                        # 启动脚本
├── CLAUDE.md                      # AI 开发宪法
├── ARCHITECTURE.md                # 架构文档
├── TEST_REPORT.md                 # 测试报告
└── NEXT_STEPS.md                  # 下一步计划
```

---

## 🚀 快速开始

### 环境要求

- Node.js 18+
- Python 3.11+
- npm / pnpm
- Git

### 1. 克隆项目

```bash
git clone <repository-url>
cd tiktok
```

### 2. 使用启动脚本（推荐）

```bash
# 启动开发环境
source init.sh
```

脚本会自动：
- 安装前端依赖
- 安装后端依赖
- 启动前端服务 (http://localhost:3001)
- 启动后端服务 (http://localhost:8000)

### 3. 手动启动

#### 启动后端

```bash
cd TKCreator-api

# 创建虚拟环境
python3 -m venv venv
source venv/bin/activate  # Linux/Mac

# 安装依赖
pip install -r requirements.txt

# 启动服务
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### 启动前端

```bash
cd TKCreator-web

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

访问 http://localhost:3001

---

## 🏗️ 整体架构逻辑

### 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         用户界面层                               │
│                    (Next.js 15 App Router)                      │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────────────────┐│
│  │  首页   │  │  工作台  │  │ 生成页面 │  │  用户中心           ││
│  └─────────┘  └─────────┘  └─────────┘  └─────────────────────┘│
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP/REST API
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                         API 网关层                               │
│                      (FastAPI + JWT)                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │ Auth Router │  │ Task Router │  │  User/Asset Routers     │ │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘ │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                         业务逻辑层                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │ Auth Service│  │Task Service │  │ Credit Service          │ │
│  │ - 验证码    │  │ - 任务创建  │  │ - 积分扣除              │ │
│  │ - 注册登录  │  │ - 状态更新  │  │ - 余额查询              │ │
│  │ - JWT 生成   │  │ - AI 调用    │  │ - 交易记录              │ │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘ │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                         数据存储层                               │
│                      (Supabase PostgreSQL)                      │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────────────────┐│
│  │ profiles│  │ credits │  │  tasks  │  │  assets/transactions││
│  └─────────┘  └─────────┘  └─────────┘  └─────────────────────┘│
│                                                                 │
│  + RLS (Row Level Security) 确保数据隔离                        │
│  + PostgreSQL Functions 处理业务逻辑                            │
└─────────────────────────────────────────────────────────────────┘
```

### 核心业务流程

#### 1. 用户注册流程

```
用户输入手机号
    │
    ▼
POST /api/v1/auth/send-code  ──→ 生成 6 位验证码 (内存缓存)
    │                              │
    │                              ▼
    │                         [开发环境] 打印到控制台
    │                         [生产环境] 调用阿里云短信 API
    │
    ▼
用户输入验证码 + 密码
    │
    ▼
POST /api/v1/auth/register
    │
    ├── 验证验证码
    │
    ├── Supabase Auth 创建用户
    │
    ├── 创建 profile 记录
    │
    ├── 初始化积分 (20 积分)
    │
    └── 返回 JWT Token
```

#### 2. 视频生成流程

```
用户填写生成参数 (模型、提示词、时长等)
    │
    ▼
POST /api/v1/tasks
    │
    ├── 计算积分消耗
    │       │
    │       ├── veo3_fast:  4s=5 积分，8s=10 积分，12s=15 积分
    │       ├── sora2_channel: 4s=8 积分，8s=15 积分，12s=20 积分
    │       └── nano_banana_pro: 2 积分/张 (图片)
    │
    ├── 检查积分余额
    │
    ├── 调用 deduct_credits() 扣除积分
    │
    ├── 创建任务记录 (status=pending)
    │
    └── 异步触发 AI 生成
            │
            ├── 更新状态：queued → processing
            │
            ├── 调用 AI 模型 API
            │       │
            │       ├── Sora2 (OpenAI)
            │       ├── Veo3 (Google)
            │       └── Nano Banana Pro
            │
            └── 更新状态：completed/failed
                    │
                    └── 保存输出 URL
```

#### 3. 积分系统

```
积分来源:
├── 注册赠送：20 积分 (30 天有效)
├── 购买套餐：Starter=900 积分，Pro=4000 积分
└── 活动奖励：推荐奖励、签到等

积分消耗:
├── 视频生成：根据模型和时长计算
├── 图片生成：2 积分/张
└── 数字人：根据类型计算

积分管理:
├── deduct_credits(): 扣除积分 + 记录交易
├── add_credits(): 增加积分 + 记录交易
└── 自动过期处理 (30 天)
```

---

## 📡 API 文档

### 认证相关

| 方法 | 端点 | 描述 | 认证 |
|------|------|------|------|
| POST | `/api/v1/auth/send-code` | 发送短信验证码 | ❌ |
| POST | `/api/v1/auth/register` | 用户注册 | ❌ |
| POST | `/api/v1/auth/login` | 验证码登录 | ❌ |
| POST | `/api/v1/auth/login-password` | 密码登录 | ❌ |
| POST | `/api/v1/auth/refresh` | 刷新 Token | ❌ |
| POST | `/api/v1/auth/logout` | 登出 | ✅ |
| GET | `/api/v1/auth/me` | 获取当前用户 | ✅ |

### 用户相关

| 方法 | 端点 | 描述 | 认证 |
|------|------|------|------|
| GET | `/api/v1/users/me` | 获取用户信息 | ✅ |
| PUT | `/api/v1/users/me` | 更新用户信息 | ✅ |
| GET | `/api/v1/users/me/credits` | 获取积分余额 | ✅ |
| GET | `/api/v1/users/me/credits/transactions` | 积分交易记录 | ✅ |

### 任务相关

| 方法 | 端点 | 描述 | 认证 |
|------|------|------|------|
| POST | `/api/v1/tasks` | 创建生成任务 | ✅ |
| GET | `/api/v1/tasks` | 获取任务列表 | ✅ |
| GET | `/api/v1/tasks/{task_id}` | 获取任务详情 | ✅ |
| GET | `/api/v1/tasks/{task_id}/status` | 获取任务状态 | ✅ |
| DELETE | `/api/v1/tasks/{task_id}` | 取消任务 | ✅ |

### 素材相关

| 方法 | 端点 | 描述 | 认证 |
|------|------|------|------|
| POST | `/api/v1/assets` | 上传素材 | ✅ |
| GET | `/api/v1/assets` | 获取素材列表 | ✅ |
| GET | `/api/v1/assets/{asset_id}` | 获取素材详情 | ✅ |
| DELETE | `/api/v1/assets/{asset_id}` | 删除素材 | ✅ |

### 积分相关

| 方法 | 端点 | 描述 | 认证 |
|------|------|------|------|
| GET | `/api/v1/credits/balance` | 获取积分余额 | ✅ |
| POST | `/api/v1/credits/purchase` | 购买积分 | ✅ |
| GET | `/api/v1/credits/transactions` | 交易记录 | ✅ |

### 数字人相关

| 方法 | 端点 | 描述 | 认证 |
|------|------|------|------|
| POST | `/api/v1/digital-humans` | 创建数字人 | ✅ |
| GET | `/api/v1/digital-humans` | 获取数字人列表 | ✅ |
| PUT | `/api/v1/digital-humans/{id}` | 更新数字人 | ✅ |
| DELETE | `/api/v1/digital-humans/{id}` | 删除数字人 | ✅ |

### TikTok 相关

| 方法 | 端点 | 描述 | 认证 |
|------|------|------|------|
| GET | `/api/v1/tiktok/connect` | 连接 TikTok | ✅ |
| GET | `/api/v1/tiktok/callback` | OAuth 回调 | ✅ |
| POST | `/api/v1/tiktok/publish` | 发布视频 | ✅ |
| GET | `/api/v1/tiktok/accounts` | 获取绑定账号 | ✅ |

---

## 💾 数据库结构

### 数据库迁移 SQL

在 Supabase SQL Editor 中执行以下 SQL 创建表结构：

```sql
-- 启用扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 创建枚举类型
CREATE TYPE plan_type AS ENUM ('free', 'starter', 'pro', 'enterprise');
CREATE TYPE credit_transaction_type AS ENUM ('purchase', 'usage', 'bonus', 'refund', 'expire', 'admin_adjust');
CREATE TYPE asset_type AS ENUM ('image', 'video', 'audio', 'document');

-- 用户资料表
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    phone TEXT UNIQUE,
    email TEXT,
    username TEXT,
    avatar_url TEXT,
    plan_type plan_type DEFAULT 'free',
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 积分表
CREATE TABLE credits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
    balance INTEGER DEFAULT 0,
    total_earned INTEGER DEFAULT 0,
    total_used INTEGER DEFAULT 0,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 积分交易记录
CREATE TABLE credit_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    balance_after INTEGER NOT NULL,
    type credit_transaction_type NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 视频任务表
CREATE TABLE video_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    task_type TEXT NOT NULL,
    model TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    input_params JSONB NOT NULL,
    output_urls TEXT[],
    thumbnail_urls TEXT[],
    credits_cost INTEGER NOT NULL,
    progress INTEGER DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

-- 资产表
CREATE TABLE assets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    type asset_type NOT NULL,
    name TEXT,
    file_url TEXT NOT NULL,
    thumbnail_url TEXT,
    file_size INTEGER,
    width INTEGER,
    height INTEGER,
    duration FLOAT,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 数字人表
CREATE TABLE digital_humans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    avatar_url TEXT,
    voice_id TEXT,
    voice_settings JSONB,
    appearance_settings JSONB,
    status TEXT DEFAULT 'pending',
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_profiles_phone ON profiles(phone);
CREATE INDEX idx_credits_user_id ON credits(user_id);
CREATE INDEX idx_video_tasks_user_id ON video_tasks(user_id);
CREATE INDEX idx_video_tasks_status ON video_tasks(status);
CREATE INDEX idx_assets_user_id ON assets(user_id);

-- 启用 RLS (行级安全)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE digital_humans ENABLE ROW LEVEL SECURITY;

-- RLS 策略 - 用户只能访问自己的数据
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can view own credits" ON credits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view own transactions" ON credit_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view own tasks" ON video_tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view own assets" ON assets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view own digital humans" ON digital_humans FOR SELECT USING (auth.uid() = user_id);

-- 新用户自动创建积分记录 (自动赠送 20 积分)
INSERT INTO credits (user_id, balance, total_earned)
SELECT id, 20, 20 FROM profiles WHERE id NOT IN (SELECT user_id FROM credits);

-- 积分扣除函数
CREATE OR REPLACE FUNCTION deduct_credits(
    p_user_id UUID,
    p_amount INTEGER,
    p_description TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_current_balance INTEGER;
BEGIN
    SELECT balance INTO v_current_balance FROM credits WHERE user_id = p_user_id;

    IF v_current_balance < p_amount THEN
        RAISE EXCEPTION 'Insufficient credits: has %, needs %', v_current_balance, p_amount;
    END IF;

    UPDATE credits
    SET balance = balance - p_amount,
        total_used = total_used + p_amount,
        updated_at = NOW()
    WHERE user_id = p_user_id;

    INSERT INTO credit_transactions (user_id, amount, balance_after, type, description)
    SELECT p_user_id, -p_amount, balance, 'usage', COALESCE(p_description, 'Credit deduction')
    FROM credits WHERE user_id = p_user_id;

    RETURN TRUE;
END;
$$;

-- 积分增加函数
CREATE OR REPLACE FUNCTION add_credits(
    p_user_id UUID,
    p_amount INTEGER,
    p_type TEXT DEFAULT 'bonus',
    p_description TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO credits (user_id, balance, total_earned)
    VALUES (p_user_id, p_amount, p_amount)
    ON CONFLICT (user_id)
    DO UPDATE SET
        balance = credits.balance + p_amount,
        total_earned = credits.total_earned + p_amount,
        updated_at = NOW();

    INSERT INTO credit_transactions (user_id, amount, balance_after, type, description)
    SELECT p_user_id, p_amount, balance, p_type, COALESCE(p_description, 'Credit added')
    FROM credits WHERE user_id = p_user_id;

    RETURN TRUE;
END;
$$;
```

### 核心表说明

| 表名 | 描述 | 主要字段 |
|------|------|----------|
| `profiles` | 用户资料 | id, phone, email, username, avatar_url, plan_type |
| `credits` | 积分余额 | user_id, balance, total_earned, total_used |
| `credit_transactions` | 积分交易 | user_id, amount, type, description |
| `video_tasks` | 视频任务 | user_id, task_type, model, status, output_urls |
| `assets` | 素材库 | user_id, type, file_url, thumbnail_url |
| `digital_humans` | 数字人 | user_id, name, type, avatar_url, voice_id |
| `tiktok_accounts` | TikTok 账号 | user_id, platform_id, access_token, status |
| `orders` | 订单 | user_id, amount, status, payment_method |

### 积分消耗参考

| 模型 | 4 秒 | 8 秒 | 12 秒 |
|------|------|------|-------|
| Veo3 Fast | 5 | 10 | 15 |
| Veo3 Frames | 8 | 15 | 22 |
| Sora2 渠道版 | 8 | 15 | 20 |
| Sora2 官方版 | 15 | 28 | 40 |
| Nano Banana Pro | - | - | 2 积分/张 |

---

## 🔧 核心业务逻辑

### 用户注册流程

```
用户输入手机号 → 发送验证码 → 填写密码 → 创建账户
                                           │
                                           ▼
                                    JWT Token → Dashboard
```

### 视频生成流程

```
选择模型 → 输入提示词 → 选择配置 → 计算积分 → 扣除积分
                                                    │
                                                    ▼
                                             创建任务 (pending)
                                                    │
                                                    ▼
                                            异步处理 (processing)
                                                    │
                                                    ▼
                                             完成 (completed)
```

### 积分系统总览

```
积分来源:
├── 注册赠送：20 积分 (30 天有效)
├── 购买套餐：Starter ¥29/900 积分，Pro ¥109/4000 积分
└── 活动奖励：推荐、签到等

积分消耗:
├── 视频生成：5-40 积分 (根据模型和时长)
├── 图片生成：2 积分/张
└── 数字人：根据类型 10-50 积分
```

---

### 数据流向说明

```
┌──────────┐      HTTP Request       ┌──────────┐
│  浏览器  │ ───────────────────────→ │  FastAPI │
│ (前端)   │                          │  (后端)  │
│          │ ← ────────────────────── │          │
└──────────┘       JSON Response     └────┬─────┘
                                          │
                                          │ SQL Query
                                          ▼
                                   ┌──────────────┐
                                   │   Supabase   │
                                   │ (PostgreSQL) │
                                   │              │
                                   │ - profiles   │
                                   │ - credits    │
                                   │ - tasks      │
                                   │ - assets     │
                                   └──────────────┘
```

### 完整用户注册流程 (13 步)

```
1. 用户访问 /register 页面
         │
         ▼
2. 输入手机号 (+86) → 点击"获取验证码"
         │
         ▼
3. 前端调用 POST /api/v1/auth/send-code
         │
         ▼
4. 后端生成 6 位验证码 → 存储到内存缓存
         │
         ▼
5. [开发环境] 打印到后端日志
   [生产环境] 调用阿里云短信 API 发送
         │
         ▼
6. 用户输入验证码 + 密码 → 点击"注册"
         │
         ▼
7. 前端调用 POST /api/v1/auth/register
         │
         ▼
8. 后端验证验证码是否正确
         │
         ▼
9. 调用 Supabase Auth 创建用户 → 返回 user_id
         │
         ▼
10. 在 profiles 表创建记录
         │
         ▼
11. 在 credits 表初始化 20 积分
         │
         ▼
12. 生成 JWT Token (access_token + refresh_token)
         │
         ▼
13. 返回 Token → 前端存储到 localStorage → 跳转到 Dashboard
```

### 完整视频生成流程 (17 步)

```
1. 用户访问 /generate/video 页面
         │
         ▼
2. 选择模型 (如 Veo3 Fast)、输入提示词、选择时长
         │
         ▼
3. 前端实时计算显示预计消耗积分
         │
         ▼
4. 点击"生成"按钮
         │
         ▼
5. 前端调用 POST /api/v1/tasks
   Body: { model: "veo3_fast", prompt: "...", duration: 8, ... }
         │
         ▼
6. 后端验证用户积分是否足够
         │
         ▼
7. 调用数据库函数 deduct_credits() 扣除积分
         │
         ▼
8. 在 video_tasks 表创建记录 (status='pending')
         │
         ▼
9. 异步触发 AI 生成任务
         │
         ▼
10. 任务状态更新：pending → queued → processing
         │
         ▼
11. 调用 AI 模型 API (如 Sora2/Veo3)
         │
         ▼
12. 等待 AI 生成完成 (可能几分钟)
         │
         ▼
13. 获取生成的视频 URL
         │
         ▼
14. 更新任务状态：processing → completed
         │
         ▼
15. 保存 output_urls 到数据库
         │
         ▼
16. 前端轮询 /api/v1/tasks/{id}/status 获取最新状态
         │
         ▼
17. 显示"生成完成" → 用户可下载/预览视频
```

### 积分扣除详细流程

```
用户发起视频生成请求
         │
         ▼
┌────────────────────────────────────────┐
│   PostgreSQL 数据库函数执行            │
│                                        │
│  1. SELECT balance FROM credits        │
│     WHERE user_id = ?                  │
│                                        │
│  2. IF balance < cost THEN             │
│       RAISE EXCEPTION                  │
│                                        │
│  3. UPDATE credits                     │
│     SET balance = balance - cost       │
│     WHERE user_id = ?                  │
│                                        │
│  4. INSERT INTO credit_transactions    │
│     (user_id, amount, type, ...)       │
│     VALUES (?, -cost, 'usage', ...)    │
│                                        │
│  5. RETURN TRUE                        │
└────────────────────────────────────────┘
         │
         ▼
积分扣除成功 → 继续创建任务
         │
         ▼
积分不足 → 返回 402 错误 → 前端提示购买积分
```

---

## 🚢 部署说明

### 生产环境配置

1. **环境变量**
   ```bash
   # .env
   DEBUG=false
   JWT_SECRET=<强随机密钥>
   CORS_ORIGINS=https://yourdomain.com
   ```

2. **数据库**
   - 使用生产 Supabase 项目
   - 启用数据库备份
   - 配置连接池

3. **外部服务**
   - 阿里云短信（真实验证码）
   - AI 模型 API（Sora2/Veo3）
   - 对象存储（S3/OSS）

### Docker 部署

```bash
# 后端
cd TKCreator-api
docker build -t tkcreator-api .
docker run -p 8000:8000 --env-file .env tkcreator-api

# 前端
cd TKCreator-web
docker build -t tkcreator-web .
docker run -p 3000:3000 tkcreator-web
```

---

## 📖 开发指南

### 添加新 API 端点

1. 在 `app/schemas/` 定义请求/响应模型
2. 在 `app/routers/` 创建路由文件
3. 在 `app/services/` 实现业务逻辑
4. 在 `app/main.py` 注册路由

### 添加新前端页面

1. 在 `src/app/` 创建页面目录和 `page.tsx`
2. 在 `src/components/` 添加组件
3. 在 `src/lib/api/` 添加 API 调用函数
4. 更新 `sidebar.tsx` 添加导航

### 代码规范

- **TypeScript**: 严格模式，避免 `any`
- **命名**: 组件 PascalCase，函数 camelCase，文件 kebab-case
- **样式**: 优先 Tailwind，使用 CSS Variables

---

## 📊 项目状态

### 测试状态 (2026-02-16)

| 模块 | 状态 | 备注 |
|------|------|------|
| 用户认证 | ✅ 通过 | 注册/登录正常 |
| 前端页面 | ✅ 通过 | 14 个页面正常加载 |
| 后端 API | ✅ 通过 | 所有端点响应正常 |
| 数据库 | ✅ 通过 | Supabase 连接正常 |
| 积分系统 | ✅ 通过 | 余额计算正常 |
| CORS 配置 | ✅ 通过 | 跨域请求正常 |

### 待配置服务

- ⏳ 短信服务（阿里云）- 当前使用 mock 验证码
- ⏳ AI 视频生成 API - 当前返回 mock 数据
- ⏳ 存储服务 - 当前使用临时 URL
- ⏳ TikTok API - 功能已完成，待配置

详细配置步骤请参考 [NEXT_STEPS.md](./NEXT_STEPS.md)

---

## 📄 相关文档

- [ARCHITECTURE.md](./ARCHITECTURE.md) - 系统架构文档
- [CLAUDE.md](./CLAUDE.md) - AI 开发宪法
- [TEST_REPORT.md](./TEST_REPORT.md) - 测试报告
- [NEXT_STEPS.md](./NEXT_STEPS.md) - 下一步计划
- [E2E_TESTING.md](./E2E_TESTING.md) - E2E 测试指南

---

## 📞 联系方式

- 技术支持：support@tkcreator.ai
- 文档：https://docs.tkcreator.ai

---

## 📜 License

MIT License

© 2026 TKCreator. All Rights Reserved.
