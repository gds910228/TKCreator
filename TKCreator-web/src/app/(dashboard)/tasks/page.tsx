"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Film,
  Image as ImageIcon,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Download,
  Trash2,
  RefreshCw,
  AlertCircle,
  ExternalLink,
} from "lucide-react"
import {
  Button,
  Card,
  CardContent,
  Badge,
} from "@/components/ui"
import { tasksApi, ApiError, type Task, type TaskStatus } from "@/lib/api"

const statusConfig: Record<
  string,
  { label: string; color: string; icon: typeof Clock }
> = {
  pending: { label: "等待中", color: "bg-foreground-muted", icon: Clock },
  queued: { label: "排队中", color: "bg-foreground-muted", icon: Clock },
  processing: { label: "处理中", color: "bg-primary-500", icon: Loader2 },
  completed: { label: "已完成", color: "bg-success", icon: CheckCircle },
  failed: { label: "失败", color: "bg-error", icon: XCircle },
  cancelled: { label: "已取消", color: "bg-foreground-muted", icon: XCircle },
}

const activeStatuses: TaskStatus[] = ["pending", "queued", "processing"]

function describeError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return "未登录或登录已过期，请重新登录"
    if (err.status === 403) return "没有权限执行该操作"
    if (err.status === 404) return "任务不存在或已被删除"
    if (err.status >= 500) return `服务端错误（${err.status}），请稍后重试`
    return err.message || `请求失败（${err.status}）`
  }
  return err instanceof Error ? `网络错误：${err.message}` : "网络错误：无法连接服务器"
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [filter, setFilter] = useState<"all" | "pending" | "completed" | "failed" | "cancelled">("all")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const response = await tasksApi.getTasks({ limit: 50 })
      setTasks(response.data)
    } catch (err) {
      setError(describeError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  const filteredTasks = tasks.filter((task) => {
    if (filter === "all") return true
    if (filter === "pending") return activeStatuses.includes(task.status)
    if (filter === "completed") return task.status === "completed"
    if (filter === "failed") return task.status === "failed"
    if (filter === "cancelled") return task.status === "cancelled"
    return true
  })

  const handleCancel = async (task: Task) => {
    if (!confirm("确定要取消/删除这个任务吗？取消后已扣积分将退还。")) return
    setError("")
    setNotice("")
    setFallbackUrl(null)
    setProcessingId(task.id)
    try {
      await tasksApi.deleteTask(task.id)
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? { ...t, status: "cancelled" as TaskStatus, error_message: undefined }
            : t
        )
      )
      setNotice("任务已取消，相关积分已退还")
    } catch (err) {
      setError(`取消失败：${describeError(err)}`)
    } finally {
      setProcessingId(null)
    }
  }

  const handleDownload = async (task: Task) => {
    const urls = task.output_urls || []
    if (urls.length === 0) {
      setError("该任务暂无可下载的结果")
      return
    }
    setError("")
    setNotice("")
    setFallbackUrl(null)
    const url = urls[0]
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = blobUrl
      link.download = `task_${task.id}${url.includes(".mp4") ? ".mp4" : ".png"}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(blobUrl)
    } catch {
      // 不自动跳转：提供显式「在新标签页打开」入口
      setFallbackUrl(url)
      setError("直接下载失败，请点击“在新标签页打开”查看/保存结果")
    }
  }

  const getTitle = (task: Task) =>
    (task.input_params?.prompt as string) ||
    (task.input_params?.product_name as string) ||
    `${task.task_type === "image_model" ? "图片生成" : task.task_type === "video_model" ? "视频生成" : task.task_type} #${task.id.slice(-4)}`

  const getThumbnail = (task: Task) => {
    if (task.thumbnail_urls && task.thumbnail_urls.length > 0) return task.thumbnail_urls[0]
    if (task.task_type === "image_model" && task.output_urls && task.output_urls.length > 0) {
      return task.output_urls[0]
    }
    return null
  }

  const isVideo = (task: Task) => task.task_type !== "image_model"

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">我的任务</h1>
          <p className="text-foreground-secondary">查看和管理您的所有生成任务</p>
        </div>
        <Button variant="outline" onClick={loadTasks} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          刷新
        </Button>
      </div>

      {/* Error / Notice */}
      {error && (
        <div className="p-3 bg-error/10 border border-error/20 rounded-lg flex items-start gap-2 text-error text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          {fallbackUrl && (
            <a
              href={fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-400 underline"
            >
              <ExternalLink className="w-3 h-3" />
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

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-border">
        {[
          { value: "all", label: "全部" },
          { value: "pending", label: "进行中" },
          { value: "completed", label: "已完成" },
          { value: "failed", label: "失败" },
          { value: "cancelled", label: "已取消" },
        ].map((tab) => (
          <Button
            key={tab.value}
            variant={filter === tab.value ? "default" : "ghost"}
            size="sm"
            onClick={() => setFilter(tab.value as typeof filter)}
            className="rounded-none border-b-2 border-transparent data-[active=true]:border-primary-500"
            data-active={filter === tab.value}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-4">
        {loading ? (
          <Card>
            <CardContent className="py-12 text-center text-foreground-muted">
              <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin" />
              <p>加载任务中...</p>
            </CardContent>
          </Card>
        ) : filteredTasks.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-foreground-muted">
              <Film className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>暂无任务记录</p>
              <p className="text-sm">创建一个新任务开始生成</p>
            </CardContent>
          </Card>
        ) : (
          filteredTasks.map((task) => {
            const statusInfo = statusConfig[task.status] || statusConfig.pending
            const StatusIcon = statusInfo.icon
            const thumbnail = getThumbnail(task)

            return (
              <Card key={task.id}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {/* Thumbnail */}
                    <div className="w-32 h-24 bg-surface rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {thumbnail ? (
                        <img
                          src={thumbnail}
                          alt={getTitle(task)}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : isVideo(task) ? (
                        <Film className="w-8 h-8 text-foreground-muted" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-foreground-muted" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2 gap-2">
                        <div className="min-w-0">
                          <h3 className="font-semibold truncate">{getTitle(task)}</h3>
                          <p className="text-sm text-foreground-muted">
                            {new Date(task.created_at).toLocaleString("zh-CN")}
                          </p>
                        </div>
                        <Badge className={statusInfo.color}>
                          <StatusIcon className={`w-3 h-3 mr-1 ${task.status === "processing" ? "animate-spin" : ""}`} />
                          {statusInfo.label}
                        </Badge>
                      </div>

                      {/* Progress Bar */}
                      {activeStatuses.includes(task.status) && (
                        <div className="mb-2">
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="text-foreground-muted">生成进度</span>
                            <span className="text-foreground">{task.progress}%</span>
                          </div>
                          <div className="h-2 bg-surface rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary-500 transition-all"
                              style={{ width: `${task.progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Error Message */}
                      {task.status === "failed" && task.error_message && (
                        <p className="text-sm text-error mb-2">失败原因：{task.error_message}</p>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {task.status === "completed" && (
                          <Button size="sm" variant="outline" onClick={() => handleDownload(task)}>
                            <Download className="w-3 h-3 mr-1" />
                            下载
                          </Button>
                        )}
                        {activeStatuses.includes(task.status) && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-error hover:text-error"
                            disabled={processingId === task.id}
                            onClick={() => handleCancel(task)}
                          >
                            {processingId === task.id ? "取消中..." : "取消任务"}
                          </Button>
                        )}
                        {!activeStatuses.includes(task.status) && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-error hover:text-error"
                            disabled={processingId === task.id}
                            onClick={() => handleCancel(task)}
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            删除
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Cost */}
                    <div className="text-right">
                      <p className="text-sm text-foreground-muted">消耗积分</p>
                      <p className={`font-semibold ${task.credits_cost > 0 ? "text-primary-400" : "text-foreground-muted"}`}>
                        {task.credits_cost > 0 ? `-${task.credits_cost}` : "0"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}
