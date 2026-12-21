"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  Sparkles,
  Film,
  RectangleHorizontal,
  RectangleVertical,
  ChevronUp,
  ChevronDown,
  AlertCircle,
  X,
  Upload,
  RadioTower,
  Webhook,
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
  Switch,
} from "@/components/ui"
import {
  tasksApi,
  creditsApi,
  assetsApi,
  getGenerationConfig,
  GENERATION_CHANNELS,
  VIDEO_MODES,
  FALLBACK_GENERATION_CONFIG,
  describeApiError,
  type Task,
  type CreateTaskRequest,
  type GenerationConfig,
  type GenerationChannel,
  type VideoMode,
} from "@/lib/api"

const models = [
  { id: "sora-2", name: "Sora-2", credits: "8~25积分", paid: false },
  { id: "sora-2-pro", name: "Sora-2 Pro", credits: "10~30积分", paid: false },
  { id: "veo3", name: "Veo3", credits: "5~20积分", paid: false },
  { id: "veo3.1", name: "Veo3.1", credits: "6~24积分", paid: false },
  { id: "doubao-seedance-2-0-mini-260615", name: "方舟 Doubao Seedance 2.0 Mini", credits: "方舟通道", paid: false },
]

// Credits cost mapping per model / duration seconds
const CREDITS_COST: Record<string, Record<string, number>> = {
  "sora-2": { "5": 10, "10": 15, "15": 20, "25": 30 },
  "sora-2-pro": { "5": 12, "10": 20, "15": 25, "25": 35 },
  "veo3": { "5": 8, "10": 10, "15": 15, "25": 25 },
  "veo3.1": { "5": 9, "10": 12, "15": 18, "25": 28 },
  "doubao-seedance-2-0-mini-260615": { "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "10": 10, "11": 11, "12": 12, "13": 13, "14": 14, "15": 15 },
}

interface UploadedImage {
  preview: string
  url: string
}

const emptyImage: UploadedImage = { preview: "", url: "" }

export default function VideoGeneratePage() {
  const router = useRouter()
  const firstFrameInputRef = useRef<HTMLInputElement>(null)
  const lastFrameInputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [error, setError] = useState("")
  const [creditsBalance, setCreditsBalance] = useState<number>(20)
  const [recentTasks, setRecentTasks] = useState<Task[]>([])
  const [config, setConfig] = useState<GenerationConfig>(FALLBACK_GENERATION_CONFIG)

  const [mode, setMode] = useState<VideoMode>("first_frame")
  const [firstFrame, setFirstFrame] = useState<UploadedImage>(emptyImage)
  const [lastFrame, setLastFrame] = useState<UploadedImage>(emptyImage)
  const [referenceImages, setReferenceImages] = useState<UploadedImage[]>([])

  const [form, setForm] = useState({
    model: "sora-2",
    prompt: "",
    aspectRatio: "9:16",
    quantity: 1,
    channel: "rabbit" as GenerationChannel,
    duration: FALLBACK_GENERATION_CONFIG.durations[1].id, // 10 秒
    watermark: FALLBACK_GENERATION_CONFIG.watermarkDefault,
  })

  // Load generation config (通道 / 允许时长 / 水印默认值)
  useEffect(() => {
    let mounted = true
    getGenerationConfig().then((cfg) => {
      if (!mounted) return
      setConfig(cfg)
      setForm((f) => ({
        ...f,
        duration: cfg.durations[1]?.id ?? cfg.durations[0]?.id ?? f.duration,
        watermark: cfg.watermarkDefault,
      }))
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
        const response = await tasksApi.getTasks({ task_type: "video_model", limit: 5 })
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

  const uploadFile = async (file: File): Promise<UploadedImage> => {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("is_public", "false")
    const asset = await assetsApi.uploadAsset(formData)
    return { preview: URL.createObjectURL(file), url: asset.file_url }
  }

  const validateFile = (file: File): string | null => {
    if (!file.type.startsWith("image/")) return "请选择图片文件"
    if (file.size > 10 * 1024 * 1024) return "图片大小不能超过10MB"
    return null
  }

  const handleSingleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (img: UploadedImage) => void
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    const invalid = validateFile(file)
    if (invalid) {
      setError(invalid)
      return
    }
    setError("")
    setUploadingImage(true)
    try {
      const uploaded = await uploadFile(file)
      setter(uploaded)
    } catch (err) {
      setError(describeApiError(err))
    } finally {
      setUploadingImage(false)
      if (e.target) e.target.value = ""
    }
  }

  const handleReferenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    const room = 4 - referenceImages.length
    if (room <= 0) {
      setError("参考图最多上传4张")
      return
    }
    setError("")
    setUploadingImage(true)
    const added: UploadedImage[] = []
    try {
      for (const file of Array.from(files).slice(0, room)) {
        const invalid = validateFile(file)
        if (invalid) {
          setError(invalid)
          continue
        }
        added.push(await uploadFile(file))
      }
      if (added.length > 0) setReferenceImages((prev) => [...prev, ...added])
    } catch (err) {
      setError(describeApiError(err))
    } finally {
      setUploadingImage(false)
      if (e.target) e.target.value = ""
    }
  }

  const handleSubmit = async () => {
    setError("")

    if (!form.prompt) {
      setError("请输入提示词")
      return
    }

    // 三种互斥模式各自的上传校验
    if (mode === "first_frame" && !firstFrame.url) {
      setError("首帧模式需要上传一张首帧图片")
      return
    }
    if (mode === "first_last" && (!firstFrame.url || !lastFrame.url)) {
      setError("首尾帧模式需要同时上传首帧和尾帧图片")
      return
    }
    if (mode === "reference_images" && referenceImages.length === 0) {
      setError("多张参考图模式至少需要上传一张参考图")
      return
    }

    const creditsNeeded = calculateCredits()
    if (creditsNeeded > creditsBalance) {
      setError("积分不足，请充值后再试")
      return
    }

    setLoading(true)
    try {
      const durationSeconds = parseInt(form.duration, 10)
      const referenceUrls = referenceImages.map((img) => img.url)

      const inputParams: Record<string, unknown> = {
        prompt: form.prompt,
        aspect_ratio: form.aspectRatio,
        quantity: form.quantity,
        channel: form.channel,
        watermark: form.watermark,
        mode,
        duration_seconds: durationSeconds,
        // 兼容既有后端读取的字段名
        duration: durationSeconds,
      }

      if (mode === "first_frame") {
        inputParams.first_frame_url = firstFrame.url
        inputParams.product_image_url = firstFrame.url
      } else if (mode === "first_last") {
        inputParams.first_frame_url = firstFrame.url
        inputParams.last_frame_url = lastFrame.url
        inputParams.product_image_url = firstFrame.url
      } else {
        // 多张参考图：每张以 role=reference_image 语义提交
        inputParams.reference_image_urls = referenceUrls
        inputParams.reference_images = referenceUrls.map((url) => ({
          role: "reference_image" as const,
          url,
        }))
      }

      const taskData: CreateTaskRequest = {
        task_type: "video_model",
        model: form.model as CreateTaskRequest["model"],
        input_params: inputParams,
      }

      await tasksApi.createTask(taskData)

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

  const renderUploadSlot = (
    label: string,
    hint: string,
    image: UploadedImage,
    inputRef: React.RefObject<HTMLInputElement>,
    onClear: () => void
  ) => (
    <div>
      <label className="block text-sm font-medium mb-2">{label}</label>
      <p className="text-xs text-foreground-muted mb-2">{hint}</p>
      {image.preview ? (
        <div className="relative w-full h-40 border rounded-lg overflow-hidden">
          <img src={image.preview} alt={label} className="w-full h-full object-cover" />
          <button
            onClick={onClear}
            className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
            disabled={uploadingImage}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={(e) => handleSingleUpload(e, label === "尾帧图片" ? setLastFrame : setFirstFrame)}
            className="hidden"
            disabled={uploadingImage}
          />
          <Button
            variant="outline"
            className="w-full h-24"
            onClick={() => inputRef.current?.click()}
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
    </div>
  )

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
                          {model.paid && <span className="text-xs text-warning">付费功能</span>}
                          <span className="text-xs text-foreground-muted">{model.credits}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 视频模式：三种互斥，单选 */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 视频模式（三选一）
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {VIDEO_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        mode === m.id
                          ? "border-primary-500 bg-primary-500/10"
                          : "border-border hover:border-border-hover"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <div
                          className={`w-3.5 h-3.5 rounded-full border ${
                            mode === m.id ? "bg-primary-500 border-primary-500" : "border-border"
                          }`}
                        />
                        <span className="font-medium text-sm">{m.name}</span>
                      </div>
                      <p className="text-xs text-foreground-muted">{m.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 首帧模式：只上传首帧 */}
              {mode === "first_frame" && (
                <div>
                  {renderUploadSlot(
                    "首帧图片",
                    "仅上传首帧，禁止上传包含真人、版权侵权或其他违规内容的图片",
                    firstFrame,
                    firstFrameInputRef,
                    () => setFirstFrame(emptyImage)
                  )}
                </div>
              )}

              {/* 首尾帧模式：首帧 + 尾帧两个明确上传位 */}
              {mode === "first_last" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {renderUploadSlot(
                    "首帧图片",
                    "视频起始帧",
                    firstFrame,
                    firstFrameInputRef,
                    () => setFirstFrame(emptyImage)
                  )}
                  {renderUploadSlot(
                    "尾帧图片",
                    "视频结束帧",
                    lastFrame,
                    lastFrameInputRef,
                    () => setLastFrame(emptyImage)
                  )}
                </div>
              )}

              {/* 多张参考图模式 */}
              {mode === "reference_images" && (
                <div>
                  <label className="block text-sm font-medium mb-2">参考图（最多4张）</label>
                  <p className="text-xs text-foreground-muted mb-2">
                    每张图片将以 role=reference_image 语义提交给后端
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {referenceImages.map((img, index) => (
                      <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-border">
                        <img src={img.preview} alt={`参考图 ${index + 1}`} className="w-full h-full object-cover" />
                        <button
                          onClick={() => setReferenceImages((prev) => prev.filter((_, i) => i !== index))}
                          className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-black/80 rounded-full text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs px-2 py-1">
                          reference_image {index + 1}
                        </div>
                      </div>
                    ))}
                    {referenceImages.length < 4 && (
                      <label className="aspect-square rounded-lg border-2 border-dashed border-border hover:border-primary-500 flex items-center justify-center cursor-pointer transition-colors">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleReferenceUpload}
                          className="hidden"
                          disabled={uploadingImage}
                        />
                        <div className="text-center">
                          {uploadingImage ? (
                            <div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
                          ) : (
                            <>
                              <Upload className="w-6 h-6 text-foreground-muted mx-auto mb-1" />
                              <span className="text-xs text-foreground-muted">上传</span>
                            </>
                          )}
                        </div>
                      </label>
                    )}
                  </div>
                </div>
              )}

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

                <div className="grid grid-cols-2 gap-4">
                  {/* Channel */}
                  <div>
                    <label className="block text-sm text-foreground-muted mb-2 flex items-center gap-1">
                      <RadioTower className="w-3.5 h-3.5" />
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

                  {/* Duration */}
                  <div>
                    <label className="block text-sm text-foreground-muted mb-2">
                      时长
                    </label>
                    <Select
                      value={form.duration}
                      onValueChange={(value) => setForm({ ...form, duration: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择时长" />
                      </SelectTrigger>
                      <SelectContent>
                        {config.durations.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <p className="text-xs text-foreground-muted">
                  {config.source === "backend"
                    ? "时长选项来自后端可用模型配置。"
                    : "时长选项当前为前端预置兜底；后端配置接口就绪后将自动替换。提交时按所选值原样传给后端。"}
                </p>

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

                  {/* Watermark */}
                  <div>
                    <label className="block text-sm text-foreground-muted mb-2 flex items-center gap-1">
                      <Webhook className="w-3.5 h-3.5" />
                      水印
                    </label>
                    <div className="flex items-center gap-3 p-3 rounded-lg border border-border">
                      <Switch
                        checked={form.watermark}
                        onCheckedChange={(checked) => setForm({ ...form, watermark: checked })}
                      />
                      <span className="text-sm">{form.watermark ? "添加水印" : "不添加水印"}</span>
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
                        onClick={() => setForm({ ...form, quantity: Math.max(1, form.quantity - 1) })}
                        disabled={form.quantity <= 1}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center">{form.quantity}</span>
                      <button
                        className="p-2 rounded-lg hover:bg-surface-hover"
                        onClick={() => setForm({ ...form, quantity: Math.min(10, form.quantity + 1) })}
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
                <span className={`font-semibold ${creditsBalance < calculateCredits() ? "text-error" : "text-foreground"}`}>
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
                disabled={!form.prompt || uploadingImage || calculateCredits() > creditsBalance}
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
                  <p className="text-xs text-foreground-muted">创建您的第一个视频生成任务</p>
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
                          {task.task_type === "video_model" ? "视频生成" : task.task_type}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded ${
                          task.status === "completed" ? "bg-success/20 text-success" :
                          task.status === "processing" ? "bg-info/20 text-info" :
                          task.status === "failed" ? "bg-error/20 text-error" :
                          "bg-foreground-muted/20 text-foreground-muted"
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
