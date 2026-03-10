"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  Sparkles,
  Plus,
  Film,
  RectangleHorizontal,
  RectangleVertical,
  ChevronUp,
  ChevronDown,
  AlertCircle,
  X,
  Upload,
  Image as ImageIcon,
} from "lucide-react"
import {
  Button,
  Card,
  CardContent,
  Input,
  Textarea,
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui"
import { tasksApi, creditsApi, assetsApi, Task, CreateTaskRequest } from "@/lib/api"
import { useAuthStore } from "@/lib/store"

const models = [
  { id: "sora-2", name: "Sora-2", credits: "8~25积分", paid: false },
  { id: "sora-2-pro", name: "Sora-2 Pro", credits: "10~30积分", paid: false },
  { id: "veo3", name: "Veo3", credits: "5~20积分", paid: false },
  { id: "veo3.1", name: "Veo3.1", credits: "6~24积分", paid: false },
]

const durations = [
  { id: "10", name: "10s 高清" },
  { id: "15", name: "15s 高清" },
  { id: "25", name: "25s 标清" },
]

// Credits cost mapping per model
const CREDITS_COST: Record<string, Record<string, number>> = {
  "sora-2": { "10": 15, "15": 20, "25": 30 },
  "sora-2-pro": { "10": 20, "15": 25, "25": 35 },
  "veo3": { "10": 10, "15": 15, "25": 25 },
  "veo3.1": { "10": 12, "15": 18, "25": 28 },
}

export default function VideoGeneratePage() {
  const router = useRouter()
  const { token } = useAuthStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [error, setError] = useState("")
  const [creditsBalance, setCreditsBalance] = useState<number>(20)
  const [recentTasks, setRecentTasks] = useState<Task[]>([])

  const [form, setForm] = useState({
    model: "sora-2",
    imageUrl: "",
    prompt: "",
    aspectRatio: "9:16",
    duration: "10",
    quantity: 1,
  })

  const [selectedImage, setSelectedImage] = useState<{
    file: File | null
    preview: string
    url: string
  }>({
    file: null,
    preview: "",
    url: ""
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
        const response = await tasksApi.getTasks({ limit: 5 })
        setRecentTasks(response.data)
      } catch (err) {
        console.error("Failed to load tasks:", err)
      }
    }
    loadTasks()
  }, [])

  const calculateCredits = () => {
    const modelCost = CREDITS_COST[form.model]?.[form.duration] || 10
    return modelCost * form.quantity
  }

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件')
      return
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('图片大小不能超过10MB')
      return
    }

    setError('')
    setUploadingImage(true)

    try {
      // Create preview
      const preview = URL.createObjectURL(file)
      setSelectedImage({
        file,
        preview,
        url: ''
      })

      // Upload to server
      const formData = new FormData()
      formData.append('file', file)
      formData.append('is_public', 'false')

      const asset = await assetsApi.uploadAsset(formData)

      // Update state with uploaded image URL
      setSelectedImage({
        file,
        preview,
        url: asset.file_url
      })

      setForm({ ...form, imageUrl: asset.file_url })
    } catch (err: any) {
      console.error('Failed to upload image:', err)
      setError(err.message || '图片上传失败，请重试')
      setSelectedImage({
        file: null,
        preview: '',
        url: ''
      })
    } finally {
      setUploadingImage(false)
    }
  }

  const handleRemoveImage = () => {
    setSelectedImage({
      file: null,
      preview: '',
      url: ''
    })
    setForm({ ...form, imageUrl: '' })
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async () => {
    setError("")

    // Validation
    if (!form.prompt) {
      setError("请输入提示词")
      return
    }

    const creditsNeeded = calculateCredits()
    if (creditsNeeded > creditsBalance) {
      setError("积分不足，请充值后再试")
      return
    }

    setLoading(true)
    try {
      // Create task via API
      const taskData: CreateTaskRequest = {
        task_type: "video_model",
        model: form.model as any,
        input_params: {
          prompt: form.prompt,
          product_image_url: form.imageUrl || undefined,
          aspect_ratio: form.aspectRatio,
          duration: parseInt(form.duration),
          quantity: form.quantity,
        },
      }

      const task = await tasksApi.createTask(taskData)
      console.log("Task created:", task)

      // Reload credits balance
      const credits = await creditsApi.getCredits()
      setCreditsBalance(credits.balance)

      // Redirect to dashboard
      router.push("/dashboard")
    } catch (err: any) {
      console.error("Failed to create task:", err)
      setError(err.message || "创建任务失败，请稍后重试")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">视频生成</h1>
        <p className="text-foreground-secondary">使用AI模型生成视频内容</p>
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
                            {model.credits}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium mb-2">参考图片</label>
                <p className="text-sm text-foreground-muted mb-2">
                  可选择上传1张图片作为参考，禁止上传包含真人、版权侵权或其他违规内容的图片
                </p>

                {selectedImage.preview ? (
                  // Show uploaded image preview
                  <div className="relative w-full h-40 border rounded-lg overflow-hidden">
                    <img
                      src={selectedImage.preview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={handleRemoveImage}
                      className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                      disabled={uploadingImage}
                    >
                      <X className="w-4 h-4" />
                    </button>
                    {uploadingImage && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <div className="text-white text-sm">上传中...</div>
                      </div>
                    )}
                  </div>
                ) : (
                  // Show upload button
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                      disabled={uploadingImage}
                    />
                    <Button
                      variant="outline"
                      className="w-full h-24"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                    >
                      <div className="flex flex-col items-center gap-2">
                        {uploadingImage ? (
                          <>
                            <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                            <span className="text-sm">上传中...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-5 h-5" />
                            <span className="text-sm">点击上传图片</span>
                          </>
                        )}
                      </div>
                    </Button>
                  </>
                )}

                <p className="text-xs text-foreground-muted mt-2">
                  支持 JPG、PNG、WEBP 格式，最大10MB
                </p>
              </div>

              {/* Prompt */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 提示词
                </label>
                <p className="text-sm text-foreground-muted mb-2">
                  禁止暴力、色情、版权侵权或涉及名人信息
                </p>
                <Textarea
                  placeholder="请输入视频生成提示词"
                  value={form.prompt}
                  onChange={(e) => setForm({ ...form, prompt: e.target.value })}
                  rows={4}
                />
              </div>

              {/* Generation Config */}
              <div className="space-y-4">
                <h4 className="font-medium">生成配置</h4>

                <div className="grid grid-cols-3 gap-4">
                  {/* Aspect Ratio */}
                  <div>
                    <label className="block text-sm text-foreground-muted mb-2">
                      尺寸
                    </label>
                    <div className="flex gap-2">
                      <button
                        className={`flex-1 p-3 rounded-lg border ${
                          form.aspectRatio === "16:9"
                            ? "border-primary-500 bg-primary-500/10"
                            : "border-border hover:border-border-hover"
                        } transition-colors`}
                        onClick={() => setForm({ ...form, aspectRatio: "16:9" })}
                      >
                        <RectangleHorizontal className="w-5 h-5 mx-auto mb-1" />
                        <span className="text-xs">横屏</span>
                      </button>
                      <button
                        className={`flex-1 p-3 rounded-lg border ${
                          form.aspectRatio === "9:16"
                            ? "border-primary-500 bg-primary-500/10"
                            : "border-border hover:border-border-hover"
                        } transition-colors`}
                        onClick={() => setForm({ ...form, aspectRatio: "9:16" })}
                      >
                        <RectangleVertical className="w-5 h-5 mx-auto mb-1" />
                        <span className="text-xs">竖屏</span>
                      </button>
                    </div>
                  </div>

                  {/* Duration */}
                  <div>
                    <label className="block text-sm text-foreground-muted mb-2">
                      时长/清晰度
                    </label>
                    <div className="flex flex-col gap-1">
                      {durations.map((d) => (
                        <button
                          key={d.id}
                          className={`px-3 py-2 rounded-lg text-sm ${
                            form.duration === d.id
                              ? "bg-primary-500/10 text-primary-400"
                              : "hover:bg-surface-hover"
                          } transition-colors`}
                          onClick={() => setForm({ ...form, duration: d.id })}
                        >
                          {d.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quantity */}
                  <div>
                    <label className="block text-sm text-foreground-muted mb-2">
                      数量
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
                            quantity: Math.min(10, form.quantity + 1),
                          })
                        }
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                    </div>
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
                disabled={!form.prompt || calculateCredits() > creditsBalance}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {calculateCredits() > creditsBalance ? "积分不足" : "生成"}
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
                    创建您的第一个视频生成任务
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
                        <span className="text-sm font-medium text-foreground">
                          {task.task_type === 'video_model' ? '视频生成' : task.task_type}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded ${
                          task.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                          task.status === 'processing' ? 'bg-blue-500/20 text-blue-400' :
                          task.status === 'failed' ? 'bg-error/20 text-error' :
                          'bg-foreground-muted/20 text-foreground-muted'
                        }`}>
                          {task.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-foreground-muted">
                        <span>{new Date(task.created_at).toLocaleDateString()}</span>
                        <span>{task.credits_cost} 积分</span>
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
