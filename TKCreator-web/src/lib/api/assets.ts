import { ApiClient } from './client'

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

export interface UploadAssetResponse {
  success: boolean
  data: Asset
}

class AssetsApi {
  private client: ApiClient

  constructor() {
    this.client = new ApiClient()
  }

  async uploadAsset(formData: FormData): Promise<Asset> {
    const response = await this.client.request<UploadAssetResponse>('/assets/upload', {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header, let browser set it with boundary
      headers: {} as any
    })

    return response.data
  }

  async getAssets(params?: {
    page?: number
    limit?: number
    asset_type?: string
  }): Promise<{ data: Asset[], total: number, page: number, limit: number }> {
    return this.client.request('/assets', {
      method: 'GET',
      params
    })
  }

  async getAsset(assetId: string): Promise<Asset> {
    const response = await this.client.request<{ data: Asset }>(`/assets/${assetId}`, {
      method: 'GET'
    })
    return response.data
  }

  async deleteAsset(assetId: string): Promise<{ success: boolean; message: string }> {
    return this.client.request(`/assets/${assetId}`, {
      method: 'DELETE'
    })
  }
}

export const assetsApi = new AssetsApi()
