# TKCreator 生产环境部署下一步清单

## ✅ 已完成测试的功能

### 1. 认证系统
- [x] 用户注册功能（使用 mock 验证码）
- [x] 用户登录功能
- [x] JWT Token 生成和验证
- [x] Supabase 数据库连接正常
- [x] 用户数据持久化正常

### 2. 前端页面
- [x] Landing Page - 正常加载
- [x] 注册页面 - 功能正常
- [x] 登录页面 - 功能正常
- [x] Dashboard - 正常显示用户信息和积分
- [x] 视频生成页面 - UI 正常
- [x] 一键成片页面 - UI 正常
- [x] 数字人管理页面 - UI 正常
- [x] 定价页面 - UI 正常

### 3. 后端 API
- [x] 健康检查端点
- [x] 认证 API 端点
- [x] 用户 API 端点
- [x] CORS 配置正常
- [x] 数据库连接正常

---

## 🔧 需要配置的外部服务

### 1. 短信服务（阿里云）- 用于真实验证码发送

**需要提供的信息：**
```
ALIYUN_ACCESS_KEY_ID=your_access_key_id
ALIYUN_ACCESS_KEY_SECRET=your_access_key_secret
SMS_SIGN_NAME=TKCreator  # 已配置
SMS_TEMPLATE_CODE=SMS_123456789  # 需要替换为真实模板码
```

**获取步骤：**
1. 登录阿里云控制台 (https://www.aliyun.com)
2. 开通「短信服务」
3. 创建 AccessKey
4. 创建短信签名（需审核）
5. 创建短信模板（需审核）
6. 替换 .env 中的配置

---

### 2. AI 视频生成服务

#### 2.1 Sora2 API
**需要提供的信息：**
```
SORA2_API_KEY=your_sora2_api_key
```

**获取步骤：**
1. 联系 OpenAI 或 Sora2 官方获取 API 访问权限
2. 创建 API Key
3. 配置 API 端点（如有需要）

#### 2.2 Veo3 API (Google)
**需要提供的信息：**
```
VEO3_API_KEY=your_veo3_api_key
```

**获取步骤：**
1. 访问 Google AI Studio 或 Vertex AI
2. 申请 Veo3 模型访问权限
3. 创建 API Key

#### 2.3 Nano Banana Pro API
**需要提供的信息：**
```
NANO_BANANA_API_KEY=your_nano_banana_api_key
```

**获取步骤：**
1. 联系 Nano Banana 官方
2. 获取 API 访问权限

---

### 3. 存储服务（用于存放生成的视频/图片）

**需要提供的信息：**
```
STORAGE_ENDPOINT=your_storage_endpoint
STORAGE_BUCKET=assets
STORAGE_ACCESS_KEY=your_storage_access_key
STORAGE_SECRET_KEY=your_storage_secret_key
```

**选项：**
- AWS S3
- 阿里云 OSS
- Supabase Storage
- Cloudflare R2

---

### 4. TikTok API 集成

**需要提供的信息：**
```
TIKTOK_CLIENT_KEY=your_tiktok_client_key
TIKTOK_CLIENT_SECRET=your_tiktok_client_secret
TIKTOK_REDIRECT_URI=http://yourdomain.com/api/v1/tiktok/callback
```

**获取步骤：**
1. 注册 TikTok for Developers (https://developers.tiktok.com)
2. 创建应用
3. 获取 Client Key 和 Secret
4. 配置 OAuth 回调 URL

---

### 5. 异步任务队列（Trigger.dev）

**需要提供的信息：**
```
TRIGGER_API_KEY=your_trigger_api_key
TRIGGER_API_URL=https://api.trigger.dev  # 或使用自托管
```

**获取步骤：**
1. 访问 https://trigger.dev
2. 创建账户和项目
3. 获取 API Key

---

## 🔐 生产环境安全配置

### 1. JWT 密钥
**当前配置：** `tkcreator-dev-secret-key-change-in-production`

**需要修改为：**
```
JWT_SECRET=使用强随机生成的密钥（至少 32 字符）
```

**生成方法：**
```bash
openssl rand -base64 32
```

---

### 2. HTTPS/SSL 证书

**需要的配置：**
- 购买域名
- 申请 SSL 证书（Let's Encrypt 免费）
- 配置 Nginx 反向代理
- 强制 HTTPS 重定向

---

### 3. 数据库连接池配置

**当前配置：** 直接连接
**生产环境建议：**
- 使用连接池（PgBouncer）
- 配置只读副本
- 启用数据库备份

---

## 📊 监控和日志

### 需要配置的服务：

1. **应用监控**
   - Sentry（错误追踪）
   - Datadog/New Relic（性能监控）

2. **日志收集**
   - ELK Stack
   - Grafana + Loki

3. **告警系统**
   - PagerDuty
   - 钉钉/企业微信机器人

---

## 🚀 部署清单

### 前端部署
- [ ] 购买域名
- [ ] 配置 Vercel/Netlify 或自建服务器
- [ ] 配置 CDN
- [ ] 设置环境变量

### 后端部署
- [ ] 配置 Docker 容器
- [ ] 使用 Gunicorn/Uvicorn workers
- [ ] 配置 Nginx 反向代理
- [ ] 设置自动重启（systemd/supervisor）

### 数据库部署
- [ ] 确保 Supabase 生产环境配置
- [ ] 启用自动备份
- [ ] 配置数据库迁移流程

---

## 📝 其他待办事项

### 1. 内容审核
- [ ] 集成内容审核 API（文本/图片/视频）
- [ ] 配置敏感词过滤
- [ ] 设置用户举报机制

### 2. 支付集成
- [ ] 微信支付 API
- [ ] 支付宝 API
- [ ] Stripe（国际支付）

### 3. 邮件服务
- [ ] SendGrid/Mailgun
- [ ] 配置模板
- [ ] 设置发送频率限制

### 4. 数据分析
- [ ] Google Analytics
- [ ] Mixpanel/Amplitude
- [ ] 自定义事件追踪

---

## 🎯 最低限度生产配置（MVP）

如果只想快速上线测试，以下是最小必需配置：

### 必须配置：
1. ✅ **Supabase 数据库** - 已完成
2. ⚠️ **短信服务** - 可用 mock 验证码临时替代
3. ⚠️ **JWT 密钥** - 需要更换为强密钥

### 可以用 Mock 替代：
1. ❌ AI 视频生成 - 需要真实 API
2. ❌ 存储服务 - 需要真实配置
3. ❌ TikTok 集成 - 可以后上线

---

## 📞 获取帮助的链接

- Supabase 文档：https://supabase.com/docs
- FastAPI 文档：https://fastapi.tiangolo.com
- Next.js 文档：https://nextjs.org/docs
- 阿里云短信：https://help.aliyun.com/product/44298.html
