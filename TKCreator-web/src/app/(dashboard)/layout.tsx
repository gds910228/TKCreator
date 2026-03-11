"use client"

import { ReactNode, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Sidebar, Header } from "@/components/layout"
import { useAuthStore } from "@/lib/store"

export default function DashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  const { user, isAuthenticated } = useAuthStore()
  const router = useRouter()
  const redirectTimerRef = useRef<NodeJS.Timeout | null>(null)

  // 如果未登录，延迟跳转到登录页（避免因临时状态变化而误判）
  useEffect(() => {
    // 清除之前的定时器
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current)
    }

    // 如果已认证且有用户信息，不需要跳转
    if (isAuthenticated && user) {
      console.log('[Dashboard Layout] User authenticated:', user.phone)
      return
    }

    // 如果未认证，等待2秒再检查（给token刷新和初始化留时间）
    console.warn('[Dashboard Layout] Auth check failed', { isAuthenticated, user: !!user })

    redirectTimerRef.current = setTimeout(() => {
      // 二次确认，如果仍未认证才跳转
      const { isAuthenticated: currentAuth, user: currentUser } = useAuthStore.getState()
      if (!currentAuth || !currentUser) {
        console.error('[Dashboard Layout] Redirecting to login - auth state lost')
        router.push("/login")
      } else {
        console.log('[Dashboard Layout] Auth state recovered, no redirect needed')
      }
    }, 2000)

    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current)
      }
    }
  }, [isAuthenticated, user, router])

  // 如果未登录，不显示 Dashboard
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-foreground-muted mb-2">验证登录状态中...</p>
          <p className="text-sm text-foreground-muted">请稍候</p>
        </div>
      </div>
    )
  }

  // 转换用户数据格式
  const userData = {
    phone: user.phone || "",
    planType: user.plan_type || "free",
    credits: user.credits || 0,
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <Sidebar className="fixed left-0 top-0 bottom-0 z-30" />

      {/* Main Content */}
      <div className="flex-1 ml-64">
        {/* Header */}
        <Header user={userData} />

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
