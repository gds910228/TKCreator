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
| 5 验证 | 部分完成 | 三轮独立验收已交付（后端复验 7 项；前端浏览器验收 run01 8/10 → run02 12/12 → run03 13/13，D1~D7 全部修复确认）；兔子回归（契约级）通过；方舟真实生成**受阻**（模型未开通）；素材库/积分/取消/失败已真实验证 |
| 6 部署 | 暂停待授权 | 已按发布流程查询生产凭据（未保存）并发起生产账号配置表单；表单在等待窗口内未提交，结果 `outcome=timeout`，流程按约定收尾等用户重新发起 |
| 7 观测与回滚 | 已完成（指标部分受限） | VMP 指标读回 + 人为失败可定位；版本恢复演练见下；平台日志/指标资源未配置（409） |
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

- **方舟模型未开通**（本轮最后一次探测仍返回 `has not activated the model service`）：`Seedream 4.5` / `Seedance 1.0 pro fast` 真实出图/出片无法进行（用户已选择去控制台开通，等待其确认）。
- **正式发布需要用户授权**：生产账号配置表单已发起但未在窗口内提交（`outcome=timeout`）；你回一句即可重新发起同一张表，随后继续选版本 → 资源 → 发布 → 线上回归。
- 前端最终复测已完成（run 03：13/13 通过，无新增缺陷）；累计缺陷 D1~D7 均已修复并经真实浏览器确认。
- **兔子平台密钥未提供**：兔子通道真实出图/出片回归跳过，已以契约级回归（请求形态逐字段断言）替代并记录缺口。
- 平台日志与平台指标资源未为本项目配置（`search-logs` 返回 409 observability resource is not configured），因此观测改用自建 VMP 指标 + 应用日志。
- P3 已知项：`add_credits` RPC 会把退款计入 `total_earned`（余额正确、累计获得虚高）；建议后续以专用退款 RPC 修正。
- 生产发布前需确认：生产库迁移（不可逆）、生产账号凭据、方舟生产密钥归属。
