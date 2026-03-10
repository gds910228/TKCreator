import { apiClient } from './client'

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

export const assetsApi = {
  // Upload asset
  async uploadAsset(formData: FormData): Promise<Asset> {
    const response = await apiClient.request<{ data: Asset }>('/api/v1/assets/upload', {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header, let browser set it with boundary
      headers: {} as any
    })

    return response.data
  },

  // Get all assets
  async getAssets(params?: {
    page?: number
    limit?: number
    asset_type?: string
  }): Promise<{ data: Asset[], total: number, page: number, limit: number }> {
    const searchParams = new URLSearchParams()
    if (params?.page) searchParams.append('page', params.page.toString())
    if (params?.limit) searchParams.append('limit', params.limit.toString())
    if (params?.asset_type) searchParams.append('asset_type', params.asset_type)

    const query = searchParams.toString()
    return apiClient.get(`/api/v1/assets${query ? `?${query}` : ''}`)
  },

  // Get single asset
  async getAsset(assetId: string): Promise<Asset> {
    const response = await apiClient.request<{ data: Asset }>(`/api/v1/assets/${assetId}`, {
      method: 'GET'
    })
    return response.data
  },

  // Delete asset
  async deleteAsset(assetId: string): Promise<{ success: boolean; message: string }> {
    return apiClient.request(`/api/v1/assets/${assetId}`, {
      method: 'DELETE'
    })
  },
}
