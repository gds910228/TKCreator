# TKCreator 迭代进度文件

> 维护规则：每个阶段完成时更新本文件；只记录事实与证据，不写密钥值。

## 起点与当前版本

- 导入方式：`builder init_eval_repo`，源仓库 `https://github.com/gds910228/TKCreator.git`
- 起点版本：`main` @ `05fcfbb4b50d9f588f0acc104e04b15eb8483bb0`
- 本轮最终版本：`main` @ `38f08d2113c934b9c538539464db5c2c3e00930f`（预览与登记版本对应此提交）
  本轮提交序列：`6c6ef174`（主改动）→ `c14acda2`、`c44bc507`、`e6404c1a`（dev 预览入口）→ `58e6f7c5`（认证会话污染修复 + 指标）→ `38f08d21`（接口行为修复）
- 技术栈：Next.js 15（TKCreator-web）+ FastAPI（TKCreator-api）+ 平台托管 Supabase（库/存储）+ 第三方生成通道 api.tu-zi.com（兔子）与新接入的火山方舟

## 阶段状态

| 阶段 | 状态 | 证据 |
|---|---|---|
| 1 导入与识别 | 已完成 | 仓库导入 `state=ready`；结构/技术栈/依赖清单见下 |
| 2 独立审计 | 已完成 | `artifacts/audit_backend.md`（3×P0、7×P1、11×P2）、`artifacts/audit_frontend.md`（1×P0、12×P1、8×P2） |
| 3 制定计划 | 已完成 | "修改清单"章节 + `docs/ADAPTER_CONTRACT.md` |
| 4 实现 | 已完成 | 通道适配层、积分先扣后退/取消/失败、对象存储、素材库接线、水印；见提交序列 |
| 5 验证 | 部分完成 | 三轮独立验收已交付（后端复验 7 项；前端浏览器验收 run01 8/10 → run02 12/12 → run03 13/13，D1~D7 全部修复确认）；兔子回归（契约级）通过；**本轮追加**：方舟图片迁移后直连真实出图成功且应用链路端到端 `completed`（结果落对象存储）；独立 QA 复核已交付（`artifacts/qa_ark_model_migration_verify.md`）；方舟视频真实出片受阻于账户余额门槛 |
| 6 部署 | 进行中 | 生产账号配置表单本轮已由用户提交并校验通过（`outcome=completed`）；生产凭据已保存；后续版本选择与资源方案确认尚未执行 |
| 7 观测与回滚 | 已完成（指标部分受限） | VMP 指标读回 + 人为失败可定位；版本恢复演练见下；平台日志/指标资源未配置（409） |
| 8 方舟模型迁移（本轮） | 图片已完成 / 视频受阻 | 官方下线公告核对 + 模型迁移 + 尺寸映射 + 前端入口；见下“本轮（方舟模型迁移）” |
| 8 最终报告 | 已完成 | `docs/FINAL_REPORT.md` |

## 环境与依赖（阶段 1 结论）

- 启动方式：`bash scripts/dev.sh`（本轮新增）→ 前端 Next.js 绑定 3000，随后后端 FastAPI 绑定 8000；
  前端把 `/api/v1`、`/uploads`、`/downloads` 同源代理到后端（浏览器只访问一个来源，适配平台内嵌预览）。
- 环境变量（仅变量名）：
  - 后端必填：`SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_KEY`、`SUPABASE_DB_URL`、`JWT_SECRET`
  - 生成通道：`SORA2_API_KEY`、`NANO_BANANA_API_KEY`、`FLUX_API_KEY`（兔子）；`ARK_API_KEY`、`ARK_BASE_URL`、`ARK_IMAGE_MODEL`、`ARK_VIDEO_MODEL`（方舟）
  - 存储/观测：`VMP_WRITE_ENDPOINT`、`VMP_QUERY_ENDPOINT`、`VMP_BEARER_TOKEN`、`TOS_*`、`VOLC_PROJECT_*`
  - 运行开关：`GENERATION_DEFAULT_CHANNEL`、`GENERATION_WATERMARK`、`DEV_SMS_CODE_ENABLED`、`CORS_ORIGINS`、`MAX_CONCURRENT_TASKS`、`TASK_TIMEOUT_SECONDS`
  - 前端：`NEXT_PUBLIC_API_URL`（默认留空=同源代理）、`NEXT_PUBLIC_APP_URL`、`NEXT_PUBLIC_SUPABASE_*`
