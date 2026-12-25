"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Sparkles,
  Plus,
  Image as ImageIcon,
  AlertCircle,
  Trash2,
  Download,
  ChevronUp,
  ChevronDown,
  Upload,
  X,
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
  Progress,
  Switch,
} from "@/components/ui"
import {
  tasksApi,
  creditsApi,
  getGenerationConfig,
  GENERATION_CHANNELS,
  FALLBACK_GENERATION_CONFIG,
  describeApiError,
  type Task,
  type CreateTaskRequest,
  type GenerationChannel,
  type GenerationConfig,
} from "@/lib/api"

const models = [
  // Nano Banana 系列
  { id: "nano-banana", name: "Nano Banana", credits: 1, paid: false },
  { id: "nano-banana-2", name: "Nano Banana 2", credits: 3, paid: false },
  { id: "nano-banana-pro", name: "Nano Banana Pro", credits: 4, paid: false },
  { id: "nano-banana-pro-2k", name: "Nano Banana Pro 2K", credits: 4, paid: false },
  { id: "nano-banana-pro-4k", name: "Nano Banana Pro 4K", credits: 6, paid: false },
  // Flux Kontext 系列
  { id: "flux-kontext-pro", name: "Flux Kontext Pro", credits: 3, paid: false },
  { id: "flux-kontext-max", name: "Flux Kontext Max", credits: 6, paid: false },
  // 火山方舟
  { id: "doubao-seedream-5-0-pro-260628", name: "方舟 Doubao Seedream 5.0 Pro", credits: 3, paid: false },
]

const sizes = [
  { id: "1:1", name: "1:1 方形" },
  { id: "9:16", name: "9:16 竖屏" },
  { id: "16:9", name: "16:9 横屏" },
  { id: "2:3", name: "2:3 竖版" },
  { id: "3:2", name: "3:2 横版" },
]

// Credits cost mapping per model
// ⚠️ 重要修正：基于实际充值比例定价
// - 兔子平台充值汇率：$5 = ￥3.5，即 $1 = ￥0.7
// - 实际充值比例：￥79.2 = 1000积分（包年优惠），即 1积分 ≈ ￥0.0792
// - 定价目标：成本×1.5-2倍（保证合理利润）
//
// 各模型成本分析（每次调用）：
// - nano-banana: $0.06 = ￥0.042
// - nano-banana-2: $0.254 = ￥0.1778
// - nano-banana-pro: $0.354 = ￥0.2478
// - nano-banana-pro-2k: $0.354 = ￥0.2478
// - nano-banana-pro-4k: $0.354 = ￥0.2478
// - flux-kontext-pro: $0.2 = ￥0.14
// - flux-kontext-max: $0.4 = ￥0.28
const CREDITS_COST: Record<string, number> = {
  // nano-banana: 成本￥0.042，定价1积分（￥0.0792，1.9倍利润）
  "nano-banana": 1,
  // nano-banana-2: 成本￥0.1778，定价3积分（￥0.2376，1.3倍利润）
  "nano-banana-2": 3,
  // nano-banana-pro: 成本￥0.2478，定价4积分（￥0.3168，1.3倍利润）
  "nano-banana-pro": 4,
  // nano-banana-pro-2k: 成本￥0.2478，定价4积分（￥0.3168，1.3倍利润）
  "nano-banana-pro-2k": 4,
  // nano-banana-pro-4k: 成本￥0.2478，定价6积分（￥0.4752，1.9倍利润，4K高端）
  "nano-banana-pro-4k": 6,
  // flux-kontext-pro: 成本￥0.14，定价3积分（￥0.2376，1.7倍利润）
  "flux-kontext-pro": 3,
  // flux-kontext-max: 成本￥0.28，定价6积分（￥0.4752，1.7倍利润）
  "flux-kontext-max": 6,
  // doubao-seedream-5-0-pro: 远程新增方舟模型，定价3积分
  "doubao-seedream-5-0-pro-260628": 3,
}

const statusLabels: Record<string, string> = {
  pending: "等待中",
  queued: "排队中",
  processing: "处理中",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
}

