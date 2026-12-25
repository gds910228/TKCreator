# 生成通道适配契约（v1）

本轮迭代把"第三方生成通道"抽象为可插拔 Provider，目标是：新增火山方舟（ark）通道，
同时保证既有兔子（rabbit，api.tu-zi.com）通道行为与改动前**逐请求一致**。

## 1. 通道标识

- `channel` 取值：`"rabbit"`（默认，现状行为）、`"ark"`（新增）。
- 默认通道由 `settings.GENERATION_DEFAULT_CHANNEL` 决定，请求可通过 `input_params.channel` 覆盖。
- 任务行记录通道：`video_tasks.channel text NOT NULL DEFAULT 'rabbit'`（新增列，见迁移）。
- 模型标识仍写入 `video_tasks.model`（`ai_model` 枚举需新增方舟模型值）。

## 2. Python 接口（`TKCreator-api/app/services/providers/base.py`）

```python
@dataclass ImageGenRequest:
    prompt: str
    model: str
    size: str                      # 比例或像素，解释权归 provider
    reference_images: list[str] = []   # URL 或 dataURL
    watermark: bool | None = None      # None = 由 provider 使用显式默认值

@dataclass ImageGenResult:
    urls: list[str]
    raw: dict
    provider_task_id: str | None = None

@dataclass VideoGenRequest:
    prompt: str
    model: str
    size: str
    mode: str                      # "first_frame" | "first_last" | "reference_images"
    duration_seconds: int | None   # 必须落在模型允许集合内；None = 由 provider 取模型允许的最小值
    first_frame_url: str | None = None
    last_frame_url: str | None = None
    reference_image_urls: list[str] = []
    watermark: bool | None = None

@dataclass VideoSubmitResult:
    external_id: str
    raw_status: str
    raw: dict

@dataclass VideoPollResult:
    status: str                    # pending | queued | processing | completed | failed
    video_url: str | None = None
    progress: int = 0
    error: str | None = None
    raw: dict = field(default_factory=dict)

class GenerationProvider(Protocol):
    channel: str
    async def generate_image(self, request: ImageGenRequest) -> ImageGenResult: ...
    async def submit_video(self, request: VideoGenRequest) -> VideoSubmitResult: ...
    async def get_video(self, external_id: str) -> VideoPollResult: ...
    async def download(self, url: str) -> bytes: ...
```

注册表：`app/services/providers/registry.py` 提供 `get_provider(channel: str | None = None) -> GenerationProvider`，
未知通道抛 `AppException`（400）。

## 3. rabbit（兔子）通道兼容红线

- `providers/rabbit.py` **必须复用** `app/services/ai_generation_service.AIGenerationService` 的现有方法：
  `generate_image` / `generate_image_flux` / `generate_video` / `get_task_status` / `download_file`。
- 端点、请求体字段名、multipart 手写编码、size 映射表、Flux 专用 header 选择逻辑，
  以及"是否传 `seconds`"的模型分支逻辑**一律不得改动**。
- 不得向兔子请求新增字段（包括 `watermark`）：行为必须与改动前一致。
- 回归验证：`TKCreator-api/tests/test_rabbit_regression.py`（或等价脚本）必须在
  不联网的情况下，用拦截 httpx 的方式断言"请求 URL / method / 头 / 表单字段集合"与改动前的既有行为一致。

## 4. ark（方舟）通道要求

- 图片：同步返回 → `POST {ARK_BASE_URL}/images/generations`。
- 视频：异步 → 提交 `POST {ARK_BASE_URL}/contents/generations/tasks`，
  轮询 `GET {ARK_BASE_URL}/contents/generations/tasks/{id}`，成功后下载视频文件。
- 视频三种互斥模式：首帧（`first_frame`）、首尾帧（`first_frame` + `last_frame`）、
  多张参考图（每张 role = `reference_image`）。
- 时长按模型限制取值，**不得写死**：provider 暴露 `supported_durations(model)`（或等价常量表 +
  校验函数），超范围请求应被拒绝或钳制到模型允许集合内。
- 水印：显式传参，不依赖接口默认值。
- 联调模型：图片 `doubao-seedream-5-0-pro-260628`，视频 `doubao-seedance-2-0-mini-260615`。
  ARK 相关配置全部走环境变量：`ARK_API_KEY` / `ARK_BASE_URL` / `ARK_IMAGE_MODEL` /
  `ARK_VIDEO_MODEL`（另可选 `ARK_TEXT_MODEL`）。

## 5. 落库与结果保全

- 生成成功后，图片/视频字节必须写入对象存储（TOS），并把**对象存储内可长期访问的 URL**
  写入 `video_tasks.output_urls`；第三方临时链接只作为 `metadata` 留痕，不作为交付 URL。
- 对象存储不可用时降级为本地存储（现状路径）并记录告警，不得让任务失败。

## 6. 与积分/取消/失败的约定

- 创建任务：先校验并扣减积分（同一 RPC 内完成校验+扣减），再调用 provider；调用失败立即退还。
- 取消任务：`DELETE /api/v1/tasks/{id}` → 状态置 `cancelled`，若已扣积分则退还（`type='refund'`），
  上游支持取消时一并取消；响应返回最新任务行。
- 失败任务：`status='failed'` 时写入 `error_code` / `error_message`，`GET /tasks/{id}/status` 与
  `GET /tasks/{id}` 必须返回 `error_message`，前端据此给出明确提示。

## 7. 配置接口负载（`GET /api/v1/generation/config`）

前端读取该接口时需要理解以下真实形状（后端 `app/main.py` 为准）：

- `channels`: 字符串数组，如 `["rabbit", "ark"]`
- `default_channel`: 字符串
- `watermark_default`: 布尔
- `video_modes`: 字符串数组，`first_frame` / `first_last` / `reference_images`
- `durations`: **对象**，按视频模型分键，值为允许秒数数组，例如
  `{"doubao-seedance-2-0-mini-260615": [4, 5, ..., 15]}`
  （前端必须同时兼容对象与数组两种形式，不得在解析失败时静默使用前端默认值却声称来自后端）
- `video_models` / `image_models`: 对象，按通道分键，值为模型数组
- `video_credits_cost` / `image_model_costs`: 积分价格

前端只有在真正取得了通道、时长或水印默认值时才把 `source` 标为 `backend`，否则标为 `fallback`。