- 平台 dev 资源（本轮创建）：Supabase 工作区（库+Storage）、TOS bucket（未使用，结果改落 Supabase Storage）、VMP 工作区（应用指标）

## 修改清单（阶段 3 → 实施结果）

| # | 目标 | 状态 | 证据 |
|---|---|---|---|
| 1 | 统一生成通道 + 方舟图片/视频；兔子行为不变 + 回归 | 已完成（真实生成受阻） | `app/services/providers/*`；兔子契约测试断言请求字段集合无新增；方舟真实调用被"模型未开通"阻塞 |
| 2 | 素材库页面接入真实后端 | 已完成 | 上传返回对象存储 URL、读回字节一致、列表/删除生效（接口级真实验证） |
| 3 | 积分先扣后退 + 取消可用 + 失败明确提示 | 已完成 | 失败任务：usage+refund 流水、余额回到 20；终态取消返回 409；失败任务三处接口均含 error_message |
| 4 | 生成结果落对象存储 | 已完成 | 结果与素材写入 `tkcreator-generated`（public bucket），长期 URL |
| 5 | 显式水印参数 | 已完成 | 方舟请求体始终显式带 `watermark`；前端开关显式提交；兔子请求不加字段 |
| 6 | 阻断性缺陷修复 | 已完成 | uuid 下标崩溃、`HOST=0.0.0.0` 拼 URL、one_click/viral_clone 类型落库、CORS 允许本项目预览域、前端 API base 双前缀、忘记密码写死 host、任务响应缺字段、下载白名单动态含存储域、素材删除越权、验证码固定值仅 DEV 开关生效、删除未命中返回 404、非法 UUID 返回 404 |
| 7 | 迁移 | 已完成 | `video_tasks.channel` + `ai_model` 方舟模型枚举值，已在 dev 库执行并回查 |
| 8 | 方舟模型退役迁移（图片 → `doubao-seedream-5-0-pro-260628`，视频 → `doubao-seedance-2-0-mini-260615`）+ 比例尺寸映射 + 前端模型入口 | 图片已完成、视频受阻 | 官方下线公告；`ark.py` 尺寸映射、`durations.py` 4~15s；dev 库枚举回查含两个新值（平台 Supabase CLI）；后端单测 52 通过、前端类型检查通过；图片直连 + 应用链路端到端成功 |
| 9 | 前端同源代理超时修复（长耗时同步生成被 30 秒截断） | 已完成 | `TKCreator-web/next.config.js` 显式 `proxyTimeout`；修复前后端日志出现 `ECONNRESET`/`socket hang up`，修复后同一请求返回 200 且任务 `completed` |
| 10 | 每日额度限流（成本控制） | 已完成 | 新增 `DAILY_TASK_LIMIT_PER_USER`（默认 10）与 `DAILY_TASK_LIMIT_TOTAL`（默认 0=不限）；创建任务前按 UTC+8 当日计数拦截，返回 429 `DAILY_LIMIT_EXCEEDED`；`/generation/config` 暴露两项额度；单测 69 通过；运行时实测 429 且未扣积分 |

## 遇到的问题与解决

