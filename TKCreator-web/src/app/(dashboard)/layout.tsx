"use client"

import { ReactNode } from "react"
import { Sidebar, Header } from "@/components/layout"

// Mock user data - will be replaced with actual auth
const mockUser = {
  phone: "18476335344",
  planType: "free",
  credits: 20,
}

export default function DashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <Sidebar className="fixed left-0 top-0 bottom-0 z-30" />

      {/* Main Content */}
      <div className="flex-1 ml-64">
        {/* Header */}
        <Header user={mockUser} />

        {/* Page Content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
