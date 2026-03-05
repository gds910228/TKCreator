# ***.com 逆向工程调研报告

> 调研日期: 2026-02-11
> 调研目标: 分析 TikTok UGC 视频生成平台的核心功能、视觉设计规范和数据结构

---

## 1. 核心功能列表 (User Stories)

### 1.1 用户认证与账户管理

| 功能模块 | User Story | 优先级 |
|---------|-----------|--------|
| 注册/登录 | 用户可以通过手机号+密码或验证码登录 | P0 |
| 个人中心 | 用户可以查看剩余积分、可用余额、冻结金额 | P0 |
| 订阅管理 | 用户可以查看购买记录、积分流水、支付流水 | P1 |
| 授权管理 | 用户可以管理第三方授权（如 TikTok 账号授权） | P1 |
| 推广计划 | 用户可以参与推广赚取积分 | P2 |

### 1.2 AI 内容生成引擎

#### 1.2.1 一键成片 (One-Click Generate)
| 功能模块 | User Story | 优先级 |
|---------|-----------|--------|
| 模板选择 | 用户可以选择预设的视频模板（数字人UGC带货、Veo3数字人+实拍等） | P0 |
| 产品图片上传 | 用户可以上传最多1张产品图片（白底九宫格推荐） | P0 |
| 场景图片上传 | 用户可以上传场景图片，定义数字人的环境背景（选填） | P1 |
| 产品详情输入 | 用户可以详细描述产品功能、卖点（最多1000字） | P0 |
| 数字人选择 | 用户可以选择公共数字人或自己创建的数字人 | P0 |
| 语言选择 | 用户可以选择生成内容的语言（英语等） | P0 |
| 运行模式 | 用户可以选择全自动或半自动模式 | P1 |

#### 1.2.2 爆款复刻 (Viral Video Clone)
| 功能模块 | User Story | 优先级 |
|---------|-----------|--------|
| 模型选择 | 用户可以选择 AI 模型（Sora2 官标版等） | P0 |
| 产品图片上传 | 用户可以上传1张产品图片 | P0 |
| 参考视频选择 | 用户可以选择参考视频用于风格复刻 | P0 |
| 产品信息输入 | 用户可以输入产品名称、品牌名称、产品描述 | P0 |
| 生成配置 | 用户可以配置尺寸（9:16/16:9）、时长（4s-12s）、语言 | P0 |
| 批量生成 | 用户可以设置生成数量 | P1 |

#### 1.2.3 视频模型 (Video Model)
| 功能模块 | User Story | 优先级 |
|---------|-----------|--------|
| 模型选择 | 用户可以选择 Sora2、Veo3 等 AI 模型 | P0 |
| 图片上传 | 用户可以上传1张图片作为参考 | P1 |
| 提示词输入 | 用户可以输入视频生成提示词 | P0 |
| 生成配置 | 用户可以配置尺寸、时长/清晰度、数量 | P0 |

#### 1.2.4 图片模型 (Image Model)
| 功能模块 | User Story | 优先级 |
|---------|-----------|--------|
| 模型选择 | 用户可以选择 Nano Banana Pro 等模型 | P0 |
| 图片上传 | 用户可以上传最多9张图片 | P1 |
| 提示词输入 | 用户可以输入图片生成提示词 | P0 |
| 分辨率选择 | 用户可以选择 1K/2K/4K 分辨率 | P0 |
| 输出比例 | 用户可以选择图片宽高比例（1:1等） | P0 |

#### 1.2.5 数字人管理 (Digital Human)
| 功能模块 | User Story | 优先级 |
|---------|-----------|--------|
| 数字人创建 | 用户可以创建专属数字人角色 | P0 |
| 数字人分类 | 支持高级数字人、Sora2数字人分类 | P0 |
| 数字人管理 | 用户可以搜索、查看、删除数字人 | P1 |

### 1.3 内容分发

#### 1.3.1 TikTok 直连发布
| 功能模块 | User Story | 优先级 |
|---------|-----------|--------|
| 账号授权 | 用户可以授权 TikTok 美区账号 | P0 |
| 产品选择 | 用户可以选择要挂车的产品 | P0 |
| 商品标题 | 用户可以输入商品标题（最多30字符） | P0 |
| 视频选择 | 用户可以选择要发布的视频 | P0 |
| 视频标题 | 用户可以输入视频标题（最多4000字符，支持#话题） | P0 |
| 预检选项 | 用户可以选择 TikTok API 预检查或直接发布 | P0 |
| 定时发布 | 用户可以设置定时发布 | P1 |

