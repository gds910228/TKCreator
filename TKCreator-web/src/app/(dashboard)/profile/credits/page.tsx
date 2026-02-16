"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, CreditCard, Clock } from "lucide-react"
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui"
import { creditsApi, type CreditTransaction } from "@/lib/api"

export default function CreditsHistoryPage() {
  const router = useRouter()
  const [transactions, setTransactions] = useState<CreditTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const response = await creditsApi.getTransactions({ page, limit: 20 })
        setTransactions(prev => page === 1 ? response.data : [...prev, ...response.data])
        setTotal(response.total)
      } catch (err) {
        console.error("Failed to load transactions:", err)
      } finally {
        setLoading(false)
      }
    }
    loadTransactions()
  }, [page])

  const getTransactionTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      purchase: "充值",
      usage: "消费",
      bonus: "奖励",
      refund: "退款",
      expire: "过期",
      admin_adjust: "管理员调整",
    }
    return labels[type] || type
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ChevronLeft className="w-4 h-4 mr-2" />
          返回
        </Button>
        <div>
          <h1 className="text-2xl font-bold">积分流水</h1>
          <p className="text-foreground-secondary">查看您的积分收支记录</p>
        </div>
      </div>

      {/* Summary */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-sm text-foreground-muted mb-1">总获得</p>
              <p className="text-xl font-bold text-success">0</p>
            </div>
            <div>
              <p className="text-sm text-foreground-muted mb-1">总使用</p>
              <p className="text-xl font-bold text-error">0</p>
            </div>
            <div>
              <p className="text-sm text-foreground-muted mb-1">当前余额</p>
              <p className="text-xl font-bold">0</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transactions List */}
      <Card>
        <CardHeader>
          <CardTitle>交易记录</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && transactions.length === 0 ? (
            <div className="text-center py-8 text-foreground-secondary">加载中...</div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8 text-foreground-muted">暂无交易记录</div>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-surface hover:bg-surface-hover transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      tx.type === "purchase" || tx.type === "bonus" || tx.type === "refund"
                        ? "bg-success/10"
                        : tx.type === "expire"
                        ? "bg-warning/10"
                        : "bg-error/10"
                    }`}>
                      {tx.type === "purchase" ? (
                        <CreditCard className="w-5 h-5 text-success" />
                      ) : tx.type === "usage" ? (
                        <Clock className="w-5 h-5 text-error" />
                      ) : (
                        <CreditCard className="w-5 h-5 text-foreground-muted" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium">
                        {tx.description || getTransactionTypeLabel(tx.type)}
                      </p>
                      <p className="text-sm text-foreground-muted">
                        {new Date(tx.created_at).toLocaleString("zh-CN")}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-semibold ${
                      tx.amount > 0 ? "text-success" : "text-error"
                    }`}>
                      {tx.amount > 0 ? "+" : ""}{tx.amount}
                    </p>
                    <p className="text-sm text-foreground-muted">
                      余额：{tx.balance_after}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {transactions.length > 0 && transactions.length < total && (
            <div className="mt-6 flex justify-center">
              <Button onClick={() => setPage(p => p + 1)} disabled={loading}>
                加载更多
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