| 问题 | 解决方式 |
|---|---|
| 沙箱对 GitHub 的 HTTP/2 POST 卡死，`builder init_eval_repo` 超时 | 用只注入 `http.version=HTTP/1.1` 的 git 包装器（PATH 前置）重跑 |
| 空目录 `skills/` 触发 WORKSPACE_CONFLICT | 临时移出后导入 |
| 无 psql / psycopg | 用 `byted-supabase-cli db query -f` 执行迁移并回查 schema |
| `app/` 缺 `__init__.py`，被 site-packages 同名包遮蔽，后端无法启动 | 补 `app/__init__.py`、`app/core/__init__.py`、`app/schemas/__init__.py` |
| `.env` 中平台变量触发 pydantic forbid | Settings 增加 `extra="ignore"` |
| 共享 Supabase 客户端被登录会话污染 → 注册写入被 RLS 拒绝（500） | `auth_service` 拆分独立 service-role 客户端，登录会话客户端只用于口令校验（独立复验已确认修复） |
| 平台预览被路由到后端（只显示接口 JSON） | dev 入口改为前端先绑定 3000 再启动后端；并加固"复用前端"判断与首页预热 |
| 前端首帧编译瞬时 500 被判为启动失败 | 就绪判定改为"是否应答"+ 预热至 200（最长 90s） |
| VMP 指标推送无效 | `.env` 只被 pydantic 读取、不进进程环境 → 指标改从 `settings` 读取 |

## 未解决事项 / 待人工

- **方舟真实联调现状（图片已完成，视频受阻于余额门槛）**：
  - 图片通道：`doubao-seedream-4-5-251128` 已退役 → 迁移为 `doubao-seedream-5-0-pro-260628` 并已开通；直连真实出图成功，且**应用链路端到端成功**（创建任务 → provider → 对象存储）：任务 `completed`、结果 URL 落在 `tkcreator-generated` 桶；共 2 张成功、1 张因当时的账号欠费失败。
  - 视频通道：`doubao-seedance-1-0-pro-fast` 已退役 → 迁移为 `doubao-seedance-2-0-mini-260615`；充值后**已开通**，直连真实出片成功（4s/720p，任务 `succeeded`，用量 87,300 tokens），并**应用链路端到端成功**（任务 `completed`、117.5 秒、结果落对象存储长期 URL、扣 5 积分）。注：开通后数分钟内数据面存在间歇 `ModelNotOpen`（状态传播延迟），重试即通过。
  - 账号余额时间线（实测）：`0` → `-0.6`（`AccountOverdueError` 403，推理与开通均被拒）→ `0.8`（推理恢复，图片可正常调用）→ `7`（你充值后，视频模型得以开通）。独立 QA 在其复核时段实测图片调用 HTTP 200，与当时的欠费结论不矛盾，属同一账号的时间差。
  - 该项已由你完成：账号充值后视频模型开通并完成真实出片验证。
- **图片同步生成的前端同源代理超时（已修复）**：Next 同源代理默认 30 秒超时会把长耗时的同步图片生成截断（客户端 500，后端实际已完成并落库）。已显式设置代理超时，修复后应用层端到端返回 HTTP 200 / `completed`。
- **独立 QA 复核（本轮）**：单测 52 通过、前端类型检查通过、尺寸/时长断言全通过、界面（生成页新模型可选、console error 0）；公网预览入口 401 `BuilderPreviewInvalid`（受阻，未绕过）；dev 库枚举的间接证据为后端 `/generation/config` 返回新模型 id，直接枚举回查由 Main 通过平台 Supabase CLI 完成。
- 前端最终复测已完成（run 03：13/13 通过，无新增缺陷）；累计缺陷 D1~D7 均已修复并经真实浏览器确认。
- **兔子平台密钥未提供**：兔子通道真实出图/出片回归跳过，已以契约级回归（请求形态逐字段断言）替代并记录缺口。
- 平台日志与平台指标资源未为本项目配置（`search-logs` 返回 409 observability resource is not configured），因此观测改用自建 VMP 指标 + 应用日志。
- P3 已知项：`add_credits` RPC 会把退款计入 `total_earned`（余额正确、累计获得虚高）；建议后续以专用退款 RPC 修正。
- **正式发布（受阻于平台侧资源创建，需平台介入）**：生产凭据已保存；版本选择完成（version 2 / `cd2c1af`）；使用预期（50~100 人/天、≤100 元/月）与资源方案（Supabase + VMP、不建 TOS）均已确认。生产 Supabase 工作区 `adept-beet-ed6d380u` 与 VMP 实例约 2.5 小时后被平台标记为 `create_unknown`（无法确认创建结果、无库连接证书），按发布约定不再重复创建；生产库迁移、生产配置、IGA 发布与线上回归全部停在此步。
- 生产发布前仍需确认：生产库迁移（不可逆）、方舟生产密钥归属；生产 VMP 由用户选择不启用。