export default function ImageGeneratePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [creditsBalance, setCreditsBalance] = useState<number>(20)
  const [recentTasks, setRecentTasks] = useState<Task[]>([])
  const [uploadedImages, setUploadedImages] = useState<string[]>([]) // 改为数组，支持多张图片
  const [config, setConfig] = useState<GenerationConfig>(FALLBACK_GENERATION_CONFIG)
  const [notice, setNotice] = useState("")
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)

  const [form, setForm] = useState({
    model: "nano-banana",
    prompt: "",
    size: "1:1",
    quantity: 1,
    channel: "rabbit" as GenerationChannel,
    watermark: FALLBACK_GENERATION_CONFIG.watermarkDefault,
  })

  // Load generation config（水印默认值 / 通道）
  useEffect(() => {
    let mounted = true
    getGenerationConfig().then((cfg) => {
      if (!mounted) return
      setConfig(cfg)
      setForm((f) => ({ ...f, watermark: cfg.watermarkDefault }))
    })
    return () => {
      mounted = false
    }
  }, [])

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
        const response = await tasksApi.getTasks({ task_type: 'image_model', limit: 5 })
        setRecentTasks(response.data)
      } catch (err) {
        console.error("Failed to load tasks:", err)
      }
    }
    loadTasks()
  }, [])

  const calculateCredits = () => {
    const modelCost = CREDITS_COST[form.model] || 2
    return modelCost * form.quantity
  }

  const handleSubmit = async () => {
    setError("")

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
      // 直接传递base64图片数组给后端
      const taskData: CreateTaskRequest = {
        task_type: "image_model",
        model: form.model as any,
        input_params: {
          prompt: form.prompt,
          size: form.size,
          quantity: form.quantity,  // 添加生成数量参数
          channel: form.channel,
          watermark: form.watermark,
          ...(uploadedImages.length > 0 && { input_reference_urls: uploadedImages }),
        },
      }

      const task = await tasksApi.createTask(taskData)
      console.log("Task created:", task)

      const credits = await creditsApi.getCredits()
      setCreditsBalance(credits.balance)

      router.push("/dashboard")
    } catch (err) {
      console.error("Failed to create task:", err)
      setError(describeApiError(err))
    } finally {
      setLoading(false)
    }
  }

  const handleCancelTask = async (taskId: string) => {
    setError("")
    setNotice("")
    try {
      await tasksApi.deleteTask(taskId)
      setRecentTasks(prev => prev.filter(t => t.id !== taskId))
      setNotice("任务已取消，相关积分已退还")
    } catch (err) {
      setError(`取消失败：${describeApiError(err)}`)
    }
  }

  const handleDownload = async (url: string) => {
    setError("")
    setNotice("")
    setFallbackUrl(null)
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = blobUrl
      link.download = "generated_image.png"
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

  // 图片压缩函数
  const compressImage = (file: File, maxWidth: number = 1024, quality: number = 0.85): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = (event) => {
        const img = new Image()
        img.src = event.target?.result as string
        img.onload = () => {
          // 计算压缩后的尺寸
          let width = img.width
          let height = img.height

          if (width > maxWidth) {
            height = (height * maxWidth) / width
            width = maxWidth
          }

          // 创建canvas进行压缩
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          ctx?.drawImage(img, 0, 0, width, height)

          // 转换为base64（JPEG格式）
          const compressedBase64 = canvas.toDataURL('image/jpeg', quality)
          resolve(compressedBase64)
        }
        img.onerror = (err) => reject(err)
      }
      reader.onerror = (err) => reject(err)
    })
  }

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    // 最多支持3张图片
    if (uploadedImages.length + files.length > 3) {
      setError('最多支持上传3张参考图片')
      return
    }

    // 处理每个文件
    for (const file of Array.from(files)) {
      // 验证文件类型
      if (!file.type.startsWith('image/')) {
        setError('请选择图片文件')
        return
      }
      // 验证文件大小 (最大5MB，压缩后会更小)
      if (file.size > 5 * 1024 * 1024) {
        setError('图片大小不能超过5MB')
        return
      }

      try {
        // 压缩图片
        console.log(`[Compress] Original size: ${(file.size / 1024).toFixed(2)} KB`)
        const compressedBase64 = await compressImage(file, 1024, 0.85)

        // 计算压缩后大小
        const compressedSize = (compressedBase64.length * 3) / 4  // base64 approximate size
        console.log(`[Compress] Compressed size: ${(compressedSize / 1024).toFixed(2)} KB`)
        console.log(`[Compress] Compression ratio: ${((1 - compressedSize / file.size) * 100).toFixed(1)}%`)

        // 检查压缩后大小（限制2MB）
        if (compressedSize > 2 * 1024 * 1024) {
          setError('图片压缩后仍然过大，请选择较小的图片')
          return
        }

        setUploadedImages(prev => [...prev, compressedBase64])
        setError('')
      } catch (err) {
        console.error('Failed to compress image:', err)
        setError('图片处理失败，请重试')
      }
    }

    // 清空input，允许重复选择同一文件
    event.target.value = ''
  }

  const handleRemoveImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index))
  }

  const getTaskLabel = (task: Task) => {
    return (
      (task.input_params?.prompt as string) ||
      `图片生成 #${task.id.slice(-4)}`
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">图片生成</h1>
        <p className="text-foreground-secondary">使用 AI 模型生成产品图片</p>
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
                            {model.credits} 积分
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium mb-2">参考图片 (可选)</label>
                <p className="text-sm text-foreground-muted mb-2">
                  上传参考图片进行图生图，支持 JPG、PNG 格式，最多3张
                </p>
                <p className="text-xs text-foreground-muted mb-3">
                  💡 图片会自动压缩（最大1024px），建议上传清晰图片，单张最大5MB
                </p>

                {/* 上传区域 */}
                {uploadedImages.length === 0 ? (
                  <div className="border-2 border-dashed border-border rounded-lg p-8 hover:border-primary-500 transition-colors">
                    <div className="flex flex-col items-center justify-center">
                      <Upload className="w-12 h-12 text-foreground-muted mb-3" />
                      <p className="text-sm text-foreground-secondary mb-2">
                        点击或拖拽图片到此处上传
                      </p>
                      <p className="text-xs text-foreground-muted mb-4">
                        支持 JPG、PNG 格式，最多3张，自动压缩
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          className="hidden"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          onChange={handleImageUpload}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          type="button"
                          onClick={(e) => {
                            const input = e.currentTarget.parentElement?.querySelector('input[type="file"]') as HTMLInputElement;
                            input?.click();
                          }}
                        >
                          <Upload className="w-4 h-4 mr-2" />
                          选择图片
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* 图片网格 */}
                    <div className="grid grid-cols-3 gap-3">
                      {uploadedImages.map((image, index) => (
                        <div key={index} className="relative rounded-lg overflow-hidden border border-border group">
                          <img
                            src={image}
                            alt={`Uploaded preview ${index + 1}`}
                            className="w-full h-32 object-cover"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="absolute top-1 right-1 bg-black/50 hover:bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => handleRemoveImage(index)}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-2 py-1">
                            <p className="text-xs text-white/80">
                              图片 {index + 1}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 添加更多图片按钮 */}
                    {uploadedImages.length < 3 && (
                      <div
                        className="border-2 border-dashed border-border rounded-lg p-4 hover:border-primary-500 transition-colors cursor-pointer"
                        onClick={(e) => {
                          const input = e.currentTarget.parentElement?.querySelector('input[type="file"]') as HTMLInputElement;
                          input?.click();
                        }}
                      >
                        <div className="flex items-center justify-center gap-2 text-foreground-muted">
                          <Plus className="w-4 h-4" />
                          <span className="text-sm">添加更多图片</span>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          onChange={handleImageUpload}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Prompt */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 提示词
                </label>
                <p className="text-sm text-foreground-muted mb-2">
                  描述您想要生成的图片内容，支持中英文
                </p>
                <Textarea
                  placeholder="例如：A sleek smartphone case with minimalist design, white background, product photography style"
                  value={form.prompt}
                  onChange={(e) => setForm({ ...form, prompt: e.target.value })}
                  rows={4}
                />
              </div>

              {/* Generation Config */}
              <div className="space-y-4">
                <h4 className="font-medium">生成配置</h4>

                <div className="grid grid-cols-2 gap-4">
                  {/* Channel */}
                  <div>
                    <label className="block text-sm text-foreground-muted mb-2">
                      通道
                    </label>
                    <Select
                      value={form.channel}
                      onValueChange={(value) => setForm({ ...form, channel: value as GenerationChannel })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择通道" />
                      </SelectTrigger>
                      <SelectContent>
                        {GENERATION_CHANNELS.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Watermark */}
                  <div>
                    <label className="block text-sm text-foreground-muted mb-2">
                      水印
                    </label>
                    <div className="flex items-center gap-3 h-10 px-3 rounded-lg border border-border">
                      <Switch
                        checked={form.watermark}
                        onCheckedChange={(checked) => setForm({ ...form, watermark: checked })}
                      />
                      <span className="text-sm">{form.watermark ? "添加水印" : "不添加水印"}</span>
                    </div>
                  </div>

                  {/* Size */}
                  <div>
                    <label className="block text-sm text-foreground-muted mb-2">
                      尺寸
                    </label>
                    <Select
                      value={form.size}
                      onValueChange={(value) => setForm({ ...form, size: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择尺寸" />
                      </SelectTrigger>
                      <SelectContent>
                        {sizes.map((size) => (
                          <SelectItem key={size.id} value={size.id}>
                            {size.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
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
                            quantity: Math.min(4, form.quantity + 1),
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
                  <ImageIcon className="w-10 h-10 text-foreground-muted mx-auto mb-3" />
                  <p className="text-sm text-foreground-secondary">暂无任务记录</p>
                  <p className="text-xs text-foreground-muted">
                    创建您的第一个图片生成任务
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
                            <Download className="w-3 h-3" />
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
