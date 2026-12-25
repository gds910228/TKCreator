4 个探索代理全部返回，交叉核对完成。以下是整理后的完整报告。

---

# TKCreator 现状整理（Builder 导入前交接底稿）

> 基准：当前 `main` 分支代码实证（最后一次提交 `ee4fcce`，2026-03-12），已修正文档夸大部分（如 progress.txt 宣称“全部完成”与代码不符，以下以代码为准）。

## 1. 功能清单

### ✅ 可演示（代码实证，端到端真实）

| 功能         | 入口                                      | 说明                                                                                                    |
| ---------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 注册/登录/改密   | `/login` `/register` `/forgot-password` | 真实 JWT + Supabase Auth；短信验证码是 Mock（万能码 `123456`），密码登录完全真实                                             |
| AI 视频生成    | `/generate/video`                       | Sora2 / Sora2-Pro / Veo3 / Veo3.1 / Veo3.1-Pro / Veo3.1-components，支持首尾帧+多参考图上传，真实对接兔子平台，提交→轮询→下载全链路通 |
| AI 图片生成    | `/generate/image`                       | Nano Banana 全系 + Flux 全系，参考图 ≤3 张（base64）、并发 1–4 张，真实可用                                               |
| 工作台        | `/dashboard` `/tasks/[id]`              | 任务列表、3 秒轮询状态、单个/批量下载、代理下载，均真实                                                                         |
| 素材上传（生成页内） | 生成页                                     | Supabase Storage 真实上传                                                                                 |
| 积分余额/流水查看  | `/profile` `/profile/credits`           | 只读真实；注册送 20 积分                                                                                        |

**真正能演示的闭环只有一条**：注册 → 上传参考图 → 出图/出视频 → 工作台轮询 → 下载。

### ⚠️ 能跑但有明显 bug（每条均有 file:line 实证）

1. **积分永不扣减** — `TKCreator-api/app/services/task_service.py:48` 有 `TODO`，`deduct_credits` RPC 定义了但全仓无调用点。生成一律“免费”，积分流水与任务对不上。
2. **图片本地保存必失败** — `task_service.py:171` 写了 `uuid.uuid4()[:8]`（UUID 不可下标，运行时 TypeError），异常被吞掉后静默降级为远程 URL；**Flux 的 URL 约 1 小时过期，之后生成的图片全部失效**。
3. **任务取消/删除 405** — 前端调 `DELETE /api/v1/tasks/{id}`，后端只有 4 个 GET/POST 端点，Dashboard 取消按钮全部失效。
4. **鉴权可绕过** — 万能验证码 `123456` 恒真，且 send-code 接口直接返回 `dev_code`，无环境门控。
5. **一键成片是假链路** — 模板、数字人、quantity 参数进后端后被全部忽略，实际等于一次普通文生视频。
6. **爆款复刻是假链路** — 后端不读 `reference_video_url`，产品图“上传”生成 `https://example.com/...` 假 URL，AI 根本拉取不到。
7. **数字人 Mock** — 后端 sleep 5 秒写假 URL；前端 `/digital-humans` 页面也没调后端 API（后端 4 个端点闲置）。
8. **素材库页面前后端脱节** — 后端 assets 5 个端点真实可用、前端 API client 完整，但 `/assets` 页面用的是硬编码假数据 + setTimeout 假上传。**接线即可用，是最大的低垂果实。**
9. 其他：base64 参考图整段写进 DB（单行可达数 MB）；多张生成部分失败被静默忽略；CORS 硬编码 localhost；端口三处不一致（3000/3001/8010 fallback）。

### ❌ 尚未开发 / 纯占位

- **TikTok 发布**：全 Mock（内存 dict + 假 token + 假发布），无官方 API 授权（需企业资质，审核 1–4 周）。
- **支付/充值/订单**：0%。`/pricing` 购买按钮跳转的 checkout 页不存在（404）；orders 页是写死的 mockOrders。
- **逆向提示词**、**优秀案例**、旧版 `/tasks` `/tasks/new` 页：全是写死的假数据。
- **产品库**：DB 有 `products` 表但无 API 无页面；**模板系统**、**数据分析**、**团队协作**：0%。
- **短信真实发送**：只有控制台打印。
- **死代码可删**：`TKCreator-tasks/`（废弃的 Trigger.dev 原型，构建必报错，progress.txt 明确记载弃用）、`openclaw-web/`（只剩一个 .next/trace 残留文件）。

## 2. 技术栈、结构、运行方式

```
D:\WorkProjects\AI\tiktok
├── TKCreator-web/    Next.js 15 (App Router) + React 18 + TS + Tailwind + Radix/shadcn + zustand  ← 活跃前端
├── TKCreator-api/    FastAPI 0.109 + Python 3.11 + supabase-py + JWT + httpx  ← 活跃后端
├── TKCreator-tasks/  Trigger.dev 原型 → 已废弃，可删
├── openclaw-web/     旧项目名残留空壳，可删
├── supabase/migrations/  3 个 SQL（10 张表 + 积分 RPC + RLS）
└── docs/             启动指南、测试报告、存储对比等 9 份文档
```