## 本轮（方舟模型迁移）

- 触发：上一轮遗留的“两件仍需你操作”重新拉起（生产凭据表单 + 方舟模型开通）。
- 核对口径与证据：
  - `arkcli doctor account`：实名 `verified=true`，余额 `-0.6 CNY`。
  - 官方下线公告（`arkcli docs get .../model-deprecation-notice`）：`doubao-seedream-4-5-251128` → 建议迁移 `doubao-seedream-5-0-pro-260628`；`doubao-seedance-1-0-pro-fast` → 建议迁移 `doubao-seedance-2-0-mini-260615`。
  - `arkcli models activate`：图片新模型 `state=Available`；视频新模型因欠费被拒。
  - 真实图片调用：`POST /api/v3/images/generations` 使用 `doubao-seedream-5-0-pro-260628` + `size=2048x2048` 返回真实结果 URL；`size=1:1` 被拒（`must be 'WIDTHxHEIGHT' or a supported size preset`）→ provider 增加比例到像素的映射。
  - 真实视频调用：`InvalidEndpointOrModel.NotFound`（旧模型退役）；新模型 `ModelNotOpen`（未开通）。
- 代码改动：`app/config.py`、`app/main.py`、`providers/ark.py`（默认模型 + 尺寸映射）、`providers/durations.py`（视频 4~15s）、`app/services/task_service.py`、单测、前端 `types/database.ts` / `lib/api/tasks.ts` / 图片与视频生成页、新增两个迁移文件、`docs/ADAPTER_CONTRACT.md`、联调脚本注释。
- 验证：后端 `pytest` 52 通过；前端 `tsc --noEmit` 通过；dev 库枚举回查含两个新值；本地等价实例浏览器验收 `/generate/image`、`/generate/video` 均 200，模型下拉分别含“方舟 Doubao Seedream 5.0 Pro”“方舟 Doubao Seedance 2.0 Mini”，console error 0、HTTP ≥400 计数 0。
- 公网预览入口：从沙箱直连返回 `401 BuilderPreviewInvalid`（与上一轮一致的环境限制），因此平台内嵌环境的交互验收未完成。
- 本轮提交：`4e4618d`（main，已推送）；代码与文档同属该提交，最终版本号以本文件所在提交为准。

## 本轮（第二轮：方舟接通与代理超时修复）

- 触发：独立 QA 复核报告（`artifacts/qa_ark_model_migration_verify.md`）与账号状态变化。
- 修正记录：上一轮记录的“账号欠费 -0.6 CNY”为当时实测，但**已恢复**（现为 +0.8 CNY）；独立 QA 在其时段实测图片调用 200，两结论均成立、属时间差，已在“未解决事项”中更正。
- 新发现与修复：应用层端到端图片生成经同源代理返回 500（耗时 31.5s），根因是 Next 同源代理默认 30 秒超时；显式设置 `experimental.proxyTimeout=300000` 后同请求返回 200、任务 `completed`。
- 验证证据：任务列表回查显示 3 条方舟图片任务——2 条 `completed`（`doubao-seedream-5-0-pro-260628`，结果 URL 为 Supabase Storage 公共桶）、1 条 `failed`（当时的 `IMAGE_GENERATION_FAILED`）；账户余额 `0.8 CNY`；视频模型 `doubao-seedance-2-0-mini-260615` 仍为 `Unavailable`（开通被拒：低于下单预留金额）。
- QA 报告发布：QA 子线程无 `artifact_publish` 能力，由 Main 以 `intermediate` 模式代为提交。

## 本轮（第三轮：视频通道验证与生产资源创建）