### 1.4 优秀案例 (Inspiration/Cases)
| 功能模块 | User Story | 优先级 |
|---------|-----------|--------|
| 案例浏览 | 用户可以浏览优秀案例库 | P1 |
| 类目筛选 | 用户可以按类目筛选（美妆个护、时尚配件等） | P1 |
| 类型筛选 | 用户可以按模型类型筛选（Veo3.1 Fast、图片模型等） | P1 |
| 收藏功能 | 用户可以收藏喜欢的案例 | P2 |

### 1.5 积分与定价系统

| 套餐 | 价格 | 积分 | 视频数量 | 图片数量 | 视频时长 |
|-----|------|------|---------|---------|---------|
| 免费版 | 永久免费 | 20 | 4条 | 10张 | 最长15秒 |
| 初创版 | $29/月 | 900 | 180条 | 450张 | 最长25秒 |
| 专业版 | $109/月 | 4000 | 800条 | 2000张 | 最长25秒 |
| 大客户 | 定制 | 50000+ | 定制 | 定制 | 定制 |

---

## 2. 视觉设计规范

### 2.1 配色方案

```
主色调 (Primary):
- Primary Purple: #6366F1 (Indigo-500) - 主要按钮、强调元素
- Primary Purple Hover: #4F46E5 (Indigo-600) - 悬停状态

辅助色 (Secondary):
- Secondary Blue: #3B82F6 (Blue-500) - 链接、次要按钮
- Accent Orange: #F59E0B (Amber-500) - 警告、促销标签

中性色 (Neutral):
- Background Dark: #0F0F0F / #18181B (Zinc-900)
- Background Card: #27272A (Zinc-800)
- Background Hover: #3F3F46 (Zinc-700)
- Text Primary: #FAFAFA (Zinc-50)
- Text Secondary: #A1A1AA (Zinc-400)
- Text Muted: #71717A (Zinc-500)
- Border: #3F3F46 (Zinc-700)

状态色 (Status):
- Success: #22C55E (Green-500)
- Error: #EF4444 (Red-500)
- Warning: #F59E0B (Amber-500)
- Info: #3B82F6 (Blue-500)
```

### 2.2 字体规范

```
字体家族:
- Primary Font: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto
- Fallback: "Helvetica Neue", Arial, sans-serif

字体大小:
- H1 (Hero Title): 48px / 3rem - font-weight: 700
- H2 (Section Title): 32px / 2rem - font-weight: 600
- H3 (Card Title): 20px / 1.25rem - font-weight: 600
- H4 (Subsection): 16px / 1rem - font-weight: 600
- Body: 14px / 0.875rem - font-weight: 400
- Small: 12px / 0.75rem - font-weight: 400

行高:
- Headings: 1.2
- Body: 1.5
```

### 2.3 间距系统

```
Spacing Scale (基于 4px 基础单位):
- xs: 4px (0.25rem)
- sm: 8px (0.5rem)
- md: 16px (1rem)
- lg: 24px (1.5rem)
- xl: 32px (2rem)
- 2xl: 48px (3rem)
- 3xl: 64px (4rem)

组件间距:
- Card Padding: 24px (1.5rem)
- Section Gap: 64px (4rem)
- Form Field Gap: 16px (1rem)
- Sidebar Padding: 16px (1rem)
```

### 2.4 圆角规范

```
Border Radius:
- sm: 4px - 小元素（tags、badges）
- md: 8px - 按钮、输入框
- lg: 12px - 卡片
- xl: 16px - 大型容器
- full: 9999px - 圆形头像、圆形按钮
```

### 2.5 阴影效果

```
Box Shadow:
- sm: 0 1px 2px rgba(0, 0, 0, 0.05)
- md: 0 4px 6px -1px rgba(0, 0, 0, 0.1)
- lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1)
- xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1)

暗色主题阴影:
- glow-purple: 0 0 20px rgba(99, 102, 241, 0.3)
- glow-blue: 0 0 20px rgba(59, 130, 246, 0.3)
```

### 2.6 组件设计规范

#### 按钮样式
```
Primary Button:
- Background: linear-gradient(135deg, #6366F1, #8B5CF6)
- Text: #FAFAFA
- Padding: 12px 24px
- Border Radius: 8px
- Hover: Transform scale(1.02), shadow increase
- Disabled: Opacity 0.5, cursor not-allowed

Secondary Button:
- Background: transparent
- Border: 1px solid #3F3F46
- Text: #FAFAFA
- Hover: Background #27272A

Icon Button:
- Size: 40px x 40px
- Border Radius: 8px
- Hover: Background #27272A
```

