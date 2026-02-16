"use client"

import { useState } from "react"
import {
  Brain,
  Upload,
  Image as ImageIcon,
  Video,
  Copy,
  Sparkles,
  X,
} from "lucide-react"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Textarea,
} from "@/components/ui"

export default function ReversePromptPage() {
  const [mediaType, setMediaType] = useState<"image" | "video" | null>(null)
  const [mediaFile, setMediaFile] = useState<File | null>(null)
  const [mediaPreview, setMediaPreview] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [prompt, setPrompt] = useState("")
  const [analysisComplete, setAnalysisComplete] = useState(false)

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setMediaFile(file)
    setAnalysisComplete(false)
    setPrompt("")

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setMediaPreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleAnalyze = async () => {
    if (!mediaFile) return

    setIsAnalyzing(true)

    // TODO: Call API to analyze media and reverse engineer prompt
    // Mock: Simulate analysis
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Mock result
    const mockPrompt = mediaType === "image"
      ? "A professional product photography of a sleek wireless earbuds case, minimalist design, white background, soft lighting, studio quality, 8k resolution, commercial photography style"
      : "Cinematic product showcase, smooth camera movement around wireless earbuds, modern minimalist aesthetic, soft gradient lighting, professional commercial video, 4k quality, smooth transitions"

    setPrompt(mockPrompt)
    setAnalysisComplete(true)
    setIsAnalyzing(false)
  }

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(prompt)
    alert("提示词已复制到剪贴板")
  }

  const handleClear = () => {
    setMediaType(null)
    setMediaFile(null)
    setMediaPreview(null)
    setPrompt("")
    setAnalysisComplete(false)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">反推提示词</h1>
        <p className="text-foreground-secondary">
          上传视频或图片，AI 将自动分析并生成提示词，方便您学习和修改
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              上传媒体文件
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Type Selection */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant={mediaType === "image" ? "default" : "outline"}
                className="h-24 flex flex-col gap-2"
                onClick={() => {
                  setMediaType("image")
                  setMediaFile(null)
                  setMediaPreview(null)
                  setAnalysisComplete(false)
                  setPrompt("")
                }}
              >
                <ImageIcon className="w-6 h-6" />
                <span>分析图片</span>
              </Button>
              <Button
                variant={mediaType === "video" ? "default" : "outline"}
                className="h-24 flex flex-col gap-2"
                onClick={() => {
                  setMediaType("video")
                  setMediaFile(null)
                  setMediaPreview(null)
                  setAnalysisComplete(false)
                  setPrompt("")
                }}
              >
                <Video className="w-6 h-6" />
                <span>分析视频</span>
              </Button>
            </div>

            {/* File Upload */}
            {mediaType && !mediaFile && (
              <div
                className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary-500 transition-colors cursor-pointer"
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <Upload className="w-12 h-12 text-foreground-muted mx-auto mb-4" />
                <p className="text-foreground-secondary mb-2">
                  点击上传{mediaType === "image" ? "图片" : "视频"}文件
                </p>
                <p className="text-sm text-foreground-muted">
                  支持 JPG、PNG、MP4、MOV 格式，最大 50MB
                </p>
                <input
                  id="file-input"
                  type="file"
                  accept={mediaType === "image" ? "image/*" : "video/*"}
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
            )}

            {/* File Preview */}
            {mediaFile && mediaPreview && (
              <div className="relative">
                {mediaType === "image" ? (
                  <img
                    src={mediaPreview}
                    alt="Preview"
                    className="w-full h-48 object-cover rounded-lg"
                  />
                ) : (
                  <video
                    src={mediaPreview}
                    controls
                    className="w-full h-48 object-cover rounded-lg"
                  />
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={handleClear}
                >
                  <X className="w-4 h-4" />
                </Button>
                <p className="text-sm text-foreground-muted mt-2">
                  {mediaFile.name} ({(mediaFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              </div>
            )}

            {/* Analyze Button */}
            {mediaFile && !analysisComplete && (
              <Button
                className="w-full"
                onClick={handleAnalyze}
                disabled={isAnalyzing}
              >
                {isAnalyzing ? (
                  <>
                    <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                    正在分析...
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4 mr-2" />
                    开始分析
                  </>
                )}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Result Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5" />
              分析结果
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!analysisComplete ? (
              <div className="h-64 flex flex-col items-center justify-center text-foreground-muted">
                <Brain className="w-16 h-16 mb-4 opacity-50" />
                <p>上传文件后点击"开始分析"获取提示词</p>
              </div>
            ) : (
              <>
                <div className="bg-surface rounded-lg p-4">
                  <p className="text-sm text-foreground-secondary mb-2">
                    生成的提示词：
                  </p>
                  <p className="text-foreground whitespace-pre-wrap">
                    {prompt}
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button onClick={handleCopyPrompt} className="flex-1">
                    <Copy className="w-4 h-4 mr-2" />
                    复制提示词
                  </Button>
                  <Button variant="outline" className="flex-1">
                    <Sparkles className="w-4 h-4 mr-2" />
                    去生成
                  </Button>
                </div>

                <div className="bg-primary-500/10 rounded-lg p-4">
                  <p className="text-sm text-primary-300">
                    💡 提示：您可以根据产品特点修改上述提示词，然后用于视频或图片生成
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
