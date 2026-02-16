"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  User,
  CreditCard,
  Clock,
  ShoppingBag,
  ChevronRight,
  LogOut,
  Settings,
  Shield,
} from "lucide-react"
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui"
import { creditsApi, type CreditInfo, type CreditTransaction } from "@/lib/api"
import { useAuthStore } from "@/lib/store"

export default function ProfilePage() {
  const router = useRouter()
  const { user, logout, isAuthenticated } = useAuthStore()
  const [credits, setCredits] = useState<CreditInfo | null>(null)
  const [transactions, setTransactions] = useState<CreditTransaction[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadData = async () => {
      try {
        const [creditsData, transactionsData] = await Promise.all([
          creditsApi.getCredits(),
          creditsApi.getTransactions({ limit: 10 }),
        ])
        setCredits(creditsData)
        setTransactions(transactionsData.data)
      } catch (err) {
        console.error("Failed to load profile data:", err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const getTransactionTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      purchase: "充值",
      usage: "消费",
      bonus: "奖励",
      refund: "退款",
      expire: "过期",
      admin_adjust: "调整",
    }
    return labels[type] || type
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">请先登录</h1>
          <Button onClick={() => router.push("/login")}>
            立即登录
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold">个人中心</h1>
        <p className="text-foreground-secondary">管理您的账户和积分</p>
      </div>

      {/* User Info Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
              <User className="w-8 h-8 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-semibold">
                {user?.username || user?.phone || "用户"}
              </h2>
              <p className="text-sm text-foreground-muted">
                {user?.plan_type === "pro" ? "专业版" : user?.plan_type === "starter" ? "基础版" : "免费版"}
              </p>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              退出登录
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Credits Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-primary-400" />
              </div>
              <div>
                <p className="text-sm text-foreground-muted">可用积分</p>
                <p className="text-2xl font-bold">{credits?.balance || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-sm text-foreground-muted">累计获得</p>
                <p className="text-2xl font-bold text-success">{credits?.total_earned || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-error/10 flex items-center justify-center">
                <ShoppingBag className="w-5 h-5 text-error" />
              </div>
              <div>
                <p className="text-sm text-foreground-muted">已使用</p>
                <p className="text-2xl font-bold text-error">{credits?.total_used || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => router.push("/pricing")}>
          <CreditCard className="w-6 h-6" />
          <span>充值积分</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => router.push("/profile/credits")}>
          <Clock className="w-6 h-6" />
          <span>积分明细</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => router.push("/profile/orders")}>
          <ShoppingBag className="w-6 h-6" />
          <span>购买记录</span>
        </Button>
        <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => router.push("/profile/auth")}>
          <Shield className="w-6 h-6" />
          <span>授权管理</span>
        </Button>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>最近积分流水</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => router.push("/profile/credits")}>
            查看全部
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-foreground-secondary">加载中...</div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8 text-foreground-muted">暂无积分流水记录</div>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-surface hover:bg-surface-hover transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      tx.type === "purchase" || tx.type === "bonus" || tx.type === "refund"
                        ? "bg-success/10"
                        : "bg-error/10"
                    }`}>
                      {tx.type === "purchase" ? (
                        <CreditCard className="w-4 h-4 text-success" />
                      ) : tx.type === "usage" ? (
                        <ShoppingBag className="w-4 h-4 text-error" />
                      ) : tx.type === "bonus" ? (
                        <CreditCard className="w-4 h-4 text-success" />
                      ) : (
                        <Clock className="w-4 h-4 text-foreground-muted" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">
                        {tx.description || getTransactionTypeLabel(tx.type)}
                      </p>
                      <p className="text-xs text-foreground-muted">
                        {new Date(tx.created_at).toLocaleString("zh-CN")}
                      </p>
                    </div>
                  </div>
                  <div className={`text-sm font-semibold ${
                    tx.amount > 0 ? "text-success" : "text-error"
                  }`}>
                    {tx.amount > 0 ? "+" : ""}{tx.amount}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Account Settings */}
      <Card>
        <CardHeader>
          <CardTitle>账户设置</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Button variant="ghost" className="w-full justify-between" onClick={() => router.push("/profile/auth")}>
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5" />
                <span>账号与安全</span>
              </div>
              <ChevronRight className="w-5 h-5" />
            </Button>
            <Button variant="ghost" className="w-full justify-between" onClick={() => router.push("/profile/auth")}>
              <div className="flex items-center gap-3">
                <Settings className="w-5 h-5" />
                <span>隐私设置</span>
              </div>
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
