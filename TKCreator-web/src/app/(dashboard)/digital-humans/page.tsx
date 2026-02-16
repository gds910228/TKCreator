"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  User,
  Plus,
  MoreVertical,
  Trash2,
  Edit,
  Camera,
  Sparkles,
} from "lucide-react"
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui"

// Mock digital humans data - in production, fetch from API
const mockDigitalHumans = [
  {
    id: "dh_001",
    name: "小美",
    gender: "女",
    style: "清新",
    avatar_url: "https://example.com/avatar1.jpg",
    created_at: "2026-02-10T10:00:00Z",
    status: "active",
  },
  {
    id: "dh_002",
    name: "阿强",
    gender: "男",
    style: "专业",
    avatar_url: "https://example.com/avatar2.jpg",
    created_at: "2026-02-08T15:30:00Z",
    status: "active",
  },
  {
    id: "dh_003",
    name: "丽丽",
    gender: "女",
    style: "活泼",
    avatar_url: "https://example.com/avatar3.jpg",
    created_at: "2026-02-05T09:00:00Z",
    status: "processing",
  },
]

export default function DigitalHumansPage() {
  const router = useRouter()
  const [digitalHumans, setDigitalHumans] = useState(mockDigitalHumans)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState({
    name: "",
    gender: "女",
    style: "清新",
    description: "",
  })

  const handleCreate = async () => {
    // TODO: Call API to create digital human
    console.log("Creating digital human:", createForm)
    setShowCreateModal(false)
    setCreateForm({ name: "", gender: "女", style: "清新", description: "" })
  }

  const handleDelete = async (id: string) => {
    if (!confirm("确定要删除这个数字人吗？")) return
    // TODO: Call API to delete digital human
    setDigitalHumans(prev => prev.filter(dh => dh.id !== id))
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">数字人管理</h1>
          <p className="text-foreground-secondary">创建和管理您的 AI 数字人主播</p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="w-4 h-4 mr-2" />
          创建数字人
        </Button>
      </div>

      {/* Digital Humans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {digitalHumans.map((dh) => (
          <Card key={dh.id} className="group">
            <CardContent className="pt-6">
              <div className="aspect-square rounded-lg bg-gradient-to-br from-primary-500/20 to-primary-600/20 flex items-center justify-center mb-4">
                {dh.avatar_url ? (
                  <img
                    src={dh.avatar_url}
                    alt={dh.name}
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  <User className="w-16 h-16 text-primary-400" />
                )}
              </div>

              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-semibold">{dh.name}</h3>
                  <p className="text-sm text-foreground-muted">
                    {dh.gender} · {dh.style}
                  </p>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded ${
                    dh.status === "active"
                      ? "bg-success/20 text-success"
                      : "bg-warning/20 text-warning"
                  }`}
                >
                  {dh.status === "active" ? "可用" : "训练中"}
                </span>
              </div>

              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="outline" size="sm" className="flex-1">
                  <Edit className="w-3 h-3 mr-1" />
                  编辑
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-error hover:text-error"
                  onClick={() => handleDelete(dh.id)}
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Add New Card */}
        <Card
          className="border-dashed hover:border-primary-500 cursor-pointer transition-colors"
          onClick={() => setShowCreateModal(true)}
        >
          <CardContent className="pt-6">
            <div className="aspect-square rounded-lg bg-surface flex items-center justify-center mb-4">
              <Plus className="w-16 h-16 text-foreground-muted" />
            </div>
            <div className="text-center">
              <h3 className="font-semibold text-foreground-muted">创建新数字人</h3>
              <p className="text-sm text-foreground-muted">自定义您的 AI 主播</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>创建数字人</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">名称</label>
                <Input
                  placeholder="输入数字人名称"
                  value={createForm.name}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, name: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">性别</label>
                  <Select
                    value={createForm.gender}
                    onValueChange={(value) =>
                      setCreateForm({ ...createForm, gender: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择性别" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="女">女</SelectItem>
                      <SelectItem value="男">男</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">风格</label>
                  <Select
                    value={createForm.style}
                    onValueChange={(value) =>
                      setCreateForm({ ...createForm, style: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="选择风格" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="清新">清新</SelectItem>
                      <SelectItem value="专业">专业</SelectItem>
                      <SelectItem value="活泼">活泼</SelectItem>
                      <SelectItem value="可爱">可爱</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">描述</label>
                <Input
                  placeholder="简短描述数字人特点"
                  value={createForm.description}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, description: e.target.value })
                  }
                />
              </div>

              <div className="pt-4 flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowCreateModal(false)}
                >
                  取消
                </Button>
                <Button className="flex-1" onClick={handleCreate}>
                  <Sparkles className="w-4 h-4 mr-2" />
                  创建
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
