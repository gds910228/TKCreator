"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Sparkles,
  AlertCircle,
  Film,
  Plus,
  Image as ImageIcon,
  ChevronUp,
  ChevronDown,
  Trash2,
} from "lucide-react"
import {
  Button,
  Card,
  CardContent,
  Textarea,
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
  Input,
  Progress,
} from "@/components/ui"
import { tasksApi, creditsApi, type Task, type CreateTaskRequest } from "@/lib/api"
import { useAuthStore } from "@/lib/store"

const models = [
  { id: "veo3_fast", name: "Veo3 Fast", credits: 15, paid: false },
  { id: "veo3_frames", name: "Veo3 Frames", credits: 18, paid: false },
  { id: "sora2_channel", name: "Sora2 渠道版", credits: 20, paid: false },
  { id: "sora2_official", name: "Sora2 官标版", credits: 25, paid: true },
]

const durations = [
  { id: "15", name: "15 秒" },
  { id: "30", name: "30 秒" },
  { id: "60", name: "60 秒" },
]

const statusLabels: Record<string, string> = {
  pending: "等待中",
  queued: "排队中",
  processing: "处理中",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
}

export default function ViralClonePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [creditsBalance, setCreditsBalance] = useState<number>(20)
  const [recentTasks, setRecentTasks] = useState<Task[]>([])

  const [form, setForm] = useState({
    model: "veo3_fast",
    referenceVideoUrl: "",
    productImages: [] as string[],
    prompt: "",
    duration: "30",
    quantity: 1,
  })

  // Load credits balance on mount
  useEffect(() => {
    const loadCredits = async () => {
      try {
        const credits = await creditsApi.getCredits()
        setCreditsBalance(credits.balance)
      } catch (err) {
        console.error("Failed to load credits:", err)
      }
    }
    loadCredits()
  }, [])

  // Load recent tasks
  useEffect(() => {
    const loadTasks = async () => {
      try {
        const response = await tasksApi.getTasks({ task_type: 'viral_clone', limit: 5 })
        setRecentTasks(response.data)
      } catch (err) {
        console.error("Failed to load tasks:", err)
      }
    }
    loadTasks()
  }, [])

  const calculateCredits = () => {
    const modelCredits = models.find(m => m.id === form.model)?.credits || 15
    const durationMultiplier = parseInt(form.duration) / 15
    return Math.round(modelCredits * durationMultiplier * form.quantity)
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    // In production, upload to storage and get URL
    // For now, just store mock URLs
    const newImages = Array.from(files).map((file, i) =>
      `https://example.com/upload/${Date.now()}-${i}.jpg`
    )
    setForm({ ...form, productImages: [...form.productImages, ...newImages] })
  }

  const handleRemoveImage = (index: number) => {
    setForm({
      ...form,
      productImages: form.productImages.filter((_, i) => i !== index)
    })
  }

  const handleSubmit = async () => {
    setError("")

    if (!form.referenceVideoUrl && form.productImages.length === 0) {
      setError("请上传参考视频或产品图片")
      return
    }

    const creditsNeeded = calculateCredits()
    if (creditsNeeded > creditsBalance) {
      setError("积分不足，请充值后再试")
      return
    }

    setLoading(true)
    try {
      const taskData: CreateTaskRequest = {
        task_type: "viral_clone",
        model: form.model as any,
        input_params: {
          prompt: form.prompt || "根据参考内容生成爆款视频",
          reference_video_url: form.referenceVideoUrl || undefined,
          product_image_url: form.productImages.length > 0 ? form.productImages[0] : undefined,
          duration: parseInt(form.duration),
          quantity: form.quantity,
        },
      }

      const task = await tasksApi.createTask(taskData)
      console.log("Task created:", task)

      const credits = await creditsApi.getCredits()
      setCreditsBalance(credits.balance)

      router.push("/dashboard")
    } catch (err: any) {
      console.error("Failed to create task:", err)
      setError(err.message || "创建任务失败，请稍后重试")
    } finally {
      setLoading(false)
    }
  }

  const handleCancelTask = async (taskId: string) => {
    try {
      await tasksApi.deleteTask(taskId)
      setRecentTasks(prev => prev.filter(t => t.id !== taskId))
    } catch (err: any) {
      console.error("Failed to cancel task:", err)
    }
  }

  const handleDownload = (url: string) => {
    window.open(url, '_blank')
  }

  const getTaskLabel = (task: Task) => {
    return (
      (task.input_params?.prompt as string) ||
      `爆款复刻 #${task.id.slice(-4)}`
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">爆款复刻</h1>
        <p className="text-foreground-secondary">分析热门视频，生成同款爆款内容</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-6">
              {/* Model Selection */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 模型选择
                </label>
                <Select
                  value={form.model}
                  onValueChange={(value) => setForm({ ...form, model: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择模型" />
                  </SelectTrigger>
                  <SelectContent>
                    {models.map((model) => (
                      <SelectItem key={model.id} value={model.id}>
                        <div className="flex items-center gap-2">
                          <span>{model.name}</span>
                          {model.paid && (
                            <span className="text-xs text-warning">付费功能</span>
                          )}
                          <span className="text-xs text-foreground-muted">
                            {model.credits}积分起
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Reference Video */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  参考视频链接
                </label>
                <p className="text-sm text-foreground-muted mb-2">
                  粘贴抖音/TikTok 热门视频链接，AI 将分析其风格和节奏
                </p>
                <Input
                  placeholder="https://..."
                  value={form.referenceVideoUrl}
                  onChange={(e) => setForm({ ...form, referenceVideoUrl: e.target.value })}
                  icon={<Film className="w-4 h-4" />}
                />
              </div>

              {/* Product Images */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  产品图片
                </label>
                <p className="text-sm text-foreground-muted mb-2">
                  上传最多 9 张产品展示图片
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {form.productImages.map((img, index) => (
                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-surface">
                      <img src={img} alt={`Product ${index}`} className="w-full h-full object-cover" />
                      <button
                        className="absolute top-1 right-1 p-1 rounded-full bg-error/80 text-white hover:bg-error"
                        onClick={() => handleRemoveImage(index)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {form.productImages.length < 9 && (
                    <label className="aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary-500 flex items-center justify-center cursor-pointer transition-colors">
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <div className="text-center">
                        <Plus className="w-6 h-6 text-foreground-muted mx-auto mb-1" />
                        <span className="text-xs text-foreground-muted">上传</span>
                      </div>
                    </label>
                  )}
                </div>
              </div>

              {/* Prompt */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  提示词（可选）
                </label>
                <Textarea
                  placeholder="描述你想要的视频风格，如：快节奏、产品展示、使用场景等"
                  value={form.prompt}
                  onChange={(e) => setForm({ ...form, prompt: e.target.value })}
                  rows={3}
                />
              </div>

              {/* Duration and Quantity */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    视频时长
                  </label>
                  <Select
                    value={form.duration}
                    onValueChange={(value) => setForm({ ...form, duration: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择时长" />
                    </SelectTrigger>
                    <SelectContent>
                      {durations.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    生成数量
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      className="p-2 rounded-lg hover:bg-surface-hover disabled:opacity-50"
                      onClick={() =>
                        setForm({
                          ...form,
                          quantity: Math.max(1, form.quantity - 1),
                        })
                      }
                      disabled={form.quantity <= 1}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center">{form.quantity}</span>
                    <button
                      className="p-2 rounded-lg hover:bg-surface-hover"
                      onClick={() =>
                        setForm({
                          ...form,
                          quantity: Math.min(5, form.quantity + 1),
                        })
                      }
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Credits Info */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-foreground-secondary">预计消耗</span>
                <span className="font-semibold">{calculateCredits()} 积分</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground-secondary">剩余积分</span>
                <span className={`font-semibold ${creditsBalance < calculateCredits() ? 'text-error' : 'text-foreground'}`}>
                  {creditsBalance} 积分
                </span>
              </div>
              {error && (
                <div className="p-3 bg-error/10 border border-error/20 rounded-lg flex items-start gap-2 text-error text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              <Button
                className="w-full"
                onClick={handleSubmit}
                loading={loading}
                disabled={(!form.referenceVideoUrl && form.productImages.length === 0) || calculateCredits() > creditsBalance}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {calculateCredits() > creditsBalance ? "积分不足" : "生成视频"}
              </Button>
            </CardContent>
          </Card>

          {/* Task List */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">任务列表</h3>
                <Button variant="ghost" size="sm" onClick={() => router.push("/dashboard")}>
                  <Sparkles className="w-4 h-4" />
                </Button>
              </div>

              {recentTasks.length === 0 ? (
                <div className="text-center py-8">
                  <Film className="w-10 h-10 text-foreground-muted mx-auto mb-3" />
                  <p className="text-sm text-foreground-secondary">暂无任务记录</p>
                  <p className="text-xs text-foreground-muted">
                    创建您的第一个爆款复刻任务
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentTasks.map((task) => (
                    <div
                      key={task.id}
                      className="p-3 rounded-lg border border-border bg-surface hover:bg-surface-hover transition-colors cursor-pointer"
                      onClick={() => router.push(`/tasks/${task.id}`)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-foreground truncate">
                          {getTaskLabel(task)}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded ${
                          task.status === 'completed' ? 'bg-success/20 text-success' :
                          task.status === 'processing' ? 'bg-info/20 text-info' :
                          task.status === 'failed' ? 'bg-error/20 text-error' :
                          task.status === 'cancelled' ? 'bg-foreground-muted/20 text-foreground-muted' :
                          'bg-warning/20 text-warning'
                        }`}>
                          {statusLabels[task.status]}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-foreground-muted">
                        <span>{new Date(task.created_at).toLocaleDateString()}</span>
                        <span>{task.credits_cost} 积分</span>
                      </div>
                      {task.status === "processing" && (
                        <Progress value={task.progress} className="h-1 mt-2" />
                      )}
                      <div className="flex gap-2 mt-2">
                        {task.status === "completed" && task.output_urls && task.output_urls.length > 0 && (
                          <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); handleDownload(task.output_urls![0]) }}>
                            <Film className="w-3 h-3" />
                          </Button>
                        )}
                        {(task.status === "pending" || task.status === "queued" || task.status === "processing") && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-error hover:text-error"
                            onClick={(e) => { e.stopPropagation(); handleCancelTask(task.id) }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