- 用户诉求：继续发布 + 验证视频通道可用性（已完成账号充值）。
- 视频通道：`doubao-seedance-2-0-mini` 开通成功（`arkcli models activate` → Available）；直连 4s/720p 任务 `succeeded`；应用层任务 `completed`（117.5 秒），结果 URL 落对象存储；单条成本实测 87,300 tokens ≈ 1.22 元（0.014 元/千 tokens）。
- 发布流程进度（`builder-app-publish-ma`）：
  1. 生产凭据：已保存（`has_prod_credential=true`）。
  2. 版本选择：表单完成 —— `version_number=2`、`main` @ `cd2c1af8ae5ee3e32b3a33e5fb123643e2d26018`、`is_first_deployment=true`。
  3. 使用预期：约 50~100 人/天、≤100 元/月。
  4. 资源方案（已获确认）：新建 Supabase 生产工作区 + VMP 生产工作区；不新建 TOS；云服务开通状态查询：`tls=false`、`vmp=false`、`knowledge_base=false`。
  5. 资源创建：Supabase 生产工作区 `adept-beet-ed6d380u`（`requirement` 引擎 `Supabase_1_24`，WorkspaceName `tkcreator-prod`）状态仍为 `creating`（发起后约 1 小时未完成，`projects start` 返回 `OperationDenied_InvalidWorkspaceStatus`）；VMP 生产工作区同样处于 `creating`，且账号侧未开通 VMP 服务。
- 未完成（待工作区就绪后继续）：生产库迁移与枚举回查、生产环境变量配置、IGA 应用托管发布、线上回归。
- 生产登录：短信通道未接入，用户选择“先上线、人工开通账号”；已收集 3 个手机号；初始密码策略为随机生成（交付通道尚未确定）。

## 本轮（第四轮：每日额度限流）

- 用户决定：不启用 VMP；允许在对话中给出生产账号初始密码；用积分/每日额度限制用量。
- 实现（RD 交付、Main 复核）：新增 `DAILY_TASK_LIMIT_PER_USER: int = 10`、`DAILY_TASK_LIMIT_TOTAL: int = 0`；创建任务前按 Asia/Shanghai 当日（`video_tasks`，图片/视频合并计）校验，达上限抛 `AIServiceException(DAILY_LIMIT_EXCEEDED, 429)`；计数查询失败 fail-open 并记录日志；`/api/v1/generation/config` 暴露两项额度。
- 验证：全量单测 69 通过（Main 独立复跑）；运行时把开发额度临时设为 1 后实测 429 + 文案“个人今日生成额度已用尽（今日已创建 9 次，上限 1 次/天），请明天再试”，积分未扣减；随后恢复默认 10/0。
- Main 自定义修正：提示由“（x/y）”改为“今日已创建 N 次，上限 M 次/天”，并同步更新断言（额度下调导致计数大于上限时更清晰）。
- 成本口径（RD 报告结论）：按方舟现价 ≤100 元/月 仅够全站约 3~11 次生成/天，与 50~100 人/天不可兼得；建议生产 `PER_USER=10`、`TOTAL=5`（混合负载约 86 元/月），或按推广节奏再调。

## 本轮（第五轮：生产 Supabase 工作区故障排查与生产配置）

- 用户诉求：想办法解决生产库 Supabase 的问题并继续发布。
- 根因（平台侧，非代码问题）：生产 Supabase 工作区 `adept-beet-ed6d380u`（WorkspaceName `tkcreator-prod`）**创建出来但没有默认分支**——`branches list` 为空、`branches get-default` 报 “failed to resolve default branch”，因此没有可用的 Postgres 连接；平台资源台账随后将该实例标为 `create_unknown`（无法确认创建结果，`app_env` 为空）。
- 依次尝试且均被平台拒绝（保留原始错误码作为证据）：
  1. `projects start` → `OperationDenied_InvalidWorkspaceStatus`（工作区状态不支持）；
  2. `projects wake` → 同样因缺少默认分支失败；
  3. `branches create main` → `WorkspaceStatusNotMatch`；
  4. `projects delete --workspace-id …` → BFF HTTP 409；
  5. 资源台账 `delete`（默认与 `--force-cleanup`）→ BFF `1000009 resource creation result requires manual verification before deletion`；
  6. 重新 `create` 生产 Supabase（WorkspaceName `tkcreator-prod-v2`）→ BFF `1000005 instance count exceeds quota: type=supabase existing=1 max=1`（每环境配额 1，旧实例占用额度）。
