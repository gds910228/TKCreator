# TKCreator 项目启动指南

> **最后更新**: 2026-03-06
> **启动状态**: 配置已完成，依赖安装遇到问题

---

## 🎯 项目当前状态

### ✅ 已完成
- ✅ Supabase 数据库配置正常
- ✅ DDL 脚本完整且准备就绪
- ✅ 项目结构完整
- ✅ 前端代码完整

### ⚠️ 遇到的安装问题
- ❌ Python 依赖包安装过程中遇到 pip 错误
- ❌ 虚拟环境和系统 Python 都有包管理问题
- ❌ 需要手动处理依赖安装

---

## 🔍 Supabase 配置分析

### 数据库连接信息
```
SUPABASE_URL=https://jyzutntgynfzwcjhuwpn.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_DB_URL=postgresql://postgres.jyzutntgynfzwcjhuwpn:5zP8OjCBTeULlB4Z@aws-0-ap-southeast-2.pooler.supabase.com:6543/postgres
```

### DDL 脚本分析
**文件位置**: `supabase/migrations/20260211000000_initial_schema.sql`

**包含的表结构**:
- ✅ **profiles** - 用户资料表（extends auth.users）
- ✅ **credits** - 积分余额表
- ✅ **credit_transactions** - 积分流水表
- ✅ **balances** - 余额冻结表
- ✅ **orders** - 订单表
- ✅ **assets** - 素材资源表
- ✅ **digital_humans** - 数字人表
- ✅ **video_tasks** - 视频任务表
- ✅ **tiktok_accounts** - TikTok 账号表
- ✅ **products** - 产品表
- ✅ **publish_tasks** - 发布任务表

**包含的业务函数**:
- ✅ `grant_initial_credits()` - 新用户初始积分
- ✅ `deduct_credits()` - 积分扣减
- ✅ `add_credits()` - 积分增加
- ✅ `check_credits_balance()` - 余额检查
- ✅ `generate_order_number()` - 订单号生成

**包含的 RLS 策略**:
- ✅ 用户权限管理
- ✅ 资源访问控制
- ✅ 表级安全策略

---

## 🔧 手动启动步骤

### 方案一：手动安装依赖

#### 1. 创建新的虚拟环境
```bash
cd tiktok/TKCreator-api
python -m venv venv_clean
source venv_clean/Scripts/activate
```

#### 2. 安装基础依赖
```bash
pip install fastapi==0.109.0
pip install uvicorn[standard]==0.27.0
pip install pydantic==2.5.3
pip install pydantic-settings==2.1.0
pip install python-multipart==0.0.6
pip install python-dotenv==1.0.0
pip install loguru==0.7.2
```

#### 3. 安装数据库依赖
```bash
pip install supabase>=2.6.0
pip install httpx>=0.27.0
pip install aiofiles>=23.2.1
```

#### 4. 安装认证依赖
```bash
pip install python-jose[cryptography]==3.3.0
pip install passlib[bcrypt]==1.7.4
```

#### 5. 启动后端服务
```bash
python -m uvicorn app.main:app --reload --port 8000
```

### 方案二：使用 Docker 启动

如果遇到持续的环境问题，可以使用 Docker：

```bash
cd tiktok/TKCreator-api
docker build -t tkcreator-api .
docker run -p 8000:8000 -e SUPABASE_URL=your_supabase_url -e SUPABASE_ANON_KEY=your_anon_key tkcreator-api
```

---

## 🚀 数据库表执行说明

### 手动执行 DDL 的方法

#### 方法一：通过 Supabase Dashboard

1. 登录 [Supabase Dashboard](https://supabase.com/dashboard)
2. 选择你的项目 `jyzutntgynfzwcjhuwpn`
3. 进入 SQL Editor
4. 复制 `supabase/migrations/20260211000000_initial_schema.sql` 的内容
5. 粘贴到 SQL Editor 中执行

#### 方法二：使用 psql 命令行

```bash
psql postgresql://postgres.jyzutntgynfzwcjhuwpn:5zP8OjCBTeULlB4Z@aws-0-ap-southeast-2.pooler.supabase.com:6543/postgres -f supabase/migrations/20260211000000_initial_schema.sql
```

#### 方法三：使用数据库管理工具

- 使用 pgAdmin、DBeaver 或其他 PostgreSQL 管理工具
- 连接到提供的数据库 URL
- 执行 DDL 脚本

---

## 🌐 服务访问地址

### 后端服务
- **本地开发**: http://localhost:8000
- **API 文档**: http://localhost:8000/docs
- **健康检查**: http://localhost:8000/health

### 前端服务
- **本地开发**: http://localhost:3000
- **主页**: http://localhost:3000/
- **工作台**: http://localhost:3000/dashboard

### Supabase 数据库
- **Dashboard**: https://supabase.com/dashboard
- **项目URL**: https://supabase.com/dashboard/project/jyzutntgynfzwcjhuwpn
- **数据库连接**: postgresql://postgres.jyzutntgynfzwcjhuwpn:5zP8OjCBTeULlB4Z@aws-0-ap-southeast-2.pooler.supabase.com:6543/postgres

---

## ⚠️ 常见问题和解决方案

### 问题1：模块导入错误
**症状**: `ModuleNotFoundError: No module named 'fastapi'`

**解决方案**:
- 确保虚拟环境已激活
- 重新安装依赖包
- 检查 Python 路径配置

### 问题2：数据库连接错误
**症状**: 连接 Supabase 时出现错误

**解决方案**:
- 检查 .env 文件中的数据库配置
- 确认 Supabase 项目状态正常
- 检查网络连接和防火墙设置

### 问题3：端口占用错误
**症状**: `Address already in use`

**解决方案**:
- 检查端口 8000 和 3000 是否被占用
- 使用 `netstat -ano | findstr :8000` 查看端口占用
- 杀死占用端口的进程或更改端口号

---

## 💡 下一步建议

### 立即行动
1. **解决依赖安装问题**
   - 创建新的清洁虚拟环境
   - 手动安装所有依赖包
   - 测试包导入是否正常

2. **测试数据库连接**
   - 执行 DDL 脚本到 Supabase
   - 测试数据库操作是否正常
   - 检查 RLS 策略是否生效

3. **启动后端服务**
   - 确保所有依赖正确安装
   - 启动 FastAPI 服务
   - 测试 API 端点是否可访问

4. **启动前端服务**
   - 进入前端目录
   - 运行 `npm run dev`
   - 测试前端页面是否正常

### 如果遇到困难
**请和我商量**以下问题：
- 依赖安装是否继续失败
- 数据库连接是否出现其他问题
- 是否需要帮助执行 DDL 脚本
- 是否需要调整配置或架构

---

## 📋 启动检查清单

- [ ] 虚拟环境创建和激活
- [ ] Python 依赖包安装
- [ ] 数据库表结构创建
- [ ] 后端服务启动成功
- [ ] 前端依赖安装
- [ ] 前端服务启动成功
- [ ] 数据库连接测试通过
- [ ] API 端点测试通过
- [ ] 前端页面测试通过
- [ ] 完整功能流程测试通过

---

**启动指南完成时间**: 2026-03-06
**建议**: 先解决 Python 环境问题，再启动服务
