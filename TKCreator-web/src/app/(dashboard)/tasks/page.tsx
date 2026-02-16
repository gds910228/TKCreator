"use client"

import { useState, useEffect } from "react"
import {
  Film,
  Image,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Download,
  Trash2,
  RefreshCw,
} from "lucide-react"
import {
  Button,
  Card,
  CardContent,
  Badge,
} from "@/components/ui"

// Mock task data
const mockTasks = [
  {
    id: "task_001",
    type: "video",
    title: "产品展示视频 - 无线耳机",
    status: "completed",
    progress: 100,
    thumbnail: "https://example.com/thumb1.jpg",
    created_at: "2026-02-15T10:00:00Z",
    completed_at: "2026-02-15T10:05:00Z",
    cost: 20,
  },
  {
    id: "task_002",
    type: "image",
    title: "产品主图生成 - 手机壳",
    status: "completed",
    progress: 100,
    thumbnail: "https://example.com/thumb2.jpg",
    created_at: "2026-02-14T15:30:00Z",
    completed_at: "2026-02-14T15:32:00Z",
    cost: 2,
  },
  {
    id: "task_003",
    type: "video",
    title: "爆款复刻 - 美妆产品",
    status: "processing",
    progress: 65,
    thumbnail: null,
    created_at: "2026-02-16T09:00:00Z",
    completed_at: null,
    cost: 15,
  },
  {
    id: "task_004",
    type: "video",
    title: "一键成片 - 开箱评测",
    status: "failed",
    progress: 30,
    thumbnail: null,
    created_at: "2026-02-16T08:00:00Z",
    completed_at: null,
    cost: 0,
    error: "积分不足，任务已取消",
  },
]

const statusConfig = {
  pending: { label: "等待中", color: "bg-foreground-muted", icon: Clock },
  queued: { label: "排队中", color: "bg-foreground-muted", icon: Clock },
  processing: { label: "处理中", color: "bg-primary-500", icon: Loader2 },
  completed: { label: "已完成", color: "bg-success", icon: CheckCircle },
  failed: { label: "失败", color: "bg-error", icon: XCircle },
}

export default function TasksPage() {
  const [tasks, setTasks] = useState(mockTasks)
  const [filter, setFilter] = useState<"all" | "pending" | "completed" | "failed">("all")

  const filteredTasks = tasks.filter((task) => {
    if (filter === "all") return true
    if (filter === "pending") return ["pending", "queued", "processing"].includes(task.status)
    if (filter === "completed") return task.status === "completed"
    if (filter === "failed") return task.status === "failed"
    return true
  })

  const handleDelete = (id: string) => {
    if (!confirm("确定要删除这个任务吗？")) return
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }

  const handleDownload = (task: any) => {
    // TODO: Call API to download result
    alert(`下载任务：${task.title}`)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">我的任务</h1>
          <p className="text-foreground-secondary">查看和管理您的所有生成任务</p>
        </div>
        <Button variant="outline" onClick={() => setTasks(mockTasks)}>
          <RefreshCw className="w-4 h-4 mr-2" />
          刷新
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-border">
        {[
          { value: "all", label: "全部" },
          { value: "pending", label: "进行中" },
          { value: "completed", label: "已完成" },
          { value: "failed", label: "失败" },
        ].map((tab) => (
          <Button
            key={tab.value}
            variant={filter === tab.value ? "default" : "ghost"}
            size="sm"
            onClick={() => setFilter(tab.value as any)}
            className="rounded-none border-b-2 border-transparent data-[active=true]:border-primary-500"
            data-active={filter === tab.value}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-4">
        {filteredTasks.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-foreground-muted">
              <Film className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>暂无任务记录</p>
              <p className="text-sm">创建一个新任务开始生成</p>
            </CardContent>
          </Card>
        ) : (
          filteredTasks.map((task) => {
            const StatusIcon = statusConfig[task.status as keyof typeof statusConfig].icon
            const statusInfo = statusConfig[task.status as keyof typeof statusConfig]

            return (
              <Card key={task.id}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {/* Thumbnail */}
                    <div className="w-32 h-24 bg-surface rounded-lg flex items-center justify-center flex-shrink-0">
                      {task.thumbnail ? (
                        <img
                          src={task.thumbnail}
                          alt={task.title}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : (
                        task.type === "video" ? (
                          <Film className="w-8 h-8 text-foreground-muted" />
                        ) : (
                          <Image className="w-8 h-8 text-foreground-muted" />
                        )
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold truncate">{task.title}</h3>
                          <p className="text-sm text-foreground-muted">
                            {new Date(task.created_at).toLocaleString("zh-CN")}
                          </p>
                        </div>
                        <Badge className={statusInfo.color}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {statusInfo.label}
                        </Badge>
                      </div>

                      {/* Progress Bar */}
                      {task.status === "processing" && (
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
                      {task.status === "failed" && task.error && (
                        <p className="text-sm text-error mb-2">{task.error}</p>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2">
                        {task.status === "completed" && (
                          <Button size="sm" variant="outline" onClick={() => handleDownload(task)}>
                            <Download className="w-3 h-3 mr-1" />
                            下载
                          </Button>
                        )}
                        {(task.status === "pending" || task.status === "queued") && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-error hover:text-error"
                            onClick={() => handleDelete(task.id)}
                          >
                            取消任务
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-error hover:text-error"
                          onClick={() => handleDelete(task.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                          删除
                        </Button>
                      </div>
                    </div>

                    {/* Cost */}
                    <div className="text-right">
                      <p className="text-sm text-foreground-muted">消耗积分</p>
                      <p className={`font-semibold ${task.cost > 0 ? "text-primary-400" : "text-foreground-muted"}`}>
                        {task.cost > 0 ? `-${task.cost}` : "0"}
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
