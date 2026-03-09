# TKCreator 系统架构文档

## 项目结构

```
tiktok/
├── TKCreator-web/             # Next.js 15 前端
│   ├── src/
│   │   ├── app/               # App Router 页面
│   │   │   ├── (auth)/        # 认证相关页面组
│   │   │   │   ├── login/
│   │   │   │   └── register/
│   │   │   ├── (dashboard)/   # 仪表盘页面组
│   │   │   │   ├── dashboard/
│   │   │   │   └── generate/
│   │   │   │       ├── video/
│   │   │   │       ├── image/
│   │   │   │       └── one-click/
│   │   │   └── page.tsx       # Landing Page
│   │   ├── components/
│   │   │   ├── ui/            # 基础 UI 组件
│   │   │   └── layout/        # 布局组件
│   │   ├── lib/
│   │   │   ├── api/           # API 客户端
│   │   │   │   ├── auth.ts
│   │   │   │   ├── tasks.ts
│   │   │   │   └── credits.ts
│   │   │   └── store.ts       # Zustand 状态管理
│   │   └── types/
│   │       └── database.ts    # TypeScript 类型
│   ├── package.json
│   └── tailwind.config.js
│
├── TKCreator-api/             # FastAPI 后端
│   ├── app/
│   │   ├── main.py            # FastAPI 入口
│   │   ├── routers/           # API 路由
│   │   │   ├── auth.py
│   │   │   ├── tasks.py
│   │   │   ├── users.py
│   │   │   ├── assets.py
│   │   │   ├── credits.py
│   │   │   └── digital_humans.py
│   │   ├── services/          # 业务逻辑
│   │   ├── schemas/           # Pydantic 模型
│   │   ├── core/              # 核心功能
│   │   └── config.py          # 配置管理
│   └── requirements.txt
│
├── TKCreator-tasks/           # 异步任务队列 (Trigger.dev)
│   └── src/
│       └── tasks/
│
├── supabase/                  # 数据库迁移
│   └── migrations/
│
├── feature_list.json          # 任务清单
├── CLAUDE.md                  # AI 开发宪法
├── ARCHITECTURE.md            # 本文档
├── init.sh                    # 启动脚本
└── progress.txt               # 进度日志
```

## 页面路由结构

```
# 公开页面
/                           # Landing Page
/login                      # 登录页
/register                   # 注册页
/pricing                    # 定价页
/terms                      # 服务条款
/policy                     # 隐私政策

# Dashboard (需登录)
/dashboard                  # 工作台首页
/generate/video             # 视频生成
/generate/image             # 图片生成
/generate/one-click         # 一键成片
/generate/viral-clone       # 爆款复刻
/tasks                      # 任务列表
/assets                     # 素材库
/digital-humans             # 数字人管理
/publish/tiktok             # TikTok 发布

# 个人中心
/profile                    # 个人中心
/profile/points             # 积分流水
/profile/orders             # 购买记录
/profile/auth               # 授权管理
```

## API 端点结构

```
/api/v1/auth/
├── POST /send-code         # 发送验证码
├── POST /register          # 注册
├── POST /login             # 验证码登录
├── POST /login-password    # 密码登录
├── POST /refresh           # 刷新 Token
├── POST /logout            # 登出
└── GET  /me                # 获取当前用户

/api/v1/users/
├── GET  /me                # 获取用户信息
├── PUT  /me                # 更新用户信息
├── GET  /me/credits        # 获取积分
└── GET  /me/credits/transactions  # 积分流水

/api/v1/tasks/
├── POST /                  # 创建任务
├── GET  /                  # 任务列表
├── GET  /{id}              # 任务详情
├── GET  /{id}/status       # 任务状态
└── DELETE /{id}            # 取消任务

/api/v1/assets/
├── POST /upload            # 上传素材
├── GET  /                  # 素材列表
└── DELETE /{id}            # 删除素材

/api/v1/digital-humans/
├── POST /                  # 创建数字人
├── GET  /                  # 数字人列表
├── GET  /{id}              # 数字人详情
└── DELETE /{id}            # 删除数字人

/api/v1/credits/
└── GET  /balance           # 积分余额
```

## 数据库表结构

### 核心表
- `profiles` - 用户资料
- `credits` - 积分余额
- `credit_transactions` - 积分流水
- `video_tasks` - 视频生成任务
- `assets` - 素材资源
- `digital_humans` - 数字人

### 关联表
- `tiktok_accounts` - TikTok 账号授权
- `products` - 产品信息
- `publish_tasks` - 发布任务
- `orders` - 订单

## 状态管理

### 前端状态 (Zustand)
```typescript
interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => void;
}
```

### 任务状态
```
pending    -> 等待处理
queued     -> 已入队
processing -> 处理中
completed  -> 已完成
failed     -> 失败
cancelled  -> 已取消
```

## 积分计算规则

| 模型 | 4 秒 | 8 秒 | 12 秒 | 25 秒 |
|------|-----|-----|------|------|
| veo3_fast | 5 | 10 | 15 | 20 |
| veo3_frames | 6 | 12 | 18 | 24 |
| sora2_channel | 8 | 15 | 20 | 30 |
| sora2_official | 10 | 18 | 25 | 35 |
| nano_banana_pro | 2 积分/张 (图片) |

## 设计规范

### 颜色系统
```css
--primary-500: #6366F1;      /* 主色 */
--primary-600: #4F46E5;      /* 主色悬停 */
--background: #0F0F0F;       /* 背景色 */
--surface: #18181B;          /* 卡片背景 */
--surface-hover: #27272A;    /* 悬停背景 */
--border: #3F3F46;           /* 边框 */
--text-primary: #FAFAFA;     /* 主文字 */
--text-secondary: #A1A1AA;   /* 次要文字 */
```

### 间距系统
- xs: 4px
- sm: 8px
- md: 16px
- lg: 24px
- xl: 32px
- 2xl: 48px

## 开发顺序

1. **Phase 1 (MVP)**: 用户系统 + 视频生成 + 任务管理
2. **Phase 2**: 图片生成 + 一键成片 + 爆款复刻
3. **Phase 3**: 数字人 + TikTok 发布
4. **Phase 4**: 支付集成 + 素材管理
