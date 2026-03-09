# TKCreator 数据库连接问题解决方案

> **最后更新**: 2026-03-06
> **问题**: Navicat 连接 Supabase 时出现 DNS 解析错误

---

## 🔍 问题分析

### 错误信息
```
Error: could not translate host name "postgres.jyzutngyfzwcjhuwpn.aws-0-ap-southeast-2.pooler.supabase.com" to address: Unknownhost
```

### 问题原因
1. **DNS 解析失败** - 主机名无法正确解析到IP地址
2. **网络连接问题** - 网络到 Supabase 的连接不稳定
3. **可能的本地DNS劫持** - 解析到不正确的IP地址 `192.168.3.1`

---

## 💡 推荐解决方案

### 方案一：从 Supabase Dashboard 获取正确连接信息（推荐）

#### 步骤 1：访问 Supabase Dashboard
1. 打开浏览器访问：https://supabase.com/dashboard
2. 登录你的 Supabase 账号
3. 选择项目：`jyzutngyfzwcjhuwpn`

#### 步骤 2：获取数据库连接信息
1. 进入项目设置
2. 点击左侧菜单的 **Settings**
3. 选择 **Database** 选项卡
4. 找到以下连接信息：

```
正确的连接参数（需要记录）：
✅ Connection String (推荐)
或分别记录：
✅ Host: [实际的主机名]
✅ Port: [通常是 5432]
✅ Database: postgres
✅ User: postgres.jyzutngyfzwcjhuwpn
✅ Password: [你的数据库密码]
```

#### 步骤 3：在 Navicat 中使用正确的连接信息
1. 打开 Navicat Premium
2. 点击 "连接" → "PostgreSQL"
3. 使用从 Dashboard 获取的正确主机名和端口
4. 不要使用完整的长域名，而是使用实际的主机名部分

---

### 方案二：配置本地 Hosts 文件

#### 1. 打开 Hosts 文件
**Windows Hosts 文件位置**: `C:\Windows\System32\drivers\etc\hosts`

#### 2. 添加正确的映射（需要管理员权限）
```hosts
192.168.3.1 postgres.jyzutngyfzwcjhuwpn.aws-0-ap-southeast-2.pooler.supabase.com
```

**注意**：
- 需要管理员权限才能修改 hosts 文件
- 重启计算机后生效
- 这可能不是最佳方案，只是临时解决

---

### 方案三：直接使用 DDL 脚本初始化（最直接）

由于 Navicat 连接有问题，建议直接使用 DDL 脚本：

#### 1. 通过 Supabase SQL Editor 执行 DDL

**步骤**：
1. 访问 Supabase Dashboard
2. 进入项目的 SQL Editor
3. 复制 `supabase/migrations/20260211000000_initial_schema.sql` 的内容
4. 粘贴到 SQL Editor 中执行

**优势**：
- ✅ 不需要本地数据库连接
- ✅ 直接在云端执行
- ✅ 有语法检查和错误提示

#### 2. 或者使用 Supabase 的迁移工具

1. 在 Supabase Dashboard 中使用迁移工具
2. 上传 SQL 文件或手动创建表结构
3. 使用可视化界面管理数据库

---

### 方案四：使用 Docker 启动（推荐用于开发环境）

#### 1. 创建 Dockerfile（已存在但需要确认）

#### 2. 构建 Docker 镜像
```bash
cd tiktok/TKCreator-api
docker build -t tkcreator-api .
```

#### 3. 运行容器
```bash
# 简单启动
docker run -p 8000:8000 tkcreator-api

# 带环境变量启动
docker run -p 8000:8000 \
  -e SUPABASE_URL=https://jyzutntgynfzwcjhuwpn.supabase.co \
  -e SUPABASE_ANON_KEY=your_anon_key \
  -e SUPABASE_SERVICE_KEY=your_service_key \
  tkcreator-api
```

#### 4. 优势
- ✅ 避免本地网络和DNS问题
- ✅ 环境一致性更好
- ✅ 便于部署和生产环境

---

## 🎯 数据库初始化步骤

### 立即可执行的步骤

#### 1. 验证数据库连接
无论使用哪种方法，先验证连接是否正常：

**测试连接**：
```sql
-- 在 Supabase SQL Editor 中执行
SELECT version();
SELECT current_database();
```

