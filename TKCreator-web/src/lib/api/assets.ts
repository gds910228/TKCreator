import { ApiError } from './client'

// Empty means same-origin: the Next.js dev server proxies /api/v1 to the
// backend (see next.config.js rewrites). A hard-coded localhost fallback would
// break every request whenever the app is opened from the platform preview.
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '').replace(/\/api\/v1$/, '')

export interface Asset {
  id: string
  user_id: string
  type: string
  name: string | null
  file_url: string
  thumbnail_url: string | null
  file_size: number | null
  width: number | null
  height: number | null
  duration: number | null
  is_public: boolean
  created_at: string
}

export interface AssetListResponse {
  data: Asset[]
  total: number
  page: number
  limit: number
}

/**
 * 后端可能返回相对路径（如 `/uploads/xxx.png`）或 `http://0.0.0.0:port` 形式，
 * 统一解析为可访问的绝对地址（沿用 NEXT_PUBLIC_API_URL base）。
 */
export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) return ''
  if (/^(https?:|data:|blob:)/i.test(url)) return url
  const base = API_BASE_URL.replace(/\/$/, '')
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`
}

function authToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('token')
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json()
    return data?.error?.message || data?.detail || data?.message || fallback
  } catch {
    return fallback
  }
}

/**
 * 将请求异常归类为可读提示，区分未登录 / 权限 / 网络 / 服务端错误。
 */
export function describeApiError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return '未登录或登录已过期，请重新登录'
    if (err.status === 403) return '没有权限执行该操作'
    if (err.status === 404) return '资源不存在或已被删除'
    if (err.status >= 500) return `服务端错误（${err.status}），请稍后重试`
    return err.message || `请求失败（${err.status}）`
  }
  if (err instanceof Error) {
    return `网络错误：${err.message || '无法连接服务器，请检查网络'}`
  }
  return '网络错误：无法连接服务器，请检查网络'
}

// Get all assets
export async function getAssets(params?: {
  page?: number
  limit?: number
  asset_type?: string
}): Promise<AssetListResponse> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.append('page', params.page.toString())
  if (params?.limit) searchParams.append('limit', params.limit.toString())
  if (params?.asset_type) searchParams.append('asset_type', params.asset_type)
  const query = searchParams.toString()

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/assets${query ? `?${query}` : ''}`, {
      headers: {
        ...(authToken() && { Authorization: `Bearer ${authToken()}` }),
      },
    })
  } catch (err) {
    throw new Error(`无法连接服务器：${err instanceof Error ? err.message : 'network error'}`)
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response, '获取素材列表失败'))
  }

  const result = await response.json()
  return {
    data: Array.isArray(result?.data) ? result.data : [],
    total: result?.total ?? 0,
    page: result?.page ?? 1,
    limit: result?.limit ?? 20,
  }
}

// Upload asset (multipart/form-data). onProgress 用于展示上传进度（0-100）。
export async function uploadAsset(
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<Asset> {
  if (typeof window === 'undefined' || typeof XMLHttpRequest === 'undefined') {
    throw new Error('当前环境不支持文件上传')
  }

  return new Promise<Asset>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE_URL}/api/v1/assets/upload`)

    const token = authToken()
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100))
        }
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as Asset)
        } catch {
          reject(new ApiError(xhr.status, '上传响应解析失败'))
        }
        return
      }
      let message = '上传失败'
      try {
        const data = JSON.parse(xhr.responseText)
        message = data?.error?.message || data?.detail || data?.message || message
      } catch {
        /* ignore parse error */
      }
      reject(new ApiError(xhr.status, message))
    }

    xhr.onerror = () => reject(new Error('网络错误：上传请求失败'))
    xhr.ontimeout = () => reject(new Error('上传超时，请重试'))
    xhr.send(formData)
  })
}

// Get single asset
export async function getAsset(assetId: string): Promise<Asset> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/assets/${assetId}`, {
      headers: {
        ...(authToken() && { Authorization: `Bearer ${authToken()}` }),
      },
    })
  } catch (err) {
    throw new Error(`无法连接服务器：${err instanceof Error ? err.message : 'network error'}`)
  }
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response, '获取素材详情失败'))
  }
  return (await response.json()) as Asset
}

// Delete asset
export async function deleteAsset(assetId: string): Promise<{ success: boolean; message: string }> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api/v1/assets/${assetId}`, {
      method: 'DELETE',
      headers: {
        ...(authToken() && { Authorization: `Bearer ${authToken()}` }),
      },
    })
  } catch (err) {
    throw new Error(`无法连接服务器：${err instanceof Error ? err.message : 'network error'}`)
  }
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorMessage(response, '删除素材失败'))
  }
  const result = await response.json().catch(() => ({ success: true, message: 'Asset deleted' }))
  return result as { success: boolean; message: string }
}

export const assetsApi = {
  uploadAsset,
  getAssets,
  getAsset,
  deleteAsset,
  resolveAssetUrl,
  describeApiError,
}
