"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  Send,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  Clock,
  Film,
  User,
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

// Mock TikTok accounts
const mockAccounts = [
  {
    id: "tiktok_001",
    username: "@myshop",
    avatar: "https://example.com/avatar1.jpg",
    followers: 12500,
    connected: true,
  },
  {
    id: "tiktok_002",
    username: "@brand_official",
    avatar: "https://example.com/avatar2.jpg",
    followers: 58000,
    connected: true,
  },
]

// Mock videos to publish
const mockVideos = [
  {
    id: "video_001",
    title: "产品展示视频 #1",
    thumbnail: "https://example.com/thumb1.jpg",
    duration: 15,
    created_at: "2026-02-10T10:00:00Z",
  },
  {
    id: "video_002",
    title: "爆款复刻视频",
    thumbnail: "https://example.com/thumb2.jpg",
    duration: 30,
    created_at: "2026-02-09T15:30:00Z",
  },
]

export default function TikTokPublishPage() {
  const router = useRouter()
  const [accounts, setAccounts] = useState(mockAccounts)
  const [videos] = useState(mockVideos)
  const [selectedAccount, setSelectedAccount] = useState("")
  const [selectedVideo, setSelectedVideo] = useState("")
  const [publishForm, setPublishForm] = useState({
    description: "",
    hashtags: "",
    schedule: "",
    allowComments: true,
    allowDuet: true,
    allowStitch: true,
  })

  const handleConnectTikTok = () => {
    // In production, redirect to TikTok OAuth
    console.log("Connecting TikTok account...")
    // Mock: add new account
    const newAccount = {
      id: `tiktok_${Date.now()}`,
      username: "@new_account",
      avatar: "https://example.com/new_avatar.jpg",
      followers: 0,
      connected: true,
    }
    setAccounts([...accounts, newAccount])
  }

  const handleDisconnect = (id: string) => {
    setAccounts(accounts.filter((a) => a.id !== id))
  }

  const handlePublish = async () => {
    if (!selectedAccount || !selectedVideo) {
      alert("请选择账号和视频")
      return
    }
    // TODO: Call API to publish
    console.log("Publishing:", {
      accountId: selectedAccount,
      videoId: selectedVideo,
      ...publishForm,
    })
    alert("发布成功！")
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">TikTok 发布</h1>
        <p className="text-foreground-secondary">
          将生成的视频发布到 TikTok 平台
        </p>
      </div>

      {/* Connected Accounts */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>已连接的 TikTok 账号</CardTitle>
          <Button onClick={handleConnectTikTok}>
            <Plus className="w-4 h-4 mr-2" />
            连接新账号
          </Button>
        </CardHeader>
        <CardContent>
          {accounts.length === 0 ? (
            <div className="text-center py-8">
              <User className="w-12 h-12 text-foreground-muted mx-auto mb-4" />
              <p className="text-foreground-secondary">
                暂无连接的 TikTok 账号
              </p>
              <Button className="mt-4" onClick={handleConnectTikTok}>
                立即连接
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {accounts.map((account) => (
                <div
                  key={account.id}
                  className={`flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-colors ${
                    selectedAccount === account.id
                      ? "border-primary-500 bg-primary-500/10"
                      : "border-border hover:border-border-hover"
                  }`}
                  onClick={() => setSelectedAccount(account.id)}
                >
                  <img
                    src={account.avatar}
                    alt={account.username}
                    className="w-12 h-12 rounded-full"
                  />
                  <div className="flex-1">
                    <p className="font-medium">{account.username}</p>
                    <p className="text-sm text-foreground-muted">
                      {account.followers.toLocaleString()} 粉丝
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-success" />
                    <button
                      className="p-1 hover:bg-error/10 rounded"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDisconnect(account.id)
                      }}
                    >
                      <Trash2 className="w-4 h-4 text-error" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Video Selection */}
        <Card>
          <CardHeader>
            <CardTitle>选择视频</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {videos.map((video) => (
                <div
                  key={video.id}
                  className={`flex items-center gap-4 p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedVideo === video.id
                      ? "border-primary-500 bg-primary-500/10"
                      : "border-border hover:border-border-hover"
                  }`}
                  onClick={() => setSelectedVideo(video.id)}
                >
                  <div className="w-20 h-20 rounded-lg bg-surface flex items-center justify-center flex-shrink-0">
                    <Film className="w-8 h-8 text-foreground-muted" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{video.title}</p>
                    <p className="text-sm text-foreground-muted">
                      {video.duration}秒 ·{" "}
                      {new Date(video.created_at).toLocaleDateString("zh-CN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Publish Settings */}
        <Card>
          <CardHeader>
            <CardTitle>发布设置</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                视频描述
              </label>
              <Textarea
                placeholder="添加吸引人的描述..."
                value={publishForm.description}
                onChange={(e) =>
                  setPublishForm({ ...publishForm, description: e.target.value })
                }
                rows={4}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                话题标签
              </label>
              <Input
                placeholder="#热门 #产品 #推荐"
                value={publishForm.hashtags}
                onChange={(e) =>
                  setPublishForm({ ...publishForm, hashtags: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                定时发布（可选）
              </label>
              <Input
                type="datetime-local"
                value={publishForm.schedule}
                onChange={(e) =>
                  setPublishForm({ ...publishForm, schedule: e.target.value })
                }
              />
            </div>

            <div className="space-y-3 pt-4 border-t border-border">
              <label className="flex items-center justify-between">
                <span className="text-sm">允许评论</span>
                <input
                  type="checkbox"
                  checked={publishForm.allowComments}
                  onChange={(e) =>
                    setPublishForm({
                      ...publishForm,
                      allowComments: e.target.checked,
                    })
                  }
                  className="toggle"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm">允许合拍 (Duet)</span>
                <input
                  type="checkbox"
                  checked={publishForm.allowDuet}
                  onChange={(e) =>
                    setPublishForm({
                      ...publishForm,
                      allowDuet: e.target.checked,
                    })
                  }
                  className="toggle"
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm">允许拼接 (Stitch)</span>
                <input
                  type="checkbox"
                  checked={publishForm.allowStitch}
                  onChange={(e) =>
                    setPublishForm({
                      ...publishForm,
                      allowStitch: e.target.checked,
                    })
                  }
                  className="toggle"
                />
              </label>
            </div>

            <Button className="w-full mt-6" onClick={handlePublish}>
              <Send className="w-4 h-4 mr-2" />
              立即发布
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Posts */}
      <Card>
        <CardHeader>
          <CardTitle>最近发布</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-foreground-muted">
            <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>暂无发布记录</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