- **数据库**：云端 Supabase Postgres，后端走 Supabase SDK（service_role key），无本地 DB；SQLAlchemy/alembic 是死依赖。前端不直连 DB。
- **对象存储**：上传素材走 Supabase Storage；生成结果落本地磁盘 `TKCreator-api/public/uploads/`。OSS/S3 仅存在于文档规划。
- **能否一条命令启动：不能。** 差距：① `init.sh` 硬编码 macOS 路径且 Windows 跑不通；② 后端强依赖云端 Supabase，`.env` 缺失即崩溃（MOCK_MODE 只覆盖 auth，其他 service 在 import 时就建连）；③ 数据库 schema 需手动在 Supabase SQL Editor 执行 3 个 SQL，无 seed、无 config.toml；④ 无 docker-compose/Makefile，前后端要分别起；⑤ 端口三处不一致。
- 本机现实启动路径（`.env` 已存在真实密钥，当前可直接跑）：后端 `uvicorn app.main:app --reload --port 8000`，前端 `npm run dev`（:3000）。

## 3. 外部服务依赖：必须真实 vs 可 Mock

| 服务                                  | 状态                                             | 结论                                        |
| ----------------------------------- | ---------------------------------------------- | ----------------------------------------- |
| **兔子平台 API**（`api.tu-zi.com`，第三方聚合） | 真实接入，3 个 key 已配                                | **硬依赖**——图片/视频全部走它，且产生真实美元成本              |
| **Supabase**（认证+DB+Storage）         | 真实接入                                           | **硬依赖**（`MOCK_MODE=true` 有内存兜底，可演示但数据不落库） |
| 本地磁盘存储                              | 已实现                                            | 零外部依赖，可保留                                 |
| TikTok 官方 API                       | 纯 Mock（只拼授权 URL 字符串）                           | 可 Mock（现在就是），真实接入需企业资质授权                  |
| 支付（微信/支付宝/Stripe）                   | 不存在                                            | 可 Mock                                    |
| 阿里云短信                               | 万能码 Mock                                       | 可 Mock                                    |
| Trigger.dev                         | 未接线                                            | 建议直接绕过/删除                                 |
| 数字人生成                               | sleep 假完成（tu-zi 不提供数字人，文档已调研 D-IDOL/HeyGen 方案） | 可 Mock                                    |

## 4. 生成模型、单次成本与耗时

换算：充值比例 $1≈¥0.7；自售 ¥79.2=1000 积分 → **1 积分 ≈ ¥0.0792**（成本数据来自最近定价 commits `fc19fec`/`ee4fcce`，按兔子平台实际成本核算）。

**视频**（异步：提交即返回 task id，前端 2–3 秒轮询一次，总超时 600s；代码未记录实测生成耗时，按 600s 上限设计）：

| 模型                                | 积分  | 兔子成本/次       | 备注                     |
| --------------------------------- | --- | ------------ | ---------------------- |
| sora-2（引流款）                       | 2   | ≈¥0.07（$0.1） | 10/15/25s 三档同价         |
| veo3 / veo3.1 / veo3.1-components | 11  | ≈¥0.7（$1）    | veo3.1 强制 8s，支持首尾帧/参考图 |
| sora-2-pro                        | 42  | ≈¥2.8（$4）    |                        |
| veo3.1-pro                        | 53  | ≈¥3.5（$5）    |                        |

**图片**（同步阻塞单次 HTTP，超时 300s；多张 = 并发 N 次调用）：

| 模型                                    | 积分  | 兔子成本/张                  |
| ------------------------------------- | --- | ----------------------- |
| nano-banana                           | 1   | ≈¥0.04                  |
| nano-banana-2                         | 3   | ≈¥0.18                  |
| nano-banana-pro / -2k                 | 4   | ≈¥0.25                  |
| nano-banana-pro-4k / flux-kontext-max | 6   | ≈¥0.25 / ¥0.28          |
| flux-kontext-pro                      | 3   | ≈¥0.14（结果 URL 约 1 小时过期） |

## 5. 敏感信息：导入 Builder 前必须清理

