import { apiClient } from './client'

export type TaskType = 'one_click' | 'viral_clone' | 'video_model' | 'image_model'
export type TaskStatus = 'pending' | 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled'
export type AIModel =
  // Video models
  | 'sora-2' | 'sora-2-pro' | 'veo3' | 'veo3.1'
  // Video models - Volcengine Ark (方舟)
  | 'doubao-seedance-2-0-mini-260615'
  // Image models - Volcengine Ark (方舟)
  | 'doubao-seedream-5-0-pro-260628'
  // Image models - Nano Banana
  | 'nano-banana' | 'nano-banana-pro' | 'nano-banana-pro-2k' | 'nano-banana-pro-4k'
  // Image models - Flux Kontext
  | 'flux-kontext-pro' | 'flux-kontext-max'

/**
 * 生成通道：`rabbit`（兔子，默认）/ `ark`（火山方舟）。
 * 与后端契约 `input_params.channel` 对齐（见 docs/ADAPTER_CONTRACT.md）。
 */
export type GenerationChannel = 'rabbit' | 'ark'

/** 方舟视频三种互斥模式（契约字段 `input_params.mode`）。 */
export type VideoMode = 'first_frame' | 'first_last' | 'reference_images'

export const GENERATION_CHANNELS: { id: GenerationChannel; name: string; description: string }[] = [
  { id: 'rabbit', name: '兔子通道（默认）', description: 'api.tu-zi.com，现有行为' },
  { id: 'ark', name: '方舟通道', description: '火山方舟，图片同步 / 视频异步' },
]

export const VIDEO_MODES: { id: VideoMode; name: string; description: string }[] = [
  { id: 'first_frame', name: '首帧', description: '仅上传首帧图片' },
  { id: 'first_last', name: '首尾帧', description: '分别上传首帧与尾帧' },
  { id: 'reference_images', name: '多张参考图', description: '每张以 role=reference_image 提交' },
]

export interface GenerationConfig {
  channels: { id: GenerationChannel; name: string; description?: string }[]
  durations: { id: string; name: string; seconds: number }[]
  watermarkDefault: boolean
  /** backend = 来自后端配置接口；fallback = 后端接口未就绪时的前端兜底 */
  source: 'backend' | 'fallback'
}

/**
 * 后端配置接口未就绪时的兜底值。
 * 时长仅在配置接口返回前临时使用，提交时把用户选择的时长原样传给后端。
 */
export const FALLBACK_GENERATION_CONFIG: GenerationConfig = {
  channels: GENERATION_CHANNELS,
  durations: [
    { id: '5', name: '5 秒', seconds: 5 },
    { id: '10', name: '10 秒', seconds: 10 },
    { id: '15', name: '15 秒', seconds: 15 },
    { id: '25', name: '25 秒', seconds: 25 },
  ],
  watermarkDefault: false, // 与后端 settings.GENERATION_WATERMARK 默认值保持一致
  source: 'fallback',
}
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '').replace(/\/api\/v1$/, '')

/**
 * 读取生成配置（通道 / 允许时长 / 水印默认值）。
 * 尚未有稳定的后端配置接口时安全降级到 FALLBACK_GENERATION_CONFIG。
 * 使用原生 fetch（不带 credentials）避免触发全局登出逻辑。
 */
function currentToken(): string | undefined {
  try {
    if (typeof window === 'undefined') return undefined
    return window.localStorage.getItem('token') || undefined
  } catch {
    return undefined
  }
}

export async function getGenerationConfig(): Promise<GenerationConfig> {
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    const timer = controller ? setTimeout(() => controller.abort(), 3000) : null
    const token = currentToken()
    const response = await fetch(`${API_BASE_URL}/api/v1/generation/config`, {
      method: 'GET',
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(controller ? { signal: controller.signal } : {}),
    })
    if (timer) clearTimeout(timer)
    if (!response.ok) return FALLBACK_GENERATION_CONFIG

    const data = await response.json()

    // The backend publishes durations per video model
    // ({ "<model>": [2, 3, ...] }); an array form is also accepted. The front-end
    // must understand both, otherwise the UI silently keeps its own defaults
    // while claiming the values came from the backend.
    const toOption = (value: any) => {
      if (typeof value === 'number') return { id: String(value), name: `${value} 秒`, seconds: value }
      if (value && typeof value === 'object') {
        const seconds = Number(value.seconds ?? value.id)
        return Number.isFinite(seconds)
          ? { id: String(seconds), name: value.name ?? `${seconds} 秒`, seconds }
          : null
      }
      const seconds = Number(value)
      return Number.isFinite(seconds) && String(value).trim() !== ''
        ? { id: String(seconds), name: `${seconds} 秒`, seconds }
        : null
    }

    const collectSeconds = (value: any): number[] => {
      if (Array.isArray(value)) return value.map((v) => Number(v?.seconds ?? v)).filter(Number.isFinite)
      if (value && typeof value === 'object') {
        const keys = Object.keys(value)
        const preferred = keys.find((k) => Array.isArray(value[k]))
        const raw = preferred ? value[preferred] : value
        return Array.isArray(raw) ? raw.map((v: any) => Number(v?.seconds ?? v)).filter(Number.isFinite) : []
      }
      return []
    }

    const seconds = collectSeconds(data?.durations)
    const durations = [...new Set(seconds)]
      .sort((a, b) => a - b)
      .map((value) => toOption(value))
      .filter((option): option is { id: string; name: string; seconds: number } => option !== null)
    const channels = Array.isArray(data?.channels)
      ? data.channels.map((c: any) =>
          typeof c === 'string'
            ? { id: c, name: c === 'ark' ? '方舟通道' : '兔子通道（默认）' }
            : { id: c.id, name: c.name ?? c.id, description: c.description }
        )
      : []

    return {
      channels: channels.length ? channels : FALLBACK_GENERATION_CONFIG.channels,
      durations: durations.length ? durations : FALLBACK_GENERATION_CONFIG.durations,
      watermarkDefault:
        typeof data?.watermark_default === 'boolean'
          ? data.watermark_default
          : FALLBACK_GENERATION_CONFIG.watermarkDefault,
      // Only claim the backend as the source for the parts it actually provided.
      source:
        channels.length || durations.length || typeof data?.watermark_default === 'boolean'
          ? 'backend'
          : 'fallback',
    }
  } catch {
    return FALLBACK_GENERATION_CONFIG
  }
}

