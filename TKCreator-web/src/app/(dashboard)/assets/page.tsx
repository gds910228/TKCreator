"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  Download,
  Grid,
  List,
  Upload,
  AlertCircle,
  RefreshCw,
  ExternalLink,
} from "lucide-react"
import { Button, Card, CardContent } from "@/components/ui"
import {
  assetsApi,
  resolveAssetUrl,
  describeApiError,
  type Asset,
} from "@/lib/api"

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [selectedFiles, setSelectedFiles] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadAssets = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const response = await assetsApi.getAssets({ page: 1, limit: 50 })
      setAssets(response.data)
    } catch (err) {
      setError(describeApiError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAssets()
  }, [loadAssets])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setError("")
    setNotice("")
    setFallbackUrl(null)
    setUploading(true)
    setUploadProgress(0)

    const uploaded: Asset[] = []
    const failures: string[] = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      try {
        const formData = new FormData()
        formData.append("file", file)
        formData.append("is_public", "false")
        const asset = await assetsApi.uploadAsset(formData, (percent) => {
          // 单文件进度映射到整体进度
          const overall = Math.round(((i + percent / 100) / files.length) * 100)
          setUploadProgress(overall)
        })
        uploaded.push(asset)
      } catch (err) {
        failures.push(`${file.name}: ${describeApiError(err)}`)
      }
    }

    if (uploaded.length > 0) {
      setAssets((prev) => [...uploaded, ...prev])
      setNotice(`已上传 ${uploaded.length} 个素材`)
    }
    if (failures.length > 0) {
      setError(failures.join("；"))
    }

    setUploading(false)
    setUploadProgress(0)
    if (e.target) e.target.value = ""
  }

  const handleDelete = async (id: string) => {
    if (!confirm("确定要删除这个素材吗？")) return
    setError("")
    setNotice("")
    setDeletingId(id)
    try {
      await assetsApi.deleteAsset(id)
      setAssets((prev) => prev.filter((a) => a.id !== id))
      setSelectedFiles((prev) => prev.filter((i) => i !== id))
      setNotice("素材已删除")
    } catch (err) {
      setError(describeApiError(err))
    } finally {
      setDeletingId(null)
    }
  }

  const handleBatchDelete = async () => {
    if (selectedFiles.length === 0) return
    if (!confirm(`确定要删除选中的 ${selectedFiles.length} 个素材吗？`)) return
    setError("")
    setNotice("")
    const failures: string[] = []
    for (const id of selectedFiles) {
      try {
        await assetsApi.deleteAsset(id)
        setAssets((prev) => prev.filter((a) => a.id !== id))
      } catch (err) {
        failures.push(describeApiError(err))
      }
    }
    setSelectedFiles([])
    if (failures.length > 0) setError(failures.join("；"))
    else setNotice("已删除选中的素材")
  }

  const handleDownload = async (asset: Asset) => {
    setError("")
    setNotice("")
    setFallbackUrl(null)
    const url = resolveAssetUrl(asset.file_url)
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const blob = await response.blob()
      const blobUrl = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = blobUrl
      link.download = asset.name || `asset_${asset.id}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(blobUrl)
    } catch {
      // 不自动跳转；给用户一个显式的「在新标签页打开」入口
      setFallbackUrl(url)
      setError("直接下载被浏览器拦截，请点击“在新标签页打开”查看/保存该素材")
    }
  }

  const handleBatchDownload = () => {
    const selected = assets.filter((a) => selectedFiles.includes(a.id))
    setNotice(`将依次下载 ${selected.length} 个素材`)
    selected.forEach((asset, i) => {
      // 依次触发，避免并发拦截
      setTimeout(() => handleDownload(asset), i * 300)
    })
  }

  const toggleSelect = (id: string) => {
    setSelectedFiles((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const formatSize = (bytes: number | null) => {
    if (!bytes) return "-"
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
          <Button variant="outline" onClick={loadAssets} disabled={loading || uploading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            刷新
          </Button>
          <Button
            onClick={() => document.getElementById('file-upload-main')?.click()}
            disabled={uploading}
            loading={uploading}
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
            disabled={uploading}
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
              <span>上传中... {uploadProgress}%</span>
            </div>
            <div className="mt-3 h-2 bg-surface rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-500 transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-3 bg-error/10 border border-error/20 rounded-lg flex items-start gap-2 text-error text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          {fallbackUrl && (
            <a
              href={fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary-400 underline"
            >
              <ExternalLink className="w-3 h-3" />
              在新标签页打开
            </a>
          )}
        </div>
      )}

      {/* Success Notice */}
      {notice && !error && (
        <div className="p-3 bg-success/10 border border-success/20 rounded-lg text-success text-sm">
          {notice}
        </div>
      )}

      {/* Assets Grid/List */}
      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-foreground-muted">
            <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin" />
            <p>加载素材中...</p>
          </CardContent>
        </Card>
      ) : assets.length === 0 ? (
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
                disabled={uploading}
              >
                <Plus className="w-4 h-4 mr-2" />
                上传素材
              </Button>
              <input
                id="file-upload"
                type="file"
                accept="image/*,video/*"
                onChange={handleFileUpload}
                disabled={uploading}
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
                      src={resolveAssetUrl(asset.thumbnail_url || asset.file_url)}
                      alt={asset.name || asset.id}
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
                      onClick={() => handleDownload(asset)}
                    >
                      <Download className="w-4 h-4 text-white" />
                    </button>
                    <button
                      className="p-2 rounded-full bg-error/50 hover:bg-error/70 transition-colors disabled:opacity-50"
                      disabled={deletingId === asset.id}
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
                  <p className="text-xs truncate">{asset.name || asset.id.slice(-6)}</p>
                  <p className="text-xs text-foreground-muted">
                    {formatSize(asset.file_size)}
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
                        src={resolveAssetUrl(asset.thumbnail_url || asset.file_url)}
                        alt={asset.name || asset.id}
                        className="w-full h-full object-cover rounded"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-foreground-muted" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{asset.name || asset.id.slice(-6)}</p>
                    <p className="text-sm text-foreground-muted">
                      {formatSize(asset.file_size)} ·{" "}
                      {asset.created_at ? new Date(asset.created_at).toLocaleDateString("zh-CN") : "-"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDownload(asset)}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-error hover:text-error"
                      disabled={deletingId === asset.id}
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
          <Button variant="outline" size="sm" onClick={handleBatchDownload}>
            <Download className="w-4 h-4 mr-2" />
            批量下载
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-error hover:text-error"
            onClick={handleBatchDelete}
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