#### 2. 执行 DDL 脚本
使用 `supabase/migrations/20260211000000_initial_schema.sql` 创建表结构：

**包含的表**：
- profiles (用户资料)
- credits (积分余额)
- credit_transactions (积分流水)
- balances (余额冻结)
- orders (订单)
- assets (素材资源)
- digital_humans (数字人)
- video_tasks (视频任务)
- tiktok_accounts (TikTok 账号)
- products (产品)
- publish_tasks (发布任务)

#### 3. 验证表创建成功
```sql
-- 检查表是否创建成功
SELECT tablename
FROM pg_tables
WHERE schemaname = 'public';
```

#### 4. 验证业务函数
```sql
-- 检查自定义函数是否创建成功
SELECT proname
FROM pg_proc
WHERE pronamespace = 'public';
```

---

## 🔧 Python 环境问题解决方案

由于 Python 依赖安装也遇到问题，建议：

### 方案 A：创建新的虚拟环境

```bash
cd tiktok/TKCreator-api

# 删除旧的环境（备份配置）
rm -rf venv

# 创建新的虚拟环境
python -m venv venv

# 激活新环境
# Windows: venv\Scripts\activate
# Linux/Mac: source venv/bin/activate

# 安装依赖
pip install -r requirements.txt
```

### 方案 B：使用 Docker 开发环境

```bash
# 使用 Docker 可以避免本地Python环境问题
cd tiktok/TKCreator-api
docker-compose up
```

---

## 📋 推荐的启动顺序

### 阶段一：数据库准备（30分钟）

1. ✅ 通过 Supabase Dashboard 获取正确的连接信息
2. ✅ 执行 DDL 脚本创建表结构
3. ✅ 验证所有表和函数创建成功
4. ✅ 导入一些测试数据（如果需要）

### 阶段二：后端服务启动（15分钟）

1. ✅ 解决 Python 依赖安装问题
2. ✅ 启动后端 FastAPI 服务
3. ✅ 测试 API 端点可访问
4. ✅ 测试数据库连接是否正常

### 阶段三：前端服务启动（10分钟）

1. ✅ 进入前端目录安装依赖
2. ✅ 启动 Next.js 开发服务器
3. ✅ 测试前端页面是否可访问
4. ✅ 测试前后端连接是否正常

---

## 🚨 常见问题和解决方案

### 问题 1：DNS 解析持续失败

**解决方案**：
- 检查网络连接
- 尝试使用 VPN 或代理
- 使用备用 DNS 服务器
- 联系网络管理员

### 问题 2：Python 依赖安装失败

**解决方案**：
- 更新 pip 到最新版本
- 使用国内镜像源（如清华源）
- 手动下载 whl 文件安装
- 使用 conda 替代 venv

### 问题 3：端口被占用

**解决方案**：
```bash
# Windows 查看端口占用
netstat -ano | findstr :8000
netstat -ano | findstr :3000

# Linux 查看端口占用
lsof -i :8000
lsof -i :3000
```

---

## 💡 我的建议

### 最佳方案推荐
1. **立即执行**：通过 Supabase Dashboard 执行 DDL 脚本
2. **同时进行**：解决 Python 依赖安装问题
3. **备用方案**：准备 Docker 环境
4. **测试验证**：确保数据库连接和 API 连接都正常

### 不推荐的做法
- ❌ 不要继续使用错误的连接信息
- ❌ 不要强制修改 hosts 文件
- ❌ 不要跳过数据库初始化

---

## 📞 需要帮助的信号

如果遇到以下问题，请立即告诉我：

### 🔴 需要立即帮助的情况
- 无法访问 Supabase Dashboard
- DDL 脚本执行失败
- Python 依赖持续安装失败
- 服务启动后无法访问

### 🟡 可以继续处理的情况
- 获取到正确的连接信息但需要指导
- DDL 脚本执行成功但需要调试
- 服务启动成功但需要配置

---

**最后更新**: 2026-03-06
**建议优先**: 先解决数据库连接，再启动服务

**重要提醒**: Navicat 连接问题很可能是因为 DNS 解析或网络问题，建议优先通过 Supabase Dashboard 执行 DDL 脚本，这样最直接有效。
