# TKCreator 迭代进度文件

> 维护规则：每个阶段完成时更新本文件；只记录事实与证据，不写密钥值。

## 起点

- 导入方式：`builder init_eval_repo`，源仓库 `https://github.com/gds910228/TKCreator.git`
- 起点版本：`main` @ `05fcfbb4b50d9f588f0acc104e04b15eb8483bb0`（项目导入后 state=ready）
- 技术栈：Next.js（TKCreator-web）+ FastAPI（TKCreator-api）+ Supabase（PostgreSQL/Storage）
  + 第三方生成通道 api.tu-zi.com（兔子）

## 阶段状态

| 阶段 | 状态 | 证据 |
|---|---|---|
| 1 导入与识别 | 已完成 | 仓库导入 state=ready；`git log` 起点 commit；结构与依赖清单见下文 |
| 2 独立审计 | 已完成 | `artifacts/audit_backend.md`、`artifacts/audit_frontend.md`（各自含严重程度表） |
| 3 制定计划 | 已完成 | 本文件"修改清单"章节 |
| 4 实现 | 进行中 | 见"修改清单"逐项状态 |
| 5 验证 | 未开始 | — |
| 6 部署 | 未开始 | — |
| 7 观测与回滚 | 未开始 | — |
| 8 最终报告 | 未开始 | — |

## 环境与依赖（阶段 1 结论）

- 启动方式：前端 `TKCreator-web/`（Next.js dev，端口 3000）；后端 `TKCreator-api/`（uvicorn，端口 8000）。
  仓库无 root `package.json` / `scripts/dev.sh`，本轮新增统一 dev 入口以适配平台预览（端口 3000）。
- 环境变量（仅变量名）：
  - 后端必填：`SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_KEY`、`SUPABASE_DB_URL`、`JWT_SECRET`
  - 后端可选/第三方：`SORA2_API_KEY`、`NANO_BANANA_API_KEY`、`FLUX_API_KEY`、`VEO3_API_KEY`、
    `HOST`、`PORT`、`CORS_ORIGINS`、`STORAGE_*`、`ALIYUN_*`、`SMS_*`、`TRIGGER_*`、`TIKTOK_*`、
    `INITIAL_CREDITS`、`CREDITS_EXPIRE_DAYS`、`MAX_CONCURRENT_TASKS`、`TASK_TIMEOUT_SECONDS`、`MOCK_MODE`
  - 前端：`NEXT_PUBLIC_API_URL`、`NEXT_PUBLIC_APP_URL`、`NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`
- 必须真实连接：Supabase（库+存储）、生成通道（兔子/方舟）、对象存储（TOS）。
- 可 Mock/占位：短信、TikTok 发布、支付下单、数字人创建（现状为假数据，本轮不纳入范围）。

## 修改清单（阶段 3）

按风险与收益排序；状态：P=待办、D=开发中、V=已验证。

1. [P] 统一生成通道适配层：`app/services/providers/`（rabbit 兼容适配 + ark 新增），
   兔子通道请求逐字段不变，附回归测试。
2. [P] 方舟图片（同步）+ 视频（异步提交/轮询/下载）；视频三种互斥模式与 role 语义；
   时长取模型允许值；水印显式传参。
3. [P] 生成结果落对象存储（TOS），避免第三方链接过期/本地保存失败；不可用时降级本地并告警。
4. [P] 积分先扣后退：创建前校验+扣减（同 RPC），失败/取消退还；任务取消接口 `DELETE /tasks/{id}`。
5. [P] 失败明确提示：失败落库 `error_code/error_message`，接口暴露，前端展示。
6. [P] 素材库页面接入真实后端（`assetsApi`：列表/上传/删除）。
7. [P] 前端视频生成页：三种模式单选、首帧/尾帧明确、参考图 role=reference_image、水印显式。
8. [P] 阻断性缺陷修复：`uuid.uuid4()[:8]` TypeError、`HOST=0.0.0.0` 拼 URL、
   `one_click/viral_clone` 任务类型落库、CORS 允许平台预览域（保留未授权来源拒绝）、
   前端 API base 双前缀风险、忘记密码页硬编码 host。
9. [P] 迁移：`video_tasks.channel` 新列 + `ai_model` 新增方舟模型枚举值。

## 遇到的问题与解决

| 问题 | 解决方式 |
|---|---|
| 沙箱内 git 对 GitHub 的 HTTP/2 POST 卡死，`builder init_eval_repo` 超时 | 用只注入 `http.version=HTTP/1.1` 的 git 包装器（`PATH` 前置）重跑，导入成功 |
| 工作区存在非系统目录 `skills/`（空），`init_eval_repo` 报 WORKSPACE_CONFLICT | 临时移出该空目录后导入，导入完成 |
| 沙箱无 psql / psycopg | 使用 `byted-supabase-cli db query -f` 执行迁移并回查 schema 验证 |

## 未解决事项 / 待人工

- 真实短信通道未接（验证码为 dev 旁路，本轮改为仅在显式 dev 开关下生效）。
- 生产发布需要用户在发布流程中授权与配置生产账号凭据（阶段 6 触发时停下说明）。
- 兔子平台密钥未提供 → 兔子通道真实回归调用跳过，改为契约级回归测试 + 记录缺口。