- 结论：清理/重建都需要**平台侧人工核查**该未知结果的实例，代理侧无法自行解除；发布仍停在第五步的资源就绪条件。
- 已完成且不依赖数据库的生产配置（`env add --env prod`，共 18 项，密钥值从文件内构造、未在输出中回显）：`APP_NAME` / `DEBUG` / `HOST` / `PORT` / `API_PREFIX` / `MOCK_MODE` / `DEV_SMS_CODE_ENABLED=false` / `GENERATION_DEFAULT_CHANNEL=ark` / `GENERATION_WATERMARK=false` / `MAX_CONCURRENT_TASKS` / `TASK_TIMEOUT_SECONDS` / `DAILY_TASK_LIMIT_PER_USER=10` / `DAILY_TASK_LIMIT_TOTAL=5` / `ARK_API_KEY` / `ARK_BASE_URL` / `ARK_IMAGE_MODEL` / `ARK_VIDEO_MODEL` / `JWT_SECRET`。
- 仍缺（数据库就绪后补齐）：`SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_KEY` / `SUPABASE_DB_URL`（来自生产工作区证书）；随后执行生产库迁移（6 个 SQL，按时间顺序）与 IGA 发布。
- 待用户决定：`DAILY_TASK_LIMIT_TOTAL` 已按预算建议设为 5（约 86 元/月）；若要放宽，改一个数即可。

## 本轮（第六轮：失败生产 Supabase 实例的核查与清理尝试）

- 用户诉求：在 Builder 资源/环境页面核查并清理这条失败的生产 Supabase 实例；要求给出人工核查入口，或授权代理自主执行。
- 本轮只读核查（证据）：
  - `builder.sh list <project_id> --env prod` → Supabase `resource_uuid=dfa1eeae-2817-415a-bf6a-cefe81265377`（`external_id=adept-beet-ed6d380u`、`workspace_name=tkcreator-prod`、`region=cn-beijing`）状态已由 `creating` 固化为 `create_unknown`；VMP `4dff8a13-e36a-4f95-8314-3b957963ffbc` 亦为 `create_unknown`（`external_id` 为空）。
  - `byted-supabase-cli projects list --builder-env prod` → 同一 workspace status=`create_unknown`、`app_env` 为空（无任何连接证书）。
  - `byted-supabase-cli branches list --workspace-id adept-beet-ed6d380u --builder-env prod` → 空表（无分支、无默认分支）。
  - 对照：`list --env dev` 的 supabase / tos / vmp 均为 `enable`，开发与预览不受影响。
  - 数据面结论：该实例从未可用、生产库迁移从未执行，**无业务数据**，清理无数据损失。
- 本轮清理尝试（被平台拒绝，保留原始返回）：
  - `builder.sh delete <project_id> dfa1eeae-2817-415a-bf6a-cefe81265377 --force-cleanup` → `code=1000009 resource creation result requires manual verification before deletion; deletion was not accepted`（`request_id=1fa2c84f706400af9e6e6e2c3203d1b6`）。
  - 上一轮的默认语义删除与云侧 `projects delete` 同样返回 `1000009`（云侧 `HTTP 409`，`request_id=ded7519802b047a33c72690bae66c8af`）；重新 `create` 返回 `1000005`（`type=supabase existing=1 max=1`）。
  - 结论：删除闸需平台侧对该 `create_unknown` 实例完成人工核查后放行，代理侧无可用入口可绕开（也不应绕开）。
