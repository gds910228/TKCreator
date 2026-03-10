const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8010'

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
    // Use fetch directly to avoid Content-Type override
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

    const response = await fetch(`${API_BASE_URL}/api/v1/assets/upload`, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        // Don't set Content-Type for FormData, let browser set it with boundary
      },
      body: formData
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Upload failed' }))
      throw new Error(error.detail || error.error?.message || 'Upload failed')
    }

    const result = await response.json()
    return result as Asset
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

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${API_BASE_URL}/api/v1/assets${query ? `?${query}` : ''}`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` })
      }
    })

    if (!response.ok) {
      throw new Error('Failed to fetch assets')
    }

    const result = await response.json()
    return result as { data: Asset[], total: number, page: number, limit: number }
  },

  // Get single asset
  async getAsset(assetId: string): Promise<Asset> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${API_BASE_URL}/api/v1/assets/${assetId}`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` })
      }
    })

    if (!response.ok) {
      throw new Error('Failed to fetch asset')
    }

    const result = await response.json()
    return result as Asset
  },

  // Delete asset
  async deleteAsset(assetId: string): Promise<{ success: boolean; message: string }> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const response = await fetch(`${API_BASE_URL}/api/v1/assets/${assetId}`, {
      method: 'DELETE',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` })
      }
    })

    if (!response.ok) {
      throw new Error('Failed to delete asset')
    }

    const result = await response.json()
    return result as { success: boolean; message: string }
  },
}