export interface Task {
  id: string
  user_id: string
  task_type: TaskType
  model: AIModel
  status: TaskStatus
  progress: number
  input_params: Record<string, unknown>
  output_urls?: string[]
  thumbnail_urls?: string[]
  error_message?: string
  credits_cost: number
  created_at: string
  started_at?: string
  completed_at?: string
}

export interface VideoTaskInputParams {
  prompt?: string
  product_image_url?: string
  product_name?: string
  product_description?: string
  reference_video_url?: string
  digital_human_id?: string
  language?: string
  aspect_ratio?: string
  duration?: number
  resolution?: string
  quantity?: number
  // 本轮新增（与后端契约对齐）
  channel?: GenerationChannel
  watermark?: boolean
  mode?: VideoMode
  duration_seconds?: number
  first_frame_url?: string
  last_frame_url?: string
  reference_image_urls?: string[]
  /** 参考图语义列表：每项 role 固定为 reference_image */
  reference_images?: { role: 'reference_image'; url: string }[]
  size?: string
  input_reference_urls?: string[]
}

export interface CreateTaskRequest {
  task_type: TaskType
  model: AIModel
  input_params: VideoTaskInputParams | Record<string, unknown>
}

export interface TasksListResponse {
  data: Task[]
  total: number
  page: number
  limit: number
}

export interface TaskStatusResponse {
  id: string
  status: TaskStatus
  progress: number
  output_urls?: string[]
  error_message?: string
}

export const tasksApi = {
  // Create generation task
  async createTask(data: CreateTaskRequest): Promise<Task> {
    return apiClient.post('/api/v1/tasks', data)
  },

  // Get all tasks
  async getTasks(params?: {
    task_type?: TaskType
    status?: TaskStatus
    page?: number
    limit?: number
  }): Promise<TasksListResponse> {
    const searchParams = new URLSearchParams()
    if (params?.task_type) searchParams.append('task_type', params.task_type)
    if (params?.status) searchParams.append('status', params.status)
    if (params?.page) searchParams.append('page', params.page.toString())
    if (params?.limit) searchParams.append('limit', params.limit.toString())

    const query = searchParams.toString()
    return apiClient.get(`/api/v1/tasks${query ? `?${query}` : ''}`)
  },

  // Get single task
  async getTask(taskId: string): Promise<Task> {
    return apiClient.get(`/api/v1/tasks/${taskId}`)
  },

  // Get task status (for polling)
  async getTaskStatus(taskId: string): Promise<TaskStatusResponse> {
    return apiClient.get(`/api/v1/tasks/${taskId}/status`)
  },

  // Get task status for polling (跳过认证刷新，避免触发全局登出)
  async getTaskStatusForPolling(taskId: string): Promise<TaskStatusResponse> {
    return apiClient.get(`/api/v1/tasks/${taskId}/status`, { skipAuthRefresh: true })
  },

  // Delete/Cancel task  ->  DELETE /api/v1/tasks/{id}
  // 后端将该任务置为 cancelled 并退还积分；失败时抛出 ApiError（含 status 与后端 message）
  async deleteTask(taskId: string): Promise<void> {
    return apiClient.delete(`/api/v1/tasks/${taskId}`)
  },

  // Cancel task (语义别名，与 deleteTask 相同)
  async cancelTask(taskId: string): Promise<void> {
    return apiClient.delete(`/api/v1/tasks/${taskId}`)
  },

  // 生成配置（通道 / 允许时长 / 水印默认值）
  getGenerationConfig,
}