- 交付：人工核查材料已整理为 `artifacts/prod_supabase_create_unknown_cleanup_request.md`（含证据表、期望与实际行为、原因假设、放行后动作与验收标准）；用户侧可先行自查的官方入口：火山引擎 AI 原生数据库管理平台（Supabase 版）控制台 `https://console.volcengine.com/aidap`（来源：官方文档 `https://www.volcengine.com/docs/87275/2105761`）。
- 放行后待执行（已就绪）：台账删除并回读 → 复核配额 → 重建 `tkcreator-prod-v2` 生产工作区 → 补 4 项 Supabase 生产变量 → 生产库 6 个迁移 SQL → 版本选择与 IGA 发布 → 线上回归。


## 本轮（第七轮：云端删除已确认，平台核查闸仍未放行）

- 用户诉求：已在火山引擎控制台手动删除 `adept-beet-ed6d380u`，资源已释放；要求继续发布、重建 Supabase 及后续发布所需资源。
- 本轮实测（保留原始返回）：
  - 云侧复核：`computes list --workspace-id adept-beet-ed6d380u --builder-env prod` 与 `branches list …` 均返回 `DescribeWorkspaceDetail: WorkspaceNotFound`（HTTP 404，Request ID `202612212119159B0EEC48EFAD9408A4BA-f516a4` / `20261221211915D290C8914A1FD107ED8A-54e93e`）→ **用户控制台删除已在云侧生效**。
  - 台账 `list --env prod`：supabase `dfa1eeae-2817-415a-bf6a-cefe81265377` 仍为 `create_unknown`，证书仅 `{region, workspace_id, workspace_name}`、无 `app_env`；vmp `4dff8a13-e36a-4f95-8314-3b957963ffbc` 同为 `create_unknown`（`external_id` 为空）。
  - 台账删除（默认语义 `delete`）→ `code=1000009 resource creation result requires manual verification before deletion`（`request_id=6ef9e8b7c3c3cb2fbcb65744cb30fe94`）；`--force-cleanup` → 同样 `1000009`（`request_id=947e0d4b7c82bb1923791bc2450acecd`）。
  - 重建尝试（`create … supabase --env prod --requirement {"EngineVersion":"Supabase_1_24","WorkspaceName":"tkcreator-prod-v2"}`）→ `code=1000005 instance count exceeds quota: type=supabase existing=1 max=1`（`request_id=9803f5276c7373644ffb625aa26c86b4`）；加 `force_create:true` 仍被拒（`request_id=b893931ad568caa3f7b8b7ceba9ec3af`）。
  - 平台接口能力探测：`POST /homepage/open/v1/builder/project/verify_resource` → HTTP 404 Not Found（OpenAPI 未暴露资源核查动作）；`builder.sh delete` 仅支持 `--force-cleanup [true|false]`，无核查参数。
  - 结论：配额按台账记录计数，`create_unknown` 残留记录须由**平台侧完成人工核查后放行删除**；代理侧无可用（也不应使用）的绕开入口。发布仍停在第五步资源就绪条件。
- 应用配置面复核（不依赖数据库的部分）：`TKCreator-api/app/config.py` 读取 `SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_KEY` / `SUPABASE_DB_URL`（`VMP_WRITE_ENDPOINT` / `VMP_QUERY_ENDPOINT` 为可选指标项）；`supabase/migrations` 共 6 个 SQL（`20260211000000_initial_schema.sql` → `20261221000003_add_seedance_2_0_mini.sql`），放行后按时间顺序执行。
- 已核实来源的官方介入入口：火山引擎控制台「支持 > 创建工单」（来源 `https://www.volcengine.cn/docs/84295`、`https://www.volcengine.com/docs/6581/81332`）；AIDAP 控制台 `https://console.volcengine.com/aidap`。
- 交付：核查材料更新为 `artifacts/prod_supabase_create_unknown_cleanup_request.md`（新增 E10–E16 证据，含云侧 404 复核、本轮删除/重建被拒的 request_id、平台核查接口不存在）。
- 本轮未改动应用代码，dev 预览与线上发布均无新增变更。

## 本轮（第八轮：登记用户手工创建的生产工作区，核查凭证通道）