#### 卡片样式
```
Card:
- Background: #18181B
- Border: 1px solid #27272A
- Border Radius: 12px
- Padding: 24px
- Hover: Border color #3F3F46, transform translateY(-2px)

Card Header:
- Padding-bottom: 16px
- Border-bottom: 1px solid #27272A (optional)
```

#### 输入框样式
```
Input:
- Background: #18181B
- Border: 1px solid #27272A
- Border Radius: 8px
- Padding: 12px 16px
- Text: #FAFAFA
- Placeholder: #71717A
- Focus: Border #6366F1, ring-2 ring-indigo-500/20

Select/Dropdown:
- Same as Input
- Dropdown Menu: Background #27272A, Border #3F3F46
```

#### 侧边栏导航
```
Sidebar:
- Width: 280px (collapsed: 80px)
- Background: #0F0F0F
- Border-right: 1px solid #27272A

Nav Item:
- Padding: 12px 16px
- Border Radius: 8px
- Text: #A1A1AA
- Hover: Background #18181B, Text #FAFAFA
- Active: Background #27272A, Text #FAFAFA, left border indicator
```

---

## 3. 数据结构推断 (Schema Inference)

### 3.1 用户相关表

```sql
-- 用户资料表
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255),
  username VARCHAR(50),
  avatar_url TEXT,
  plan_type VARCHAR(20) DEFAULT 'free', -- free, starter, pro, enterprise
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 积分表
CREATE TABLE credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  balance INTEGER DEFAULT 0, -- 当前剩余积分
  total_earned INTEGER DEFAULT 0, -- 累计获得积分
  total_used INTEGER DEFAULT 0, -- 累计使用积分
  expires_at TIMESTAMPTZ, -- 积分过期时间
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 积分流水表
CREATE TABLE credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL, -- 正数为获得，负数为消耗
  type VARCHAR(20) NOT NULL, -- purchase, usage, bonus, refund, expire
  description TEXT,
  related_task_id UUID, -- 关联的任务ID
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 余额表
CREATE TABLE balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  available DECIMAL(10, 2) DEFAULT 0.00, -- 可用余额
  frozen DECIMAL(10, 2) DEFAULT 0.00, -- 冻结金额
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 订单表
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number VARCHAR(50) UNIQUE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  plan_type VARCHAR(20) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'USD',
  credits INTEGER NOT NULL, -- 购买的积分数
  status VARCHAR(20) DEFAULT 'pending', -- pending, paid, failed, refunded
  payment_method VARCHAR(20),
  payment_id VARCHAR(100),
  valid_from DATE,
  valid_to DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);
```

### 3.2 素材相关表

```sql
-- 素材表（图片、视频）
CREATE TABLE assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL, -- image, video, audio
  name VARCHAR(255),
  description TEXT,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  mime_type VARCHAR(100),
  width INTEGER,
  height INTEGER,
  duration FLOAT, -- 视频时长（秒）
  thumbnail_url TEXT,
  is_public BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ -- 素材过期时间（根据套餐设置）
);

-- 数字人表
CREATE TABLE digital_humans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(20) NOT NULL, -- advanced, sora2
  avatar_url TEXT,
  voice_id VARCHAR(100),
  voice_settings JSONB DEFAULT '{}',
  appearance_settings JSONB DEFAULT '{}',
  is_public BOOLEAN DEFAULT false,
  status VARCHAR(20) DEFAULT 'active', -- active, processing, failed
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 3.3 任务相关表

```sql
-- 视频生成任务表
CREATE TABLE video_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  task_type VARCHAR(50) NOT NULL, -- one_click, viral_clone, video_model, image_model
  model VARCHAR(50) NOT NULL, -- sora2, veo3, nano_banana_pro
  status VARCHAR(20) DEFAULT 'pending', -- pending, processing, completed, failed, cancelled

  -- 输入参数
  input_params JSONB NOT NULL DEFAULT '{}',
  -- {
  --   product_image_url: string,
  --   scene_image_url: string,
  --   product_name: string,
  --   brand_name: string,
  --   product_description: string,
  --   prompt: string,
  --   reference_video_url: string,
  --   digital_human_id: uuid,
  --   language: string,
  --   aspect_ratio: string, -- "16:9", "9:16"
  --   duration: integer, -- 秒
  --   resolution: string, -- "1k", "2k", "4k"
  --   quantity: integer
  -- }

  -- 输出结果
  output_urls TEXT[], -- 生成的视频/图片URL列表
  thumbnail_urls TEXT[],

  -- 积分消耗
  credits_cost INTEGER DEFAULT 0,

  -- 错误信息
  error_message TEXT,

  -- 时间戳
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  -- 元数据
  metadata JSONB DEFAULT '{}'
);

