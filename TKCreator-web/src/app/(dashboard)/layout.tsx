"use client"

import { ReactNode, useEffect } from "react"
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

  // 如果未登录，跳转到登录页
  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.push("/login")
    }
  }, [isAuthenticated, user, router])

  // 如果未登录，不显示 Dashboard
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-foreground-muted">请先登录</p>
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
