"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import {
  ArrowLeft,
  Download,
  Image as ImageIcon,
  Loader2,
  AlertCircle,
  CheckCircle,
  Clock,
  Calendar,
  Hash,
  Film,
} from "lucide-react"
import { Button, Card, CardContent } from "@/components/ui"
import { tasksApi } from "@/lib/api"

// Rendered when a generated result cannot be loaded. Kept inline so a missing
// placeholder file can never turn into a repeated 404 request.
const FALLBACK_IMAGE_DATA_URI =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="100%" height="100%" fill="#111827"/><text x="50%" y="50%" fill="#9ca3af" font-size="16" text-anchor="middle" dominant-baseline="middle">结果不可用</text></svg>'
  )

const statusConfig = {
  pending: { label: "等待中", color: "text-warning", icon: Clock },
  queued: { label: "排队中", color: "text-info", icon: Clock },
  processing: { label: "处理中", color: "text-info", icon: Loader2 },
  completed: { label: "已完成", color: "text-success", icon: CheckCircle },
  failed: { label: "失败", color: "text-error", icon: AlertCircle },
  cancelled: { label: "已取消", color: "text-foreground-muted", icon: AlertCircle },
}

export default function TaskDetailPage() {
  const router = useRouter()
  const params = useParams()
  const taskId = params.id as string

  const [task, setTask] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [polling, setPolling] = useState(false)

  useEffect(() => {
    const fetchTask = async () => {
      try {
        setLoading(true)
        const data = await tasksApi.getTask(taskId)
        setTask(data)

        // Continue polling if task is still processing
        if (data.status === "pending" || data.status === "queued" || data.status === "processing") {
          setPolling(true)
          setTimeout(() => {
            fetchTask()
          }, 2000) // Poll every 2 seconds
        } else {
          setPolling(false)
        }
      } catch (err: any) {
        setError(err.message || "获取任务详情失败")
        setPolling(false)
      } finally {
        setLoading(false)
      }
    }

    fetchTask()
  }, [taskId])

  // Set when a browser/embedded preview blocks the automatic download, so the
  // user gets an explicit, clickable way out instead of a silent no-op.
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)

  const handleDownload = async (url: string, index: number = 0) => {
    try {
      console.log(`[Download] Starting download for image ${index + 1}:`, url)

      const API_BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '').replace(/\/api\/v1$/, '')
      let downloadUrl = url

      // 判断是本地URL还是远程URL
      const isLocalUrl = url.includes('/uploads/') || url.includes('/api/v1/downloads/')

      if (isLocalUrl) {
        // 本地URL：转换为下载API
        if (url.includes('/uploads/')) {
          const filename = url.split('/uploads/')[1]
          downloadUrl = `${API_BASE}/api/v1/downloads/images/${filename}`
          console.log(`[Download] Local URL, using download API: ${downloadUrl}`)
        }
      } else {
        // 远程URL（兔子API）：使用代理下载API
        downloadUrl = `${API_BASE}/api/v1/downloads/proxy?url=${encodeURIComponent(url)}`
        console.log(`[Download] Remote URL, using proxy download API: ${downloadUrl}`)
      }

      // 统一使用fetch获取图片（不发送credentials，因为下载API不需要认证）
      const response = await fetch(downloadUrl, {
        credentials: 'omit',  // 不发送cookies，避免触发认证问题
        headers: {
          'Accept': 'image/*'
        }
      })

      if (!response.ok) {
        throw new Error('下载失败')
      }

      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)

      // 创建下载链接
      const link = document.createElement("a")
      link.href = blobUrl
      link.download = `generated_image_${taskId}_${index + 1}.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(blobUrl)

      console.log(`[Download] Success for image ${index + 1}`)
    } catch (error) {
      console.error(`[Download] Error for image ${index + 1}:`, error)
      // No automatic pop-up: browsers inside an embedded preview block it
      // silently. Surface an explicit "open in a new tab" affordance instead.
      setFallbackUrl(url)
    }
  }

  const handleDownloadAll = async () => {
    if (task?.output_urls && task.output_urls.length > 0) {
      // Download all images with staggered delay
      for (let index = 0; index < task.output_urls.length; index++) {
        await new Promise(resolve => setTimeout(resolve, 500)) // Wait 500ms between downloads
        await handleDownload(task.output_urls[index], index)  // 传递索引
      }
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-foreground-muted" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto mt-8">
        <Card>
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-12 h-12 text-error mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">加载失败</h2>
            <p className="text-foreground-muted mb-4">{error}</p>
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              返回
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!task) {
    return null
  }

  const statusInfo = statusConfig[task.status as keyof typeof statusConfig] || statusConfig.pending

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-2xl font-bold">任务详情</h1>
        {polling && (
          <span className="text-sm text-foreground-muted flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            正在更新...
          </span>
        )}
      </div>

      {/* Task Info */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Task Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <statusInfo.icon className={`w-5 h-5 ${statusInfo.color}`} />
                <span className={`font-semibold ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Hash className="w-4 h-4 text-foreground-muted" />
                  <span className="text-foreground-muted">任务ID:</span>
                  <span className="font-mono">{task.id.slice(0, 8)}...</span>
                </div>

                {task.model && (
                  <div className="flex items-center gap-2">
                    <Film className="w-4 h-4 text-foreground-muted" />
                    <span className="text-foreground-muted">模型:</span>
                    <span className="font-medium">{task.model}</span>
                  </div>
                )}

                {task.task_type && (
                  <div className="flex items-center gap-2">
                    <Film className="w-4 h-4 text-foreground-muted" />
                    <span className="text-foreground-muted">类型:</span>
                    <span className="font-medium">
                      {task.task_type === "video_model" ? "视频生成" : "图片生成"}
                    </span>
                  </div>
                )}

                {task.created_at && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-foreground-muted" />
                    <span className="text-foreground-muted">创建时间:</span>
                    <span>{new Date(task.created_at).toLocaleString("zh-CN")}</span>
                  </div>
                )}

                {task.credits_cost && (
                  <div className="flex items-center gap-2">
                    <span className="text-foreground-muted">积分消耗:</span>
                    <span className="font-semibold">{task.credits_cost}</span>
                  </div>
                )}
              </div>

              {/* Input Params */}
              {task.input_params && (
                <div className="mt-4 pt-4 border-t border-border">
                  <h3 className="font-semibold mb-2">生成参数</h3>
                  <div className="space-y-2 text-sm">
                    {task.input_params.prompt && (
                      <div>
                        <span className="text-foreground-muted">提示词:</span>
                        <p className="mt-1 p-2 bg-surface rounded text-foreground">
                          {task.input_params.prompt}
                        </p>
                      </div>
                    )}
                    {task.input_params.size && (
                      <div>
                        <span className="text-foreground-muted">尺寸:</span>
                        <span className="ml-2">{task.input_params.size}</span>
                      </div>
                    )}
                    {task.input_params.aspect_ratio && (
                      <div>
                        <span className="text-foreground-muted">比例:</span>
                        <span className="ml-2">{task.input_params.aspect_ratio}</span>
                      </div>
                    )}
                    {task.input_params.seconds && (
                      <div>
                        <span className="text-foreground-muted">时长:</span>
                        <span className="ml-2">{task.input_params.seconds}秒</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Output */}
            <div>
              <h3 className="font-semibold mb-4">生成结果</h3>

              {!task.output_urls || task.output_urls.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-border rounded-lg">
                  <ImageIcon className="w-12 h-12 text-foreground-muted mx-auto mb-3" />
                  <p className="text-foreground-muted mb-1">暂无生成结果</p>
                  {polling && (
                    <p className="text-sm text-foreground-muted">
                      任务处理中，请稍后查看...
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {fallbackUrl && (
                    <div className="mb-4 rounded-lg border border-yellow-500/40 bg-yellow-500/10 p-3 text-sm text-yellow-200">
                      当前环境未允许自动保存文件，请
                      <a
                        className="mx-1 font-medium underline"
                        href={fallbackUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        在新标签页打开
                      </a>
                      后手动保存。
                    </div>
                  )}

                  {/* Images Grid */}
                  <div className="grid grid-cols-1 gap-4">
                    {task.output_urls.map((url: string, index: number) => (
                      <div key={index} className="space-y-2">
                        <div className="relative group rounded-lg overflow-hidden border border-border bg-surface">
                          {/* Image Preview */}
                          <div className="aspect-square relative">
                            <img
                              src={url}
                              alt={`Generated ${index + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                // Inline data URI instead of a placeholder file, and
                                // clear the handler so a failure cannot loop.
                                e.currentTarget.onerror = null
                                e.currentTarget.src = FALLBACK_IMAGE_DATA_URI
                              }}
                            />
                          </div>

                          {/* Actions Overlay */}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleDownload(url, index)}  // 传递索引
                            >
                              <Download className="w-4 h-4 mr-2" />
                              下载图片
                            </Button>
                          </div>
                        </div>

                        {/* URL Display */}
                        <div className="text-xs">
                          <p className="text-foreground-muted mb-1">图片链接:</p>
                          <p className="font-mono text-xs break-all bg-surface p-2 rounded">
                            {url}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Download All Button */}
                  {task.output_urls.length > 1 && (
                    <Button
                      className="w-full"
                      onClick={handleDownloadAll}
                      variant="outline"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      下载全部图片 ({task.output_urls.length})
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Error Message */}
          {task.error_message && (
            <div className="mt-6 pt-6 border-t border-border">
              <h3 className="font-semibold mb-2 text-error">错误信息</h3>
              <p className="text-sm text-error bg-error/10 p-3 rounded">
                {task.error_message}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Progress Bar for Processing Tasks */}
      {task.status === "processing" && task.progress !== undefined && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>生成进度</span>
                <span>{task.progress}%</span>
              </div>
              <div className="w-full bg-surface rounded-full h-2">
                <div
                  className="bg-primary-500 h-2 rounded-full transition-all"
                  style={{ width: `${task.progress}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
