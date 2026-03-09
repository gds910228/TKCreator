# TKCreator AI Developer Protocol 3.0
# Agent Team Edition - 中心辐射型协作架构

## 核心架构升级

### 2.0 (Legacy) -> 3.0 (New)
- **2.0**: `run_autonomy.py` 驱动单个 Agent 串行读取 `task.json`
- **3.0**: `Team Lead` (CTO) 统筹，动态创建 `Teammates`（专家 Agent）并行处理任务

### 架构优势
1. **上下文隔离 (Context Isolation)**: 前端 Agent 只加载 Next.js 文件，后端 Agent 只加载 FastAPI 文件
2. **并行执行 (Parallel Execution)**: API 对接和前端 UI 修复可同时进行
3. **专业分工 (Specialization)**: 每个专家 Agent 有明确的职责范围

## Agent Team 角色定义

### Team Lead (CTO) - 首席技术官
- **职责**: 统筹协调、任务分配、冲突解决、最终交付
- **工具**: 所有工具权限
- **上下文**: 全栈项目结构

### @backend-expert - 后端专家
- **专精**: FastAPI, Python, Supabase, 外部 API 集成
- **职责**:
  - 视频/图片生成 API 对接（Sora2, Nano Banana）
  - 异步轮询机制实现
  - 存储服务集成
- **加载文件**: `TKCreator-api/**/*.py`, `.env`, `requirements.txt`

### @frontend-expert - 前端专家
- **专精**: Next.js 15, TypeScript, Tailwind CSS, Zustand
- **职责**:
  - 生成页面状态管理优化
  - API 客户端适配
  - UI/UX 改进
- **加载文件**: `TKCreator-web/src/**/*.{tsx,ts}`, `package.json`

### @qa-engineer - 测试工程师
- **专精**: Playwright, Browser Use, E2E 测试
- **职责**:
  - 端到端测试脚本编写和执行
  - 回归测试
  - 截图验证
- **工具**: `mcp__playwright_*`, `Task`

## 通信协议

### Mailbox 模式
Team Lead 通过以下格式与 Teammates 通信：

```
TO: @backend-expert
CONTEXT: 需要实现 Sora2 API 对接
REQUIREMENTS:
  - 在 tasks.py 中添加异步轮询逻辑
  - 下载视频到本地存储
  - 更新 Supabase 任务状态
DEADLINE: 当前 iteration 结束
```

### 文件锁机制
- 修改公共文件（`requirements.txt`, `package.json`, `.env`）必须由 Team Lead 统一操作
- Teammates 需要修改时向 Lead 发送请求

## 执行流程

### Phase 1: Team Assembly
1. 确认 Agent Team 功能已启用
2. 定义角色和职责
3. 分配初始任务

### Phase 2: Parallel Execution
1. Lead 分发任务到 Teammates
2. Teammates 并行执行
3. Lead 监控进度和解决冲突

### Phase 3: Integration
1. QA 执行测试
2. 修复发现的问题
3. 生成测试报告

### Phase 4: Delivery
1. 更新 feature_list.json
2. 提交 Git commits
3. 更新 progress.txt

## 当前 Sprint 目标

### 核心任务：生产环境 API 对接
1. **Backend**: 实现 Sora2 和 Nano Banana 的真实 API 对接
2. **Frontend**: 优化生成页面的 Loading 状态和细粒度状态反馈
3. **QA**: 执行端到端测试验证

### 技术细节
- **弃用 Trigger.dev**: 直接在 FastAPI 中实现轮询机制
- **存储方案**: 使用 `LocalFileStorage` 服务，文件存入 `public/uploads`
- **Mock 策略**: 如果 API 不可用，编写逼真的 Mock（模拟延迟和状态变更）

## 交付物
1. 修改后的代码
2. `TEST_REPORT_v3.md` - QA 测试结果报告（含截图路径）
3. Git commits
