"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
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
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [pollingTaskIds, setPollingTaskIds] = useState<Set<string>>(new Set())

  // Load tasks
  const loadTasks = useCallback(async () => {
    try {
      const response = await tasksApi.getTasks({ limit: 20 })
      setTasks(response.data)

      // Start polling for processing tasks
      const processingIds = response.data
        .filter(task => task.status === 'processing' || task.status === 'queued')
        .map(task => task.id)
      setPollingTaskIds(new Set(processingIds))

      setError("")
    } catch (err: any) {
      console.error("Failed to load tasks:", err)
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
      const status = await tasksApi.getTaskStatus(taskId)

      setTasks(prev => prev.map(task =>
        task.id === taskId
          ? { ...task, status: status.status, progress: status.progress, output_urls: status.output_urls, error_message: status.error_message }
          : task
      ))

      // Stop polling if task is completed/failed/cancelled
      if (['completed', 'failed', 'cancelled'].includes(status.status)) {
        setPollingTaskIds(prev => {
          const next = new Set(prev)
          next.delete(taskId)
          return next
        })
      }
    } catch (err) {
      console.error(`Failed to poll task ${taskId}:`, err)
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
    try {
      await tasksApi.deleteTask(taskId)
      setTasks(prev => prev.filter(t => t.id !== taskId))
    } catch (err: any) {
      console.error("Failed to cancel task:", err)
    }
  }

  // Download task result - 支持单张或多张图片
  const handleDownload = async (task: Task) => {
    const urls = task.output_urls || []

    if (urls.length === 0) {
      console.warn('[Download] No images to download')
      return
    }

    console.log(`[Download] Starting download for task with ${urls.length} image(s)`)

    // 下载所有图片
    for (let index = 0; index < urls.length; index++) {
      try {
        const url = urls[index]
        console.log(`[Download] Downloading image ${index + 1}/${urls.length}:`, url)

        // 判断是本地URL还是远程URL
        const isLocalUrl = url.includes('/uploads/') || url.includes('/api/v1/downloads/')

        if (isLocalUrl) {
          // 本地URL：转换为下载API
          let downloadUrl = url
          if (url.includes('/uploads/')) {
            const filename = url.split('/uploads/')[1]
            downloadUrl = `/api/v1/downloads/images/${filename}`
          }

          // Fetch 本地图片
          const response = await fetch(downloadUrl, {
            credentials: 'include',
            headers: {
              'Accept': 'image/*'
            }
          })

          if (!response.ok) {
            console.error(`[Download] Failed for image ${index + 1}:`, response.status)
            continue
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

          console.log(`[Download] Success for image ${index + 1}`)
        } else {
          // 远程URL（兔子API）：直接创建<a>标签
          console.log(`[Download] Remote URL detected for image ${index + 1}`)

          const link = document.createElement("a")
          link.href = url
          link.download = `generated_image_${task.id}_${index + 1}.png`
          link.target = "_blank"
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)

          console.log(`[Download] Initiated download for remote image ${index + 1}`)
        }

        // 等待500ms再下载下一张
        if (index < urls.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500))
        }
      } catch (error) {
        console.error(`[Download] Error for image ${index + 1}:`, error)
      }
    }

    console.log(`[Download] Completed downloading ${urls.length} image(s)`)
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

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/generate/video">
          <Card className="card-hover cursor-pointer">
            <CardContent className="flex items-center gap-4 py-6">
              <div className="w-12 h-12 rounded-lg bg-primary-500/10 flex items-center justify-center">
                <Film className="w-6 h-6 text-primary-400" />
              </div>
              <div>
                <h3 className="font-semibold">视频生成</h3>
                <p className="text-sm text-foreground-secondary">使用AI生成视频内容</p>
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
              <div>
                <h3 className="font-semibold">图片生成</h3>
                <p className="text-sm text-foreground-secondary">使用AI生成产品图片</p>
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
              <div>
                <h3 className="font-semibold">一键成片</h3>
                <p className="text-sm text-foreground-secondary">快速生成带货视频</p>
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
                    className="flex items-center gap-4 p-4 rounded-lg bg-surface-active/50 hover:bg-surface-active transition-colors cursor-pointer"
                  >
                  {/* Status Icon */}
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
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
                      <span className="font-medium truncate">
                        {getTaskLabel(task)}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded ${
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
                    <div className="flex items-center gap-4 text-sm text-foreground-muted">
                      <span>{task.model}</span>
                      <span>
                        {new Date(task.created_at).toLocaleString("zh-CN")}
                      </span>
                      <span className="text-foreground-secondary">{task.credits_cost} 积分</span>
                    </div>
                    {task.status === "processing" && (
                      <div className="mt-2">
                        <Progress value={task.progress} className="h-1" />
                      </div>
                    )}
                    {task.status === "failed" && task.error_message && (
                      <div className="mt-2 text-xs text-error">
                        错误：{task.error_message}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    {task.status === "completed" && task.output_urls && task.output_urls.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDownload(task)  // 传递整个task对象
                        }}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        下载{task.output_urls && task.output_urls.length > 1 ? ` (${task.output_urls.length})` : ''}
                      </Button>
                    )}
                    {(task.status === "pending" || task.status === "queued" || task.status === "processing") && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-error hover:text-error"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleCancelTask(task.id)
                        }}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        取消
                      </Button>
                    )}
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
