"use client"

import { useState, useEffect } from "react"
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  Download,
  Grid,
  List,
  Upload,
  AlertCircle,
} from "lucide-react"
import { Button, Card, CardContent, Input } from "@/components/ui"

// Mock assets data
const mockAssets = [
  {
    id: "asset_001",
    type: "image",
    url: "https://example.com/image1.jpg",
    name: "product_shot_1.jpg",
    size: 2048576,
    created_at: "2026-02-10T10:00:00Z",
  },
  {
    id: "asset_002",
    type: "image",
    url: "https://example.com/image2.jpg",
    name: "product_shot_2.jpg",
    size: 1536789,
    created_at: "2026-02-09T15:30:00Z",
  },
  {
    id: "asset_003",
    type: "video",
    url: "https://example.com/video1.mp4",
    name: "reference_video.mp4",
    size: 15728640,
    created_at: "2026-02-08T09:00:00Z",
  },
]

export default function AssetsPage() {
  const [assets, setAssets] = useState(mockAssets)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return

    setUploading(true)
    // In production, upload to storage
    setTimeout(() => {
      const newAssets = Array.from(files).map((file, i) => ({
        id: `asset_${Date.now()}_${i}`,
        type: file.type.startsWith("video") ? "video" : "image",
        url: `https://example.com/${file.name}`,
        name: file.name,
        size: file.size,
        created_at: new Date().toISOString(),
      }))
      setAssets((prev) => [...newAssets, ...prev])
      setUploading(false)
    }, 1000)
  }

  const handleDelete = (id: string) => {
    if (!confirm("确定要删除这个素材吗？")) return
    setAssets((prev) => prev.filter((a) => a.id !== id))
  }

  const handleDownload = (url: string, name: string) => {
    const a = document.createElement("a")
    a.href = url
    a.download = name
    a.click()
  }

  const toggleSelect = (id: string) => {
    setSelectedFiles((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B"
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB"
    return (bytes / (1024 * 1024)).toFixed(1) + " MB"
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">素材库</h1>
          <p className="text-foreground-secondary">管理您的图片和视频素材</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => document.getElementById('file-upload-main')?.click()}
          >
            <Upload className="w-4 h-4 mr-2" />
            上传素材
          </Button>
          <input
            id="file-upload-main"
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={handleFileUpload}
            className="hidden"
          />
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

      {/* Upload Progress */}
      {uploading && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              <span>上传中...</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assets Grid/List */}
      {assets.length === 0 ? (
        <Card>
          <CardContent className="pt-12">
            <div className="text-center">
              <ImageIcon className="w-16 h-16 text-foreground-muted mx-auto mb-4" />
              <h3 className="font-semibold mb-2">暂无素材</h3>
              <p className="text-sm text-foreground-muted mb-4">
                上传您的第一张图片或视频
              </p>
              <Button
                onClick={() => document.getElementById('file-upload')?.click()}
              >
                <Plus className="w-4 h-4 mr-2" />
                上传素材
              </Button>
              <input
                id="file-upload"
                type="file"
                accept="image/*,video/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {assets.map((asset) => (
            <Card
              key={asset.id}
              className={`group relative overflow-hidden ${
                selectedFiles.includes(asset.id)
                  ? "ring-2 ring-primary-500"
                  : ""
              }`}
            >
              <CardContent className="p-0">
                <div className="aspect-square bg-surface relative">
                  {asset.type === "image" ? (
                    <img
                      src={asset.url}
                      alt={asset.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-12 h-12 text-foreground-muted" />
                    </div>
                  )}

                  {/* Overlay */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                      onClick={() =>
                        handleDownload(asset.url, asset.name)
                      }
                    >
                      <Download className="w-4 h-4 text-white" />
                    </button>
                    <button
                      className="p-2 rounded-full bg-error/50 hover:bg-error/70 transition-colors"
                      onClick={() => handleDelete(asset.id)}
                    >
                      <Trash2 className="w-4 h-4 text-white" />
                    </button>
                  </div>

                  {/* Checkbox */}
                  <button
                    className={`absolute top-2 left-2 w-5 h-5 rounded border ${
                      selectedFiles.includes(asset.id)
                        ? "bg-primary-500 border-primary-500"
                        : "bg-white/50 border-white"
                    }`}
                    onClick={() => toggleSelect(asset.id)}
                  />
                </div>

                {/* Info */}
                <div className="p-2">
                  <p className="text-xs truncate">{asset.name}</p>
                  <p className="text-xs text-foreground-muted">
                    {formatSize(asset.size)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex items-center gap-4 p-4 hover:bg-surface-hover transition-colors"
                >
                  <div className="w-12 h-12 rounded bg-surface flex items-center justify-center flex-shrink-0">
                    {asset.type === "image" ? (
                      <img
                        src={asset.url}
                        alt={asset.name}
                        className="w-full h-full object-cover rounded"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-foreground-muted" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{asset.name}</p>
                    <p className="text-sm text-foreground-muted">
                      {formatSize(asset.size)} ·{" "}
                      {new Date(asset.created_at).toLocaleDateString("zh-CN")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleDownload(asset.url, asset.name)
                      }
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-error hover:text-error"
                      onClick={() => handleDelete(asset.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Selected Actions */}
      {selectedFiles.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-surface border border-border rounded-lg shadow-lg p-3 flex items-center gap-3">
          <span className="text-sm">
            已选择 {selectedFiles.length} 个文件
          </span>
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            批量下载
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-error hover:text-error"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            批量删除
          </Button>
          <button
            className="p-1 hover:bg-surface-hover rounded"
            onClick={() => setSelectedFiles([])}
          >
            <AlertCircle className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  )
}
