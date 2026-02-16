"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Film,
  Image,
  User,
  Sparkles,
  Upload,
  X,
  Check,
} from "lucide-react"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui"

// Mock templates
const templates = [
  {
    id: "ugc_sora2",
    name: "UGC 带货 (Sora2)",
    description: "AI 生成产品带货视频，适合电商推广",
    icon: Film,
    cost: "8-25 积分",
    duration: "4-30 秒",
  },
  {
    id: "veo3_digital_human",
    name: "Veo3 数字人 + 实拍",
    description: "AI 数字人口播 + 实拍视频结合",
    icon: User,
    cost: "15-30 积分",
    duration: "15-60 秒",
  },
  {
    id: "video_collage",
    name: "视频拼接",
    description: "将多个视频素材拼接成一个完整视频",
    icon: Film,
    cost: "5 积分",
    duration: "不限",
  },
]

// Mock digital humans
const digitalHumans = [
  { id: "dh_001", name: "小美", gender: "女", style: "清新" },
  { id: "dh_002", name: "阿强", gender: "男", style: "专业" },
  { id: "dh_003", name: "丽丽", gender: "女", style: "活泼" },
]

export default function NewTaskPage() {
  const router = useRouter()
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null)
  const [step, setStep] = useState(1)

  // Form state
  const [form, setForm] = useState({
    // UGC 带货
    productName: "",
    productDescription: "",
    productImages: [] as File[],
    language: "中文",
    duration: "15",

    // 数字人
    digitalHumanId: "",
    script: "",
    shipaiVideo: null as File | null,

    // 视频拼接
    videoFiles: [] as File[],
  })

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    setForm({ ...form, productImages: [...form.productImages, ...files] })
  }

  const handleRemoveImage = (index: number) => {
    setForm({
      ...form,
      productImages: form.productImages.filter((_, i) => i !== index),
    })
  }

  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    setForm({ ...form, videoFiles: [...form.videoFiles, ...files] })
  }

  const handleRemoveVideo = (index: number) => {
    setForm({
      ...form,
      videoFiles: form.videoFiles.filter((_, i) => i !== index),
    })
  }

  const handleSubmit = async () => {
    // TODO: Call API to create task
    console.log("Submitting task:", form)
    alert("任务创建成功！请到'我的任务'页面查看进度")
    router.push("/tasks")
  }

  const renderTemplateSelection = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {templates.map((template) => (
        <Card
          key={template.id}
          className={`cursor-pointer transition-all hover:border-primary-500 ${
            selectedTemplate === template.id ? "border-primary-500 ring-2 ring-primary-500/20" : ""
          }`}
          onClick={() => setSelectedTemplate(template.id)}
        >
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary-500/20 flex items-center justify-center mx-auto mb-4">
                <template.icon className="w-8 h-8 text-primary-400" />
              </div>
              <h3 className="font-semibold mb-2">{template.name}</h3>
              <p className="text-sm text-foreground-secondary mb-4">
                {template.description}
              </p>
              <div className="flex justify-center gap-4 text-sm text-foreground-muted">
                <span>{template.cost}</span>
                <span>{template.duration}</span>
              </div>
            </div>
            {selectedTemplate === template.id && (
              <div className="mt-4 flex items-center justify-center text-primary-400">
                <Check className="w-5 h-5 mr-1" />
                已选择
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )

  const renderUGCForm = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">产品信息</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              产品名称 <span className="text-error">*</span>
            </label>
            <Input
              placeholder="例如：无线蓝牙耳机"
              value={form.productName}
              onChange={(e) => setForm({ ...form, productName: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">
              产品描述
            </label>
            <Textarea
              placeholder="描述产品的特点、优势等信息"
              value={form.productDescription}
              onChange={(e) => setForm({ ...form, productDescription: e.target.value })}
              rows={4}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">
              产品图片 <span className="text-error">*</span>
            </label>
            <div
              className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary-500 transition-colors cursor-pointer"
              onClick={() => document.getElementById("product-images-input")?.click()}
            >
              <Upload className="w-8 h-8 text-foreground-muted mx-auto mb-2" />
              <p className="text-sm text-foreground-secondary">
                点击上传产品图片（最多 9 张）
              </p>
              <input
                id="product-images-input"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
            {form.productImages.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-4">
                {form.productImages.map((file, index) => (
                  <div key={index} className="relative aspect-square">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="w-full h-full object-cover rounded-lg"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="absolute top-1 right-1"
                      onClick={() => handleRemoveImage(index)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">语言</label>
              <Select
                value={form.language}
                onValueChange={(value) => setForm({ ...form, language: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择语言" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="中文">中文</SelectItem>
                  <SelectItem value="英语">英语</SelectItem>
                  <SelectItem value="日语">日语</SelectItem>
                  <SelectItem value="韩语">韩语</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">视频时长</label>
              <Select
                value={form.duration}
                onValueChange={(value) => setForm({ ...form, duration: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择时长" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 秒</SelectItem>
                  <SelectItem value="30">30 秒</SelectItem>
                  <SelectItem value="60">60 秒</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => setStep(1)}>
          返回
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={!form.productName || form.productImages.length === 0}
        >
          <Sparkles className="w-4 h-4 mr-2" />
          创建任务
        </Button>
      </div>
    </div>
  )

  const renderDigitalHumanForm = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">数字人配置</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              选择数字人 <span className="text-error">*</span>
            </label>
            <Select
              value={form.digitalHumanId}
              onValueChange={(value) => setForm({ ...form, digitalHumanId: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择数字人" />
              </SelectTrigger>
              <SelectContent>
                {digitalHumans.map((dh) => (
                  <SelectItem key={dh.id} value={dh.id}>
                    {dh.name} ({dh.gender}·{dh.style})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">
              口播台词 <span className="text-error">*</span>
            </label>
            <Textarea
              placeholder="输入数字人需要口播的台词内容..."
              value={form.script}
              onChange={(e) => setForm({ ...form, script: e.target.value })}
              rows={6}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">
              上传实拍视频
            </label>
            <div
              className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary-500 transition-colors cursor-pointer"
              onClick={() => document.getElementById("video-upload-input")?.click()}
            >
              <Upload className="w-8 h-8 text-foreground-muted mx-auto mb-2" />
              <p className="text-sm text-foreground-secondary">
                点击上传实拍视频（可选）
              </p>
              <input
                id="video-upload-input"
                type="file"
                accept="video/*"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) setForm({ ...form, shipaiVideo: file })
                }}
                className="hidden"
              />
            </div>
            {form.shipaiVideo && (
              <div className="mt-4 flex items-center gap-2">
                <Film className="w-4 h-4 text-foreground-muted flex-shrink-0" />
                <span className="text-sm">{form.shipaiVideo.name}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setForm({ ...form, shipaiVideo: null })}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => setStep(1)}>
          返回
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={!form.digitalHumanId || !form.script}
        >
          <Sparkles className="w-4 h-4 mr-2" />
          创建任务
        </Button>
      </div>
    </div>
  )

  const renderVideoCollageForm = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">上传视频素材</h3>
        <div
          className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary-500 transition-colors cursor-pointer"
          onClick={() => document.getElementById("collage-video-input")?.click()}
        >
          <Upload className="w-8 h-8 text-foreground-muted mx-auto mb-2" />
          <p className="text-sm text-foreground-secondary">
            点击上传视频素材（支持多个视频）
          </p>
          <input
            id="collage-video-input"
            type="file"
            accept="video/*"
            multiple
            onChange={handleVideoUpload}
            className="hidden"
          />
        </div>
        {form.videoFiles.length > 0 && (
          <div className="space-y-2 mt-4">
            {form.videoFiles.map((file, index) => (
              <div key={index} className="flex items-center gap-2 bg-surface rounded-lg p-2">
                <Film className="w-4 h-4 text-foreground-muted flex-shrink-0" />
                <span className="text-sm flex-1 truncate">{file.name}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRemoveVideo(index)}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => setStep(1)}>
          返回
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={form.videoFiles.length === 0}
        >
          <Sparkles className="w-4 h-4 mr-2" />
          创建任务
        </Button>
      </div>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">发起任务</h1>
        <p className="text-foreground-secondary">
          选择任务类型，填写相关信息，AI 将自动为您生成视频内容
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-4">
        <div className={`flex items-center gap-2 ${step >= 1 ? "text-primary-400" : "text-foreground-muted"}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            step >= 1 ? "bg-primary-500 text-white" : "bg-foreground-muted"
          }`}>
            1
          </div>
          <span>选择模板</span>
        </div>
        <div className="w-12 h-px bg-border" />
        <div className={`flex items-center gap-2 ${step >= 2 ? "text-primary-400" : "text-foreground-muted"}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            step >= 2 ? "bg-primary-500 text-white" : "bg-foreground-muted"
          }`}>
            2
          </div>
          <span>填写信息</span>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          {step === 1 ? (
            <div className="space-y-6">
              {renderTemplateSelection()}
              <div className="flex justify-center">
                <Button
                  onClick={() => setStep(2)}
                  disabled={!selectedTemplate}
                  className="px-8"
                >
                  下一步
                </Button>
              </div>
            </div>
          ) : (
            <>
              {selectedTemplate === "ugc_sora2" && renderUGCForm()}
              {selectedTemplate === "veo3_digital_human" && renderDigitalHumanForm()}
              {selectedTemplate === "video_collage" && renderVideoCollageForm()}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
