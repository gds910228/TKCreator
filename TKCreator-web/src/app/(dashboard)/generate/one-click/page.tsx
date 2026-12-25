"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Sparkles,
  AlertCircle,
  Film,
  User,
  ShoppingBag,
  ChevronUp,
  ChevronDown,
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
import { tasksApi, creditsApi, describeApiError, type Task, type CreateTaskRequest } from "@/lib/api"

// Mock templates - in production, these would come from API
const templates = [
  { id: "template_1", name: "产品展示", duration: "15s", credits: 10 },
  { id: "template_2", name: "开箱评测", duration: "30s", credits: 15 },
  { id: "template_3", name: "使用教程", duration: "45s", credits: 20 },
  { id: "template_4", name: "对比展示", duration: "20s", credits: 12 },
]

// Mock digital humans - in production, these would come from API
const digitalHumans = [
  { id: "dh_1", name: "小美", gender: "女", style: "清新" },
  { id: "dh_2", name: "阿强", gender: "男", style: "专业" },
  { id: "dh_3", name: "丽丽", gender: "女", style: "活泼" },
  { id: "none", name: "不使用数字人", gender: "-", style: "-" },
]

const CREDITS_COST = {
  base: 10,
  perSecond: 0.5,
  digitalHuman: 5,
}

const statusLabels: Record<string, string> = {
  pending: "等待中",
  queued: "排队中",
  processing: "处理中",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
}

export default function OneClickGeneratePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [creditsBalance, setCreditsBalance] = useState<number>(20)
  const [recentTasks, setRecentTasks] = useState<Task[]>([])
  const [notice, setNotice] = useState("")
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)

  const [form, setForm] = useState({
    template: "template_1",
    productName: "",
    productDescription: "",
    productImages: [] as string[],
    digitalHuman: "none",
    script: "",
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
        const response = await tasksApi.getTasks({ task_type: 'one_click', limit: 5 })
        setRecentTasks(response.data)
      } catch (err) {
        console.error("Failed to load tasks:", err)
      }
    }
    loadTasks()
  }, [])

  const calculateCredits = () => {
    const templateCredits = templates.find(t => t.id === form.template)?.credits || 10
    const dhCredits = form.digitalHuman !== "none" ? CREDITS_COST.digitalHuman : 0
    return (templateCredits + dhCredits) * form.quantity
  }

  const handleSubmit = async () => {
    setError("")

    if (!form.productName) {
      setError("请输入产品名称")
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
        task_type: "one_click",
        model: "veo3.1" as any,
        input_params: {
          prompt: form.script || `为${form.productName}生成一键成片视频`,
          product_name: form.productName,
          product_description: form.productDescription,
          digital_human_id: form.digitalHuman !== "none" ? form.digitalHuman : undefined,
          quantity: form.quantity,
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
      link.download = "one_click_result"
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

  const getTaskLabel = (task: Task) => {
    return (
      (task.input_params?.product_name as string) ||
      `一键成片 #${task.id.slice(-4)}`
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">一键成片</h1>
        <p className="text-foreground-secondary">选择模板，输入产品信息，快速生成带货视频</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardContent className="pt-6 space-y-6">
              {/* Template Selection */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 选择模板
                </label>
                <div className="grid grid-cols-2 gap-4">
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      className={`p-4 rounded-lg border text-left transition-colors ${
                        form.template === template.id
                          ? "border-primary-500 bg-primary-500/10"
                          : "border-border hover:border-border-hover"
                      }`}
                      onClick={() => setForm({ ...form, template: template.id })}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <Film className="w-5 h-5 text-primary-400" />
                        <span className="font-medium">{template.name}</span>
                      </div>
                      <div className="text-xs text-foreground-muted">
                        时长：{template.duration} | {template.credits}积分
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Product Info */}
              <div className="space-y-4">
                <h4 className="font-medium">产品信息</h4>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    <span className="text-error">*</span> 产品名称
                  </label>
                  <Input
                    placeholder="例如：无线蓝牙耳机"
                    value={form.productName}
                    onChange={(e) => setForm({ ...form, productName: e.target.value })}
                    icon={<ShoppingBag className="w-4 h-4" />}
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
                    rows={3}
                  />
                </div>
              </div>

              {/* Digital Human */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  数字人主播
                </label>
                <Select
                  value={form.digitalHuman}
                  onValueChange={(value) => setForm({ ...form, digitalHuman: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择数字人" />
                  </SelectTrigger>
                  <SelectContent>
                    {digitalHumans.map((dh) => (
                      <SelectItem key={dh.id} value={dh.id}>
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4" />
                          <span>{dh.name}</span>
                          <span className="text-xs text-foreground-muted">
                            {dh.gender} | {dh.style}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.digitalHuman !== "none" && (
                  <p className="text-xs text-foreground-muted mt-2">
                    使用数字人主播将额外消耗 {CREDITS_COST.digitalHuman} 积分
                  </p>
                )}
              </div>

              {/* Script */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  视频脚本（可选）
                </label>
                <Textarea
                  placeholder="如果不填写，将使用 AI 自动生成脚本"
                  value={form.script}
                  onChange={(e) => setForm({ ...form, script: e.target.value })}
                  rows={4}
                />
              </div>

              {/* Quantity */}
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
                disabled={!form.productName || calculateCredits() > creditsBalance}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {calculateCredits() > creditsBalance ? "积分不足" : "立即生成"}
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
                    创建您的第一个一键成片任务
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
                            <AlertCircle className="w-3 h-3" />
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