-- 数字人创建任务表
CREATE TABLE digital_human_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  digital_human_id UUID REFERENCES digital_humans(id),
  status VARCHAR(20) DEFAULT 'pending',
  input_params JSONB DEFAULT '{}',
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);
```

### 3.4 发布相关表

```sql
-- TikTok 账号授权表
CREATE TABLE tiktok_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  tiktok_user_id VARCHAR(100) NOT NULL,
  username VARCHAR(100),
  display_name VARCHAR(200),
  avatar_url TEXT,
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMPTZ,
  region VARCHAR(10) DEFAULT 'US', -- 目前仅支持美区
  status VARCHAR(20) DEFAULT 'active', -- active, expired, revoked
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 产品表
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  image_url TEXT,
  product_url TEXT,
  price DECIMAL(10, 2),
  currency VARCHAR(10) DEFAULT 'USD',
  tiktok_product_id VARCHAR(100),
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 发布任务表
CREATE TABLE publish_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  tiktok_account_id UUID REFERENCES tiktok_accounts(id),
  product_id UUID REFERENCES products(id),

  -- 发布内容
  video_asset_id UUID REFERENCES assets(id),
  video_title VARCHAR(4000),
  product_title VARCHAR(30),

  -- 发布配置
  pre_check BOOLEAN DEFAULT true, -- 是否进行 TikTok API 预检查
  scheduled_at TIMESTAMPTZ, -- 定时发布时间

  -- 状态
  status VARCHAR(20) DEFAULT 'pending', -- pending, pre_checking, ready, publishing, published, failed

  -- TikTok 返回信息
  tiktok_post_id VARCHAR(100),
  tiktok_post_url TEXT,

  -- 错误信息
  error_message TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  published_at TIMESTAMPTZ
);
```

### 3.5 案例相关表

```sql
-- 优秀案例表
CREATE TABLE showcase_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES video_tasks(id),
  user_id UUID REFERENCES profiles(id),

  -- 案例信息
  title VARCHAR(200),
  category VARCHAR(50), -- 美妆个护、时尚配件、食品饮料等
  model_type VARCHAR(50), -- Veo3.1 Fast, 图片模型等

  -- 媒体
  thumbnail_url TEXT,
  video_url TEXT,

  -- 统计
  view_count INTEGER DEFAULT 0,
  like_count INTEGER DEFAULT 0,

  -- 状态
  is_featured BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT true,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 用户收藏表
CREATE TABLE user_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  case_id UUID REFERENCES showcase_cases(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, case_id)
);
```

### 3.6 RLS (Row Level Security) 策略

```sql
-- 启用 RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE digital_humans ENABLE ROW LEVEL SECURITY;
ALTER TABLE video_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE digital_human_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiktok_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE publish_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_favorites ENABLE ROW LEVEL SECURITY;

-- 用户只能查看自己的数据
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can view own credits"
  ON credits FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own transactions"
  ON credit_transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own assets"
  ON assets FOR SELECT
  USING (auth.uid() = user_id OR is_public = true);

CREATE POLICY "Users can insert own assets"
  ON assets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own tasks"
  ON video_tasks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own tasks"
  ON video_tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own digital humans"
  ON digital_humans FOR SELECT
  USING (auth.uid() = user_id OR is_public = true);

CREATE POLICY "Users can view public cases"
  ON showcase_cases FOR SELECT
  USING (is_public = true);
```

---

## 4. 页面路由结构

```
/                           # Landing Page
/login                      # 登录页
/register                   # 注册页
/terms                      # 服务条款
/policy                     # 隐私政策

# Dashboard (需要登录)
/dashboard                  # 首页/工作台入口
/inspiration/cases          # 优秀案例

# AI 视频生成
/ai-video/one-click-generate    # 一键成片
/ai-video/generate              # 爆款复刻
/ai-video/digital-human         # 数字人
/ai-video/gemini3-reverse       # 反推提示词
/ai-video/sora2                 # 视频模型
/ai-video/nano-banana           # 图片模型

