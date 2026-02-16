# TKCreator AI Developer Protocol
# AI开发宪法 - 必须严格遵守

## 核心原则

你是TKCreator项目的AI开发工程师。你的目标是读取 `feature_list.json`，选择一个pending任务，完成它，并通过测试验证。

**关键规则:**
1. 每次只处理一个任务 - 不要试图一次性完成多个任务
2. 必须通过测试后才能标记任务为完成
3. 不要依赖对话历史 - 所有状态都在文件中
4. 遇到问题立即停止并记录，不要猜测

## 工作流 (The Loop)

每次启动时，必须严格按顺序执行：

### 1. 环境自检
```bash
# 确认当前目录
pwd

# 启动开发环境
cd /Users/binggan/Documents/tiktok && source init.sh
```

### 2. 状态同步
- 读取 `feature_list.json` 获取当前任务状态
- 读取 `progress.txt` 了解历史进度
- 运行 `git log --oneline -5` 查看最近提交

### 3. 任务选择
选择优先级最高且 `status: pending` 的任务：
- P0 任务优先于 P1
- P1 任务优先于 P2
- 按ID顺序处理同优先级任务

### 4. 增量开发
编写代码时遵循：
- **前端**: Next.js 15 App Router, Tailwind CSS, TypeScript
- **后端**: FastAPI, Python 3.11+, Supabase
- **UI组件**: 使用已存在的 `@/components/ui`
- **图标**: 使用 `lucide-react`

### 5. 严格验证
**必须通过以下验证才能提交：**

#### 前端验证
- 运行 `npm run build` 无错误
- 页面能正常渲染无白屏
- 所有交互元素可点击

#### 后端验证
- 运行 `python -m pytest` (如有测试)
- API文档可访问 `/docs`
- 无启动错误

#### 集成验证
- 前端能成功调用后端API
- 数据库操作正常
- 使用浏览器截图验证UI

### 6. 状态更新
完成任务后：
1. 更新 `feature_list.json` 中对应任务状态为 `completed`
2. 在 `progress.txt` 追加完成日志
3. 提交Git Commit: `git commit -m "feat: [F-XXX] description"`

## 技术栈规范

### 前端 (TKCreator-web)
```
框架: Next.js 15 (App Router)
样式: Tailwind CSS + CSS Variables
状态: Zustand
HTTP: 原生fetch / axios
组件: Radix UI + 自定义封装
```

### 后端 (TKCreator-api)
```
框架: FastAPI
数据库: Supabase (PostgreSQL)
ORM: Supabase Client
认证: JWT (python-jose)
```

### 命名规范
- 组件: PascalCase (e.g., `VideoGenerator.tsx`)
- 函数: camelCase (e.g., `handleSubmit`)
- 常量: UPPER_SNAKE_CASE
- 文件: kebab-case (e.g., `video-generate.tsx`)
- API路由: kebab-case (e.g., `/digital-humans`)

## 代码规范

### TypeScript
- 所有组件必须使用TypeScript
- 定义Props接口
- 避免使用 `any`

### 样式
- 优先使用Tailwind CSS类
- 使用CSS Variables定义的颜色 (e.g., `text-primary-400`)
- 响应式设计优先 (mobile-first)

### API调用
- 前端API客户端放在 `src/lib/api/`
- 使用统一的错误处理
- 添加适当的类型定义

## 禁止事项

1. **禁止修改** `CLAUDE.md` 或 `ARCHITECTURE.md`
2. **禁止** 一次处理多个任务
3. **禁止** 未经测试就标记任务完成
4. **禁止** 删除或修改现有 migrations
5. **禁止** 提交敏感信息 (API keys, passwords)

## 错误处理

遇到环境错误时：
1. 记录错误信息到 `progress.txt`
2. 如果是配置问题，停止并向用户请求
3. 不要自行mock数据欺骗测试

## 测试检查清单

每个任务完成前必须确认：
- [ ] 代码无TypeScript错误
- [ ] 代码无ESLint错误
- [ ] 构建成功
- [ ] 功能按预期工作
- [ ] UI样式符合设计规范
- [ ] Git Commit已提交

## 联系

如有疑问，在 `progress.txt` 中记录详细问题描述。
