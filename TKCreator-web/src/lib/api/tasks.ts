import { apiClient } from './client'

export type TaskType = 'one_click' | 'viral_clone' | 'video_model' | 'image_model'
export type TaskStatus = 'pending' | 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled'
export type AIModel =
  // Video models
  | 'sora-2' | 'sora-2-pro' | 'veo3' | 'veo3.1'
  // Image models - Nano Banana
  | 'nano-banana' | 'nano-banana-pro' | 'nano-banana-pro-2k' | 'nano-banana-pro-4k'
  // Image models - Flux Kontext
  | 'flux-kontext-pro' | 'flux-kontext-max'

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

  // Delete/Cancel task
  async deleteTask(taskId: string): Promise<void> {
    return apiClient.delete(`/api/v1/tasks/${taskId}`)
  },
}