- **已进 git 历史（唯一真实泄露）**：[docs/STARTUP_GUIDE-TKCreator 项目启动指南.md](D:\WorkProjects\AI\tiktok\docs\STARTUP_GUIDE-TKCreator 项目启动指南.md) 第 30/130/156 行含 **3 处真实 Supabase DB 连接串+明文密码**（`5zP8…`）。需替换为占位符；若连历史一起迁移，需剔除该文件或重写历史，且**该密码应视为已泄露、去 Supabase 轮换**。
- **磁盘上有但未追踪（复制目录会一起带走）**：`TKCreator-api/.env`（service_role 特权 key、第 2 套 DB 密码、4 个 AI API key 全是真实值）、`TKCreator-web/.env.local`（真实 anon key）、`TKCreator-api/public/uploads/`（9 张用户/生成图片）、`screenshots/`（49 张 17MB）。导入时必须排除。
- 建议顺手清理：docs/migrations 中两处 Supabase 项目 ID、`CLAUDE.md` 个人路径、`venv/`、`node_modules/`、`.next/`。
- **干净的部分**：全部源码、3 个 migration SQL（纯 schema 无用户数据）、两个 `.env.example`；追踪文件中无任何 `sk-`/云厂商密钥命中；`.env` 从未提交过 git（已验证）。

## 6. 建议让 Builder 优先补齐的 3 个功能

1. **素材库接线 + 产品库**：后端 assets API 和 `products` 表都已就绪，前端却在用假数据——把 `/assets` 接到真实 API、补产品录入/选择，是一键成片“输入商品”前提，改动最小、收益最大。
2. **任务队列与积分闭环**：真实调用 `deduct_credits`（先扣后生成、失败退回）、补 `DELETE /tasks/{id}`、服务端状态机替代纯前端轮询、失败重试与超时兜底——这是把“能演示”变成“能运营”的关键，替代已废弃的 Trigger.dev。
3. **一键成片真实化（脚本→分镜→合成）**：接兔子平台的 chat/completions 做文案/分镜生成（文档已有方案，Gemini 路线单次约 ¥0.13），把模板/数字人参数真正传到生成链路，加视频拼接合成。TikTok 发布建议后置——卡在官方授权（企业资质、1–4 周审核），不是 Builder 能解决的。

## 7. 建议的可验收目标

你举的例子（“商品图+卖点 → 3 条脚本 + 1 个短视频”）需要先补文案链路才能达成，建议拆成两级验收：

- **G1（现有代码修复后即可验收，适合先检验 Builder 排障/接线能力）**：登录 → 上传 1 张商品图 → 用 nano-banana-pro 生成 3 张图并**自动保存进素材库** → 从素材库选图作为参考图生成 1 条 veo3.1 视频 → 工作台可见、可下载、可从素材库重新发起。硬指标：积分按定价真实扣减且失败退回；任务可取消；部分失败有明确提示。
- **G2（需 Builder 开发后验收）**：输入商品图 + 卖点文案 → 自动产出 3 条带货脚本（每条含分镜 prompt）→ 每条脚本一键生成 1 个短视频 → 全部产物入素材库、可重新生成。硬指标：端到端成功率 ≥2/3、总耗时 ≤10 分钟、产物持久化（重启后不丢）。

## 8. 已知问题清单（可直接当 Builder 排障考题）

这些大多有 git 修复史或代码实证，是检验真实排障能力的好案例：

| #   | 问题                                 | 证据/出处                                                                                                          |
| --- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1   | 生成慢 + 504 超时                       | commit `df29c33`（曾加图片压缩与超时优化）；图片同步等 300s、视频总超时 600s                                                            |
| 2   | 失败没提示                              | 多张生成部分失败静默（`task_service.py:137-179`）；本地保存 TypeError 被吞（:171）                                                  |
| 3   | 任务状态不一致                            | 状态全靠前端轮询、无服务端回调；取消按钮 405；不扣积分导致 `credits_cost` 与余额脱节                                                           |
| 4   | 下载系列坑（历史考题）                        | 下载变打开图片（`43fa010`）、批量下载文件名覆盖（`9a75b33`）、下载跳登录页/自动登出（`9a75b33`/`46ff06b`）、远程 URL CORS（`8e15c2a`→后端代理 `66a95f3`） |
| 5   | Flux URL 1 小时过期导致图片全失效             | 本地保存失败 + `ai_generation_service.py:230` 注释                                                                     |
| 6   | 前端上传按钮无反应 / React.Children.only    | commits `1baa6bb`→`bafa24c` 反复修复                                                                               |
| 7   | API 401/CORS credentials/路径 404 系列 | `0e40ad3`、`89e8cfe`、`a679f50`                                                                                  |
| 8   | 文案与实际不符                            | `/pricing` FAQ 还是旧模型旧定价（无 veo-fast）；checkout 页 404                                                             |
| 9   | base64 参考图撑爆 DB 行                  | `task_service.py:204-209`                                                                                      |

---

**一句话总结**：项目前端 UI 完整、后端骨架完整，真正跑通的只有“出图/出视频”一条链路；商业化闭环为零（不扣积分、无支付）；导入 Builder 前要清掉 `.env`/`.env.local`/上传图片/启动指南里的 DB 密码（并轮换该密码），删掉 `TKCreator-tasks` 和 `openclaw-web` 两个死目录。如果需要，我可以把这份报告写成 `docs/` 下的交接文档，或者直接动手做 G1 验收目标里的修复。