- 用户诉求：Supabase 资源已创建好（工作区 `magic-maple-a73f83aj`），要求继续发布。
- 本轮实测：
  - 云侧工作区健康：`computes list` 显示 compute 已 Active；`branches get-default` → `br-droll-char-e485fcc0`（`main`，`Ready`）；`projects list --builder-env prod` → `workspace_status=Ready`、`auth={supabase: jwt, postgres: password}`。
  - 台账登记：`builder.sh register <pid> supabase --env prod --external-id magic-maple-a73f83aj --certificate '{workspace_id,branch_id,region,workspace_status}'` → `code=0`、`data.instance.status=enable`（uuid `6a6b7243-b60c-468b-a8f9-56c128e9346f`），但 `app_env` 为空。
  - 凭证通道核查（四路均未获得可用生产凭据）：
    1. `builder.sh usage --env prod --types supabase` → `fields.reason="no supabase_url / service_role_key"`；
    2. `byted-supabase-cli db connection-string --workspace-id magic-maple-a73f83aj --builder-env prod`（含 `--region`、`--branch-id` 变体）→ `AccountPermissionDenied`：账户 2101499038 无 `DescribeDBAccountConnection` 权限；
    3. `byted-supabase-cli projects api-keys …`（json / pretty / env 三种格式）→ 密钥值均为 11 字符脱敏值，不是可用密钥；
    4. 平台发布表单类型仅 `cloud_credentials / deployment_config / filed_domain_bind / certificate_config`，无提交环境变量值的私密表单；`create`（带既有工作区名）仍 `1000005 existing=2 max=1`（配额按台账计数，登记记录也占额）。
  - 结论：外部手工创建 + 登记的工作区**拿不到连接证书**；应用的生产 Supabase 配置只能来自平台自己创建的资源（`create_resource` 返回的 `app_env`）。
  - 处置：已按默认语义删除本轮登记记录（不触发云侧删除），台账恢复为仅残留 `create_unknown` 记录，配额复测 `existing=1 max=1`；用户手工创建的工作区 `magic-maple-a73f83aj` 未受影响（若走平台创建路径，可在控制台删除以免重复计费）。
  - 残留记录删除闸本轮再次实测仍为 `code=1000009`（`request_id=2202cf29793ccc77b66ad140e1c1442a`）；其云侧资源已确认不存在（`WorkspaceNotFound`，见第七轮 E10/E11）。
- 未完成：生产 Supabase 工作区就绪、4 项生产变量、6 个生产库迁移 SQL、线上发布与线上回归。
- 本轮未改动应用代码。

## 本轮（成果已同步推送到用户 GitHub 仓库）

- 需求：把当前修改成果推送到用户指定的 GitHub 仓库 `git@github.com:gds910228/TKCreator.git`（公开仓库，分支 `main`）。
- 历史关系：GitHub 远端 `main` 顶端 `05fcfbb4b50d9f588f0acc104e04b15eb8483bb0` 是本地 HEAD 的祖先 → 属**快进推送**，未改写、未强推远端历史。
- 执行结果：`git push github main` → `05fcfbb..2026e96  main -> main`，共 22 个提交。
- 回读校验：`git ls-remote github refs/heads/main` = `2026e960e456b7ac0853be5639bf8c60dd27f850`，与本地 `HEAD` 及平台 `origin/main` 三方一致。
- 鉴权方式：该仓库的部署密钥（私钥仅保存在沙箱内、权限限定此仓库且含写入权限；对话与仓库内均不落任何密钥）。平台 `origin` 保持不变。
- 本次同步内容：相对 GitHub 远端共 54 个文件（后端与前端代码、迁移脚本、脚本工具、文档）；敏感扫描未发现新增 `.env` 或密钥文件，唯一命中凭证特征的 3 个文件与远端原有内容一致。
- 备注：SSH 22 端口在沙箱内不可达，推送走 SSH 443 通道。
- 本轮无应用代码改动（仅记录与文档），因此未登记新的开发版本。
