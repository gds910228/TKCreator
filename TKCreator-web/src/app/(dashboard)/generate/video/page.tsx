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
  { id: "sora-2", name: "Sora-2", credits: "2积分", paid: false },
  { id: "sora-2-pro", name: "Sora-2 Pro", credits: "42积分", paid: false },
  { id: "veo3", name: "Veo3", credits: "11积分", paid: false },
  { id: "veo3.1", name: "Veo3.1", credits: "11积分", paid: false, supportsStartEndFrames: true },
  { id: "veo3.1-pro", name: "Veo3.1 Pro", credits: "53积分", paid: false, supportsStartEndFrames: true },
  { id: "veo3.1-components", name: "Veo3.1 Components", credits: "11积分", paid: false, supportsThreeReferences: true },
]

const durations = [
  { id: "10", name: "10s 高清" },
  { id: "15", name: "15s 高清" },
  { id: "25", name: "25s 标清" },
]

// Credits cost mapping per model
// ⚠️ 重要修正：基于实际充值比例定价
// - 兔子平台充值汇率：$5 = ￥3.5，即 $1 = ￥0.7
// - 实际充值比例：￥79.2 = 1000积分（包年优惠），即 1积分 ≈ ￥0.0792
// - 定价目标：成本×1.2-2.5倍（保证合理利润）
//
// 各模型成本分析（每次调用）：
// - sora-2: $0.1 = ￥0.07
// - sora-2-pro: $4 = ￥2.8
// - veo3: $1 = ￥0.7
// - veo3.1: $1 = ￥0.7
// - veo3.1-pro: $5 = ￥3.5
// - veo3.1-components: $1 = ￥0.7
const CREDITS_COST: Record<string, Record<string, number>> = {
  // sora-2: 成本￥0.07，定价2积分（￥0.1584，2.3倍利润，引流款）
  "sora-2": { "10": 2, "15": 2, "25": 2 },
  // sora-2-pro: 成本￥2.8，定价42积分（￥3.3264，1.2倍利润）
  "sora-2-pro": { "10": 42, "15": 42, "25": 42 },
  // veo3: 成本￥0.7，定价11积分（￥0.8712，1.2倍利润）
  "veo3": { "10": 11, "15": 11, "25": 11 },
  // veo3.1: 成本￥0.7，定价11积分（￥0.8712，1.2倍利润）
  "veo3.1": { "10": 11, "15": 11, "25": 11 },
  // veo3.1-pro: 成本￥3.5，定价53积分（￥4.1976，1.2倍利润）
  "veo3.1-pro": { "10": 53, "15": 53, "25": 53 },
  // veo3.1-components: 成本￥0.7，定价11积分（￥0.8712，1.2倍利润）
  "veo3.1-components": { "10": 11, "15": 11, "25": 11 },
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
    startFrameUrl: "",
    endFrameUrl: "",
    referenceImages: ["", "", ""], // For veo3.1-components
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

  const [selectedStartFrame, setSelectedStartFrame] = useState<{
    file: File | null
    preview: string
    url: string
  }>({
    file: null,
    preview: "",
    url: ""
  })

  const [selectedEndFrame, setSelectedEndFrame] = useState<{
    file: File | null
    preview: string
    url: string
  }>({
    file: null,
    preview: "",
    url: ""
  })

  const [selectedReferenceImages, setSelectedReferenceImages] = useState<{
    file: File | null
    preview: string
    url: string
  }[]>([
    { file: null, preview: "", url: "" },
    { file: null, preview: "", url: "" },
    { file: null, preview: "", url: "" },
  ])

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

  const handleStartFrameSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('图片大小不能超过10MB')
      return
    }

    setError('')
    setUploadingImage(true)

    try {
      const preview = URL.createObjectURL(file)
      setSelectedStartFrame({
        file,
        preview,
        url: ''
      })

      const formData = new FormData()
      formData.append('file', file)
      formData.append('is_public', 'false')

      const asset = await assetsApi.uploadAsset(formData)

      setSelectedStartFrame({
        file,
        preview,
        url: asset.file_url
      })

      setForm({ ...form, startFrameUrl: asset.file_url })
    } catch (err: any) {
      console.error('Failed to upload start frame:', err)
      setError(err.message || '首帧上传失败，请重试')
      setSelectedStartFrame({
        file: null,
        preview: '',
        url: ''
      })
    } finally {
      setUploadingImage(false)
    }
  }

  const handleEndFrameSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('图片大小不能超过10MB')
      return
    }

    setError('')
    setUploadingImage(true)

    try {
      const preview = URL.createObjectURL(file)
      setSelectedEndFrame({
        file,
        preview,
        url: ''
      })

      const formData = new FormData()
      formData.append('file', file)
      formData.append('is_public', 'false')

      const asset = await assetsApi.uploadAsset(formData)

      setSelectedEndFrame({
        file,
        preview,
        url: asset.file_url
      })

      setForm({ ...form, endFrameUrl: asset.file_url })
    } catch (err: any) {
      console.error('Failed to upload end frame:', err)
      setError(err.message || '尾帧上传失败，请重试')
      setSelectedEndFrame({
        file: null,
        preview: '',
        url: ''
      })
    } finally {
      setUploadingImage(false)
    }
  }

  const handleReferenceImageSelect = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('图片大小不能超过10MB')
      return
    }

    setError('')
    setUploadingImage(true)

    try {
      const preview = URL.createObjectURL(file)
      const newSelectedImages = [...selectedReferenceImages]
      newSelectedImages[index] = {
        file,
        preview,
        url: ''
      }
      setSelectedReferenceImages(newSelectedImages)

      const formData = new FormData()
      formData.append('file', file)
      formData.append('is_public', 'false')

      const asset = await assetsApi.uploadAsset(formData)

      newSelectedImages[index] = {
        file,
        preview,
        url: asset.file_url
      }
      setSelectedReferenceImages(newSelectedImages)

      const newReferenceImages = [...form.referenceImages]
      newReferenceImages[index] = asset.file_url
      setForm({ ...form, referenceImages: newReferenceImages })
    } catch (err: any) {
      console.error('Failed to upload reference image:', err)
      setError(err.message || '参考图上传失败，请重试')
      const newSelectedImages = [...selectedReferenceImages]
      newSelectedImages[index] = {
        file: null,
        preview: '',
        url: ''
      }
      setSelectedReferenceImages(newSelectedImages)
    } finally {
      setUploadingImage(false)
    }
  }

  const removeStartFrame = () => {
    setSelectedStartFrame({
      file: null,
      preview: '',
      url: ''
    })
    setForm({ ...form, startFrameUrl: '' })
  }

  const removeEndFrame = () => {
    setSelectedEndFrame({
      file: null,
      preview: '',
      url: ''
    })
    setForm({ ...form, endFrameUrl: '' })
  }

  const removeReferenceImage = (index: number) => {
    const newSelectedImages = [...selectedReferenceImages]
    newSelectedImages[index] = {
      file: null,
      preview: '',
      url: ''
    }
    setSelectedReferenceImages(newSelectedImages)

    const newReferenceImages = [...form.referenceImages]
    newReferenceImages[index] = ""
    setForm({ ...form, referenceImages: newReferenceImages })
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
      // Build input_params based on model type
      let inputParams: any = {
        prompt: form.prompt,
        aspect_ratio: form.aspectRatio,
        duration: parseInt(form.duration),
        quantity: form.quantity,
      }

      // Handle different image requirements based on model
      const selectedModel = models.find(m => m.id === form.model)

      if (selectedModel?.supportsStartEndFrames) {
        // veo3.1 and veo3.1-pro: use start_frame_url and end_frame_url (optional)
        if (form.startFrameUrl) {
          inputParams.start_frame_url = form.startFrameUrl
        }
        if (form.endFrameUrl) {
          inputParams.end_frame_url = form.endFrameUrl
        }
      } else if (selectedModel?.supportsThreeReferences) {
        // veo3.1-components: use reference_images array
        const validReferences = form.referenceImages.filter(url => url !== "")
        if (validReferences.length > 0) {
          inputParams.reference_images = validReferences
        }
      } else {
        // Other models: use single image_url
        if (form.imageUrl) {
          inputParams.product_image_url = form.imageUrl
        }
      }

      // Create task via API
      const taskData: CreateTaskRequest = {
        task_type: "video_model",
        model: form.model as any,
        input_params: inputParams,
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

              {/* Image Upload - Dynamic based on model */}
              {(() => {
                const selectedModel = models.find(m => m.id === form.model)

                // veo3.1 and veo3.1-pro: Start and End frames (optional)
                if (selectedModel?.supportsStartEndFrames) {
                  return (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">首帧图片（可选）</label>
                        <p className="text-sm text-foreground-muted mb-2">
                          上传视频的第一帧图片，可提升生成效果
                        </p>

                        {selectedStartFrame.preview ? (
                          <div className="relative w-full h-40 border rounded-lg overflow-hidden">
                            <img
                              src={selectedStartFrame.preview}
                              alt="Start frame preview"
                              className="w-full h-full object-cover"
                            />
                            <button
                              onClick={removeStartFrame}
                              className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                              disabled={uploadingImage}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleStartFrameSelect}
                              className="hidden"
                              id="start-frame-input"
                              disabled={uploadingImage}
                            />
                            <Button
                              variant="outline"
                              className="w-full h-24"
                              onClick={() => document.getElementById('start-frame-input')?.click()}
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
                                    <span className="text-sm">点击上传首帧图片</span>
                                  </>
                                )}
                              </div>
                            </Button>
                          </>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium mb-2">尾帧图片（可选）</label>
                        <p className="text-sm text-foreground-muted mb-2">
                          上传视频的最后一帧图片，可提升生成效果
                        </p>

                        {selectedEndFrame.preview ? (
                          <div className="relative w-full h-40 border rounded-lg overflow-hidden">
                            <img
                              src={selectedEndFrame.preview}
                              alt="End frame preview"
                              className="w-full h-full object-cover"
                            />
                            <button
                              onClick={removeEndFrame}
                              className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                              disabled={uploadingImage}
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleEndFrameSelect}
                              className="hidden"
                              id="end-frame-input"
                              disabled={uploadingImage}
                            />
                            <Button
                              variant="outline"
                              className="w-full h-24"
                              onClick={() => document.getElementById('end-frame-input')?.click()}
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
                                    <span className="text-sm">点击上传尾帧图片</span>
                                  </>
                                )}
                              </div>
                            </Button>
                          </>
                        )}
                      </div>

                      <p className="text-xs text-foreground-muted">
                        支持 JPG、PNG、WEBP 格式，最大10MB。首尾帧同时上传可获得最佳效果。
                      </p>
                    </div>
                  )
                }

                // veo3.1-components: 3 reference images
                if (selectedModel?.supportsThreeReferences) {
                  return (
                    <div className="space-y-4">
                      <label className="block text-sm font-medium mb-2">参考图片（最多3张）</label>
                      <p className="text-sm text-foreground-muted mb-2">
                        上传1-3张参考图片
                      </p>

                      {selectedReferenceImages.map((selectedImage, index) => (
                        <div key={index}>
                          <label className="block text-sm text-foreground-muted mb-2">
                            参考图 {index + 1}
                          </label>

                          {selectedImage.preview ? (
                            <div className="relative w-full h-40 border rounded-lg overflow-hidden">
                              <img
                                src={selectedImage.preview}
                                alt={`Reference ${index + 1} preview`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                onClick={() => removeReferenceImage(index)}
                                className="absolute top-2 right-2 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                                disabled={uploadingImage}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleReferenceImageSelect(index, e)}
                                className="hidden"
                                id={`reference-image-input-${index}`}
                                disabled={uploadingImage}
                              />
                              <Button
                                variant="outline"
                                className="w-full h-24"
                                onClick={() => document.getElementById(`reference-image-input-${index}`)?.click()}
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
                                      <span className="text-sm">点击上传参考图 {index + 1}</span>
                                    </>
                                  )}
                                </div>
                              </Button>
                            </>
                          )}
                        </div>
                      ))}

                      <p className="text-xs text-foreground-muted">
                        支持 JPG、PNG、WEBP 格式，最大10MB
                      </p>
                    </div>
                  )
                }

                // Default: Single image upload
                return (
                  <div>
                    <label className="block text-sm font-medium mb-2">参考图片</label>
                    <p className="text-sm text-foreground-muted mb-2">
                      可选择上传1张图片作为参考，禁止上传包含真人、版权侵权或其他违规内容的图片
                    </p>

                    {selectedImage.preview ? (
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
                )
              })()}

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
