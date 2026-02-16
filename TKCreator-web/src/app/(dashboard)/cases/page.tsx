"use client"

import { useState } from "react"
import {
  Film,
  Heart,
  Eye,
  Share2,
  Grid,
  List,
  Filter,
} from "lucide-react"
import {
  Button,
  Card,
  CardContent,
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui"

// Mock cases data
const mockCases = [
  {
    id: "case_001",
    title: "无线耳机产品展示",
    category: "3C 数码",
    thumbnail: "https://example.com/case1.jpg",
    videoUrl: "https://example.com/case1.mp4",
    views: 125000,
    likes: 8500,
    shares: 1200,
    createdAt: "2026-02-10",
  },
  {
    id: "case_002",
    title: "美妆产品开箱",
    category: "美妆个护",
    thumbnail: "https://example.com/case2.jpg",
    videoUrl: "https://example.com/case2.mp4",
    views: 89000,
    likes: 6200,
    shares: 890,
    createdAt: "2026-02-09",
  },
  {
    id: "case_003",
    title: "家居好物推荐",
    category: "家居生活",
    thumbnail: "https://example.com/case3.jpg",
    videoUrl: "https://example.com/case3.mp4",
    views: 156000,
    likes: 12000,
    shares: 2100,
    createdAt: "2026-02-08",
  },
  {
    id: "case_004",
    title: "服装穿搭展示",
    category: "服饰鞋包",
    thumbnail: "https://example.com/case4.jpg",
    videoUrl: "https://example.com/case4.mp4",
    views: 210000,
    likes: 18500,
    shares: 3200,
    createdAt: "2026-02-07",
  },
  {
    id: "case_005",
    title: "美食制作教程",
    category: "食品饮料",
    thumbnail: "https://example.com/case5.jpg",
    videoUrl: "https://example.com/case5.mp4",
    views: 178000,
    likes: 14200,
    shares: 2800,
    createdAt: "2026-02-06",
  },
  {
    id: "case_006",
    title: "运动装备测评",
    category: "运动户外",
    thumbnail: "https://example.com/case6.jpg",
    videoUrl: "https://example.com/case6.mp4",
    views: 95000,
    likes: 7100,
    shares: 1100,
    createdAt: "2026-02-05",
  },
]

const categories = [
  "全部",
  "3C 数码",
  "美妆个护",
  "家居生活",
  "服饰鞋包",
  "食品饮料",
  "运动户外",
]

export default function CasesPage() {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [selectedCategory, setSelectedCategory] = useState("全部")
  const [selectedCase, setSelectedCase] = useState<string | null>(null)

  const filteredCases =
    selectedCategory === "全部"
      ? mockCases
      : mockCases.filter((c) => c.category === selectedCategory)

  const formatNumber = (num: number) => {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + "w"
    }
    return num.toString()
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">优秀案例</h1>
          <p className="text-foreground-secondary">
            学习爆款视频，获取创作灵感
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select
            value={selectedCategory}
            onValueChange={setSelectedCategory}
          >
            <SelectTrigger className="w-40">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="分类" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1 border border-border rounded-lg p-1">
            <button
              className={`p-1.5 rounded ${
                viewMode === "grid" ? "bg-surface-hover" : ""
              }`}
              onClick={() => setViewMode("grid")}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              className={`p-1.5 rounded ${
                viewMode === "list" ? "bg-surface-hover" : ""
              }`}
              onClick={() => setViewMode("list")}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Cases Grid/List */}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCases.map((case_) => (
            <Card
              key={case_.id}
              className="group cursor-pointer overflow-hidden"
              onClick={() => setSelectedCase(case_.id)}
            >
              <CardContent className="p-0">
                <div className="aspect-video bg-surface relative overflow-hidden">
                  <div className="w-full h-full bg-gradient-to-br from-primary-500/20 to-primary-600/20 flex items-center justify-center">
                    <Film className="w-12 h-12 text-primary-400" />
                  </div>
                  {/* Play overlay */}
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center">
                      <Film className="w-6 h-6 text-primary-500 ml-1" />
                    </div>
                  </div>
                  {/* Category badge */}
                  <span className="absolute top-2 left-2 px-2 py-1 bg-black/60 text-white text-xs rounded">
                    {case_.category}
                  </span>
                </div>

                <div className="p-4">
                  <h3 className="font-semibold mb-2 truncate">{case_.title}</h3>
                  <div className="flex items-center gap-4 text-xs text-foreground-muted">
                    <div className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span>{formatNumber(case_.views)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Heart className="w-3 h-3" />
                      <span>{formatNumber(case_.likes)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Share2 className="w-3 h-3" />
                      <span>{formatNumber(case_.shares)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {filteredCases.map((case_) => (
                <div
                  key={case_.id}
                  className="flex items-center gap-4 p-4 hover:bg-surface-hover transition-colors cursor-pointer"
                  onClick={() => setSelectedCase(case_.id)}
                >
                  <div className="w-32 h-20 rounded-lg bg-surface flex-shrink-0 relative overflow-hidden">
                    <div className="w-full h-full bg-gradient-to-br from-primary-500/20 to-primary-600/20 flex items-center justify-center">
                      <Film className="w-8 h-8 text-primary-400" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 bg-primary-500/10 text-primary-400 rounded">
                        {case_.category}
                      </span>
                      <h3 className="font-semibold truncate">{case_.title}</h3>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-foreground-muted">
                      <div className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        <span>{formatNumber(case_.views)} 播放</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Heart className="w-3 h-3" />
                        <span>{formatNumber(case_.likes)} 点赞</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Share2 className="w-3 h-3" />
                        <span>{formatNumber(case_.shares)} 分享</span>
                      </div>
                    </div>
                  </div>
                  <Film className="w-8 h-8 text-foreground-muted" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Video Preview Modal */}
      {selectedCase && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedCase(null)}
        >
          <div
            className="max-w-4xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <Card>
              <CardContent className="p-0">
                <div className="aspect-video bg-surface flex items-center justify-center">
                  <Film className="w-16 h-16 text-foreground-muted" />
                </div>
                <div className="p-4 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">
                      {mockCases.find((c) => c.id === selectedCase)?.title}
                    </h3>
                    <p className="text-sm text-foreground-muted">
                      视频预览功能开发中...
                    </p>
                  </div>
                  <Button variant="outline" onClick={() => setSelectedCase(null)}>
                    关闭
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
