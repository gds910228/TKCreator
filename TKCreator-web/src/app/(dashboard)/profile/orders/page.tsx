"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, ShoppingBag, CreditCard } from "lucide-react"
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui"

// Mock orders data - in production, fetch from API
const mockOrders = [
  {
    id: "ORD-001",
    amount: 99,
    credits: 1000,
    status: "completed",
    created_at: "2026-02-10T10:00:00Z",
  },
  {
    id: "ORD-002",
    amount: 199,
    credits: 2500,
    status: "completed",
    created_at: "2026-02-05T15:30:00Z",
  },
]

export default function OrdersPage() {
  const router = useRouter()

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: "待支付",
      completed: "已完成",
      cancelled: "已取消",
      refunded: "已退款",
    }
    return labels[status] || status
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
          <h1 className="text-2xl font-bold">购买记录</h1>
          <p className="text-foreground-secondary">查看您的积分购买订单</p>
        </div>
      </div>

      {/* Orders List */}
      <Card>
        <CardHeader>
          <CardTitle>订单列表</CardTitle>
        </CardHeader>
        <CardContent>
          {mockOrders.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingBag className="w-12 h-12 text-foreground-muted mx-auto mb-4" />
              <p className="text-foreground-secondary mb-4">暂无购买记录</p>
              <Button onClick={() => router.push("/pricing")}>
                立即充值
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {mockOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 rounded-lg border border-border bg-surface hover:bg-surface-hover transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary-500/10 flex items-center justify-center">
                        <ShoppingBag className="w-5 h-5 text-primary-400" />
                      </div>
                      <div>
                        <p className="font-medium">订单 {order.id}</p>
                        <p className="text-sm text-foreground-muted">
                          {new Date(order.created_at).toLocaleString("zh-CN")}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs px-2 py-1 rounded bg-success/20 text-success">
                      {getStatusLabel(order.status)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-border">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-foreground-muted" />
                      <span className="text-sm text-foreground-muted">支付金额</span>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">¥{order.amount}</p>
                      <p className="text-sm text-success">+{order.credits} 积分</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