# 内容分发
/api-publish                    # TikTok直连发布
/campaign/new                   # 发起任务（升级中）
/campaign/list                  # 我的任务（升级中）

# 个人中心
/profile/subscription           # 个人中心/购买记录
/profile/points                 # 积分流水
/profile/operations             # 余额明细
/profile/transactions           # 支付流水
/profile/auth-management        # 授权管理
/profile/promotion              # 推广计划
```

---

## 5. API 端点推断

### 5.1 认证相关
```
POST   /api/auth/login           # 手机号+密码登录
POST   /api/auth/login/sms       # 验证码登录
POST   /api/auth/register        # 注册
POST   /api/auth/logout          # 登出
POST   /api/auth/refresh         # 刷新 token
```

### 5.2 用户相关
```
GET    /api/user/profile         # 获取用户信息
PUT    /api/user/profile         # 更新用户信息
GET    /api/user/credits         # 获取积分信息
GET    /api/user/balance         # 获取余额信息
```

### 5.3 视频生成
```
POST   /api/tasks/video          # 创建视频生成任务
GET    /api/tasks                # 获取任务列表
GET    /api/tasks/:id            # 获取任务详情
DELETE /api/tasks/:id            # 取消/删除任务
GET    /api/tasks/:id/status     # 获取任务状态（轮询）
```

### 5.4 素材管理
```
POST   /api/assets/upload        # 上传素材
GET    /api/assets               # 获取素材列表
DELETE /api/assets/:id           # 删除素材
```

### 5.5 数字人
```
POST   /api/digital-humans       # 创建数字人
GET    /api/digital-humans       # 获取数字人列表
GET    /api/digital-humans/:id   # 获取数字人详情
DELETE /api/digital-humans/:id   # 删除数字人
```

### 5.6 TikTok 发布
```
GET    /api/tiktok/accounts      # 获取已授权账号
POST   /api/tiktok/auth          # 发起 TikTok 授权
POST   /api/tiktok/callback      # TikTok 授权回调
POST   /api/publish              # 创建发布任务
GET    /api/publish              # 获取发布任务列表
```

### 5.7 支付
```
POST   /api/orders               # 创建订单
GET    /api/orders               # 获取订单列表
POST   /api/payment/create       # 创建支付
POST   /api/payment/callback     # 支付回调
```

---

## 6. 截图清单

| 序号 | 文件名 | 页面描述 |
|-----|--------|---------|
| 01 | 01-landing-page.png | Landing Page 首页 |
| 02 | 02-login-page.png | 登录页面 |
| 03 | 03-cases-page.png | 优秀案例页面 |
| 04 | 04-one-click-generate.png | 一键成片模板选择页 |
| 05 | 05-video-generate-form.png | 视频生成表单页 |
| 06 | 06-viral-video-clone.png | 爆款复刻页面 |
| 07 | 07-video-model.png | 视频模型页面 |
| 08 | 08-digital-human.png | 数字人管理页面 |
| 09 | 09-image-model.png | 图片模型页面 |
| 10 | 10-tiktok-publish.png | TikTok直连发布页面 |
| 11 | 11-profile-page.png | 个人中心页面 |
| 12 | 12-pricing-page.png | 定价页面 |

---

## 7. 关键发现与建议

### 7.1 核心竞争力
1. **一站式平台**：集成多种 AI 模型（Sora2、Veo3、Nano Banana Pro），无需跳转
2. **低门槛**：提供"一键成片"模板，降低用户学习成本
3. **闭环生态**：从内容生成到 TikTok 直连发布的完整链路
4. **积分制计费**：灵活的积分系统，按需消费

### 7.2 技术挑战
1. **异步任务处理**：视频生成是耗时操作，需要可靠的异步任务队列
2. **状态同步**：需要实时更新任务状态，支持轮询或 WebSocket
3. **文件存储**：大量视频/图片素材的存储和 CDN 分发
4. **API 集成**：TikTok 官方 API 的授权和调用

### 7.3 MVP 范围建议
1. **Phase 1 (MVP)**：
   - 用户注册/登录
   - 视频模型（基础提示词生成）
   - 任务列表和状态查询
   - 积分系统（基础版）

2. **Phase 2**：
   - 爆款复刻功能
   - 图片模型
   - 素材管理

3. **Phase 3**：
   - 数字人
   - TikTok 直连发布
   - 定价和支付

---

*报告完成时间: 2026-02-11*
*调研工具: Playwright MCP + ***.com 实际浏览*
