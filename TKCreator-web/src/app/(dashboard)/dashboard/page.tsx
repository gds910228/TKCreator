"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuthStore } from "@/lib/store"
import { logger } from "@/lib/logger"
import {
  Video,
  Image as ImageIcon,
  RefreshCw,
  Play,
  Download,
  Film,
  AlertCircle,
  Trash2,
} from "lucide-react"
import { Button, Card, CardHeader, CardTitle, CardContent, Progress } from "@/components/ui"
import { tasksApi, type Task } from "@/lib/api"

const statusLabels: Record<string, string> = {
  pending: "等待中",
  queued: "排队中",
  processing: "处理中",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
}

export default function DashboardPage() {
  const router = useRouter()
  const { user, isAuthenticated } = useAuthStore()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)
  const [pollingTaskIds, setPollingTaskIds] = useState<Set<string>>(new Set())

  // 监听localStorage变化，追踪是否有东西在清除认证信息
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'auth-storage' || e.key === 'token') {
        logger.warn('[Dashboard]', 'localStorage changed', {
          key: e.key,
          oldValue: e.oldValue ? 'exists' : 'null',
          newValue: e.newValue ? 'exists' : 'null',
          isAuthenticated,
          userExists: !!user
        })
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [isAuthenticated, user])

  // 监听auth状态变化
  useEffect(() => {
    logger.info('[Dashboard]', 'Auth state changed', {
      isAuthenticated,
      userExists: !!user,
      userPhone: user?.phone
    })
  }, [isAuthenticated, user])

  // Load tasks
  const loadTasks = useCallback(async () => {
    setLoading(true)
    try {
      logger.info('[Dashboard]', 'Loading tasks...')
      const response = await tasksApi.getTasks({ limit: 20 })
      setTasks(response.data)

      // Start polling for processing tasks
      const processingIds = response.data
        .filter(task => task.status === 'processing' || task.status === 'queued')
        .map(task => task.id)
      setPollingTaskIds(new Set(processingIds))

      logger.info('[Dashboard]', `Loaded ${response.data.length} tasks, polling ${processingIds.length} tasks`)
      setError("")
    } catch (err: any) {
      logger.error('[Dashboard]', 'Failed to load tasks', {
        error: err.message,
        status: err.status
      })
      // Only show error if it's not a 401 (unauthorized) - user might not be logged in
      if (err.status !== 401) {
        setError("暂无任务记录，创建一个新任务开始吧！")
      }
    } finally {
      setLoading(false)
    }
  }, [])

  // Poll task status
  const pollTaskStatus = useCallback(async (taskId: string) => {
    try {
      // 使用专门的轮询方法，不会触发全局登出
      const status = await tasksApi.getTaskStatusForPolling(taskId)
      logger.debug('[Polling]', `Task ${taskId.slice(-4)} status: ${status.status} (${status.progress}%)`)

      setTasks(prev => prev.map(task =>
        task.id === taskId
          ? { ...task, status: status.status, progress: status.progress, output_urls: status.output_urls, error_message: status.error_message }
          : task
      ))

      // Stop polling if task is completed/failed/cancelled
      if (['completed', 'failed', 'cancelled'].includes(status.status)) {
        logger.info('[Polling]', `Task ${taskId.slice(-4)} is ${status.status}, stopping poll`)
        setPollingTaskIds(prev => {
          const next = new Set(prev)
          next.delete(taskId)
          return next
        })
      }
    } catch (err: any) {
      logger.error('[Polling]', `Failed to poll task ${taskId.slice(-4)}`, {
        error: err.message,
        status: err.status
      })

      // 如果是401错误，静默停止轮询，不影响用户体验
      if (err.status === 401 || err.message?.includes('401')) {
        logger.warn('[Polling]', `Stopping poll for task ${taskId.slice(-4)} due to auth error`)
        setPollingTaskIds(prev => {
          const next = new Set(prev)
          next.delete(taskId)
          return next
        })
      }
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  // Poll processing tasks every 3 seconds
  useEffect(() => {
    if (pollingTaskIds.size === 0) return

    const interval = setInterval(() => {
      pollingTaskIds.forEach(id => pollTaskStatus(id))
    }, 3000)

    return () => clearInterval(interval)
  }, [pollingTaskIds, pollTaskStatus])

  // Cancel task
  const handleCancelTask = async (taskId: string) => {
    setError("")
    setNotice("")
    setFallbackUrl(null)
    try {
      await tasksApi.deleteTask(taskId)
      setTasks(prev =>
        prev.map(t =>
          t.id === taskId ? { ...t, status: 'cancelled' } : t
        )
      )
      setPollingTaskIds(prev => {
        const next = new Set(prev)
        next.delete(taskId)
        return next
      })
      setNotice("任务已取消，相关积分已退还")
    } catch (err: any) {
      logger.error('[Dashboard]', 'Failed to cancel task', {
        error: err?.message,
        status: err?.status
      })
      const message =
        err?.status === 401 ? "未登录或登录已过期，请重新登录"
        : err?.status === 403 ? "没有权限执行该操作"
        : err?.status === 404 ? "任务不存在或已被删除"
        : err?.status >= 500 ? `服务端错误（${err.status}），请稍后重试`
        : err?.message || "取消失败"
      setError(`取消失败：${message}`)
    }
  }

  // Download task result - 支持单张或多张图片
  const handleDownload = async (task: Task) => {
    const urls = task.output_urls || []

    if (urls.length === 0) {
      logger.warn('[Download]', 'No images to download')
      return
    }

    logger.info('[Download]', `Starting download for task with ${urls.length} image(s)`, {
      taskId: task.id,
      isAuthenticated,
      userExists: !!user
    })

    const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '').replace(/\/api\/v1$/, '')

    // 下载所有图片
    for (let index = 0; index < urls.length; index++) {
      const url = urls[index]
      try {
        logger.info('[Download]', `Downloading image ${index + 1}/${urls.length}`, { url })

        let downloadUrl = url

        // 判断是本地URL还是远程URL
        const isLocalUrl = url.includes('/uploads/') || url.includes('/api/v1/downloads/')

        if (isLocalUrl) {
          // 本地URL：转换为下载API
          if (url.includes('/uploads/')) {
            const filename = url.split('/uploads/')[1]
            downloadUrl = `${API_BASE}/api/v1/downloads/images/${filename}`
            logger.debug('[Download]', `Local URL, using download API: ${downloadUrl}`)
          }
        } else {
          // 远程URL（兔子API）：使用代理下载API
          downloadUrl = `${API_BASE}/api/v1/downloads/proxy?url=${encodeURIComponent(url)}`
          logger.debug('[Download]', `Remote URL, using proxy download API: ${downloadUrl}`)
        }

        // 统一使用fetch获取图片（不发送credentials，因为下载API不需要认证）
        const response = await fetch(downloadUrl, {
          credentials: 'omit',  // 不发送cookies，避免触发认证问题
          headers: {
            'Accept': 'image/*'
          }
        })

        if (!response.ok) {
          logger.error('[Download]', `Failed for image ${index + 1}`, {
            status: response.status,
            downloadUrl
          })
          throw new Error('下载失败')
        }

        const blob = await response.blob()
        const blobUrl = window.URL.createObjectURL(blob)

        // 创建下载链接
        const link = document.createElement("a")
        link.href = blobUrl
        link.download = `generated_image_${task.id}_${index + 1}.png`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(blobUrl)

        logger.info('[Download]', `Success for image ${index + 1}`)

        // 等待500ms再下载下一张
        if (index < urls.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500))
        }
      } catch (error) {
        logger.error('[Download]', `Error for image ${index + 1}`, {
          error: error instanceof Error ? error.message : String(error),
          url
        })
        // 不自动跳转：记录可复现的「在新标签页打开」入口
        logger.warn('[Download]', `Providing manual open-in-new-tab link for image ${index + 1}`)
        setFallbackUrl(url)
        setError("直接下载失败，请点击“在新标签页打开”查看/保存结果")
      }
    }

    logger.info('[Download]', `Completed downloading ${urls.length} image(s)`, {
      isAuthenticated,
      userExists: !!user
    })
  }

  // Get task label
  const getTaskLabel = (task: Task) => {
    return (
      (task.input_params?.prompt as string) ||
      (task.input_params?.product_name as string) ||
      `${task.task_type === 'video_model' ? '视频生成' : task.task_type === 'image_model' ? '图片生成' : '任务'} #${task.id.slice(-4)}`
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">工作台</h1>
        <p className="text-foreground-secondary">欢迎回来，开始创建您的AI内容</p>
      </div>

      {/* Cancel/Download Feedback */}
      {error && (
        <div className="p-3 bg-error/10 border border-error/20 rounded-lg flex items-start gap-2 text-error text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          {fallbackUrl && (
            <a
              href={fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-400 underline whitespace-nowrap"
            >
              在新标签页打开
            </a>
          )}
        </div>
      )}
      {notice && !error && (
        <div className="p-3 bg-success/10 border border-success/20 rounded-lg text-success text-sm">
          {notice}
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 overflow-hidden">
        <Link href="/generate/video">
          <Card className="card-hover cursor-pointer">
            <CardContent className="flex items-center gap-4 py-6">
              <div className="w-12 h-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
                <Film className="w-6 h-6 text-primary-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">视频生成</h3>
                <p className="text-sm text-foreground-secondary truncate">AI生成视频</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/generate/image">
          <Card className="card-hover cursor-pointer">
            <CardContent className="flex items-center gap-4 py-6">
              <div className="w-12 h-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
                <ImageIcon className="w-6 h-6 text-primary-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">图片生成</h3>
                <p className="text-sm text-foreground-secondary truncate">AI生成图片</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/generate/one-click">
          <Card className="card-hover cursor-pointer">
            <CardContent className="flex items-center gap-4 py-6">
              <div className="w-12 h-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
                <Video className="w-6 h-6 text-primary-400" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">一键成片</h3>
                <p className="text-sm text-foreground-secondary truncate">快速生成视频</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Task List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>任务列表</CardTitle>
          <Button variant="ghost" size="sm" onClick={loadTasks} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            刷新
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <RefreshCw className="w-8 h-8 text-foreground-muted mx-auto mb-4 animate-spin" />
              <p className="text-foreground-secondary">加载任务中...</p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-12">
              <Video className="w-12 h-12 text-foreground-muted mx-auto mb-4" />
              <p className="text-foreground-secondary mb-2">暂无任务记录，创建一个新任务开始吧</p>
              <p className="text-sm text-foreground-muted">
                创建您的第一个AI视频生成任务
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {tasks.map((task) => (
                <Link
                  key={task.id}
                  href={`/tasks/${task.id}`}
                  className="block"
                >
                  <div
                    className="flex gap-3 p-3 rounded-lg bg-surface-active/50 hover:bg-surface-active transition-colors cursor-pointer"
                  >
                  {/* Status Icon */}
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      task.status === "completed"
                        ? "bg-success/10"
                        : task.status === "processing"
                        ? "bg-info/10"
                        : task.status === "failed"
                        ? "bg-error/10"
                        : task.status === "cancelled"
                        ? "bg-foreground-muted/10"
                        : "bg-surface"
                    }`}
                  >
                    {task.status === "processing" ? (
                      <RefreshCw className="w-5 h-5 text-info animate-spin" />
                    ) : task.status === "completed" ? (
                      <Play className="w-5 h-5 text-success" />
                    ) : task.status === "failed" ? (
                      <AlertCircle className="w-5 h-5 text-error" />
                    ) : (
                      <Video className="w-5 h-5 text-foreground-muted" />
                    )}
                  </div>

                  {/* Task Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium truncate text-sm">
                        {getTaskLabel(task)}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded flex-shrink-0 ${
                          task.status === 'completed' ? 'bg-success/20 text-success' :
                          task.status === 'processing' ? 'bg-info/20 text-info' :
                          task.status === 'failed' ? 'bg-error/20 text-error' :
                          task.status === 'cancelled' ? 'bg-foreground-muted/20 text-foreground-muted' :
                          'bg-warning/20 text-warning'
                        }`}
                      >
                        {statusLabels[task.status]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-foreground-muted mb-2">
                      <span className="truncate max-w-[100px]" title={task.model}>{task.model}</span>
                      <span>·</span>
                      <span>
                        {new Date(task.created_at).toLocaleDateString("zh-CN", { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span>·</span>
                      <span>{task.credits_cost}积分</span>
                    </div>
                    {task.status === "processing" && (
                      <div className="mb-2">
                        <Progress value={task.progress} className="h-1" />
                      </div>
                    )}
                    {task.status === "failed" && task.error_message && (
                      <div className="mb-2 text-xs text-error">
                        错误：{task.error_message}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      {task.status === "completed" && task.output_urls && task.output_urls.length > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs px-3 py-1 h-7"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDownload(task)
                          }}
                        >
                          <Download className="w-3 h-3 mr-1" />
                          下载{task.output_urls.length > 1 ? `(${task.output_urls.length})` : ''}
                        </Button>
                      )}
                      {(task.status === "pending" || task.status === "queued" || task.status === "processing") && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-error hover:text-error text-xs px-3 py-1 h-7"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleCancelTask(task.id)
                          }}
                        >
                          <Trash2 className="w-3 h-3 mr-1" />
                          取消
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
