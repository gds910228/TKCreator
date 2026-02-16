import { apiClient } from './client'

export interface CreditInfo {
  balance: number
  total_earned: number
  total_used: number
  expires_at?: string
}

export interface CreditTransaction {
  id: string
  amount: number
  balance_after: number
  type: 'purchase' | 'usage' | 'bonus' | 'refund' | 'expire' | 'admin_adjust'
  description?: string
  created_at: string
}

export interface CreditTransactionListResponse {
  data: CreditTransaction[]
  total: number
  page: number
  limit: number
}

export const creditsApi = {
  // Get user credits info
  async getCredits(): Promise<CreditInfo> {
    return apiClient.get('/api/v1/users/me/credits')
  },

  // Get credit transactions
  async getTransactions(params?: {
    page?: number
    limit?: number
    type?: string
  }): Promise<CreditTransactionListResponse> {
    const searchParams = new URLSearchParams()
    if (params?.page) searchParams.append('page', params.page.toString())
    if (params?.limit) searchParams.append('limit', params.limit.toString())
    if (params?.type) searchParams.append('type', params.type)

    const query = searchParams.toString()
    return apiClient.get(`/api/v1/users/me/credits/transactions${query ? `?${query}` : ''}`)
  },
}
