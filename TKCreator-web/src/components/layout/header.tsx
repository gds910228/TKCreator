"use client"

import { useState } from "react"
import Link from "next/link"
import { User, MoreVertical } from "lucide-react"
import { Button } from "@/components/ui"

interface HeaderProps {
  user?: {
    phone: string
    planType: string
    credits: number
  }
}

export function Header({ user }: HeaderProps) {
  const [showMenu, setShowMenu] = useState(false)

  return (
    <header className="h-16 border-b border-border bg-background-secondary flex items-center justify-between px-6">
      {/* Left - Page Title (can be dynamic) */}
      <div />

      {/* Right - User Info */}
      <div className="flex items-center gap-4">
        {user ? (
          <>
            {/* User Info */}
            <button
              className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surface-hover transition-colors"
              onClick={() => setShowMenu(!showMenu)}
            >
              <User className="w-5 h-5 text-foreground-secondary" />
              <div className="text-right">
                <p className="text-sm text-foreground">
                  {user.planType === 'free' ? '免费版' : user.planType} {user.phone.slice(0, 3)}****{user.phone.slice(-4)}
                </p>
                <p className="text-xs text-foreground-muted">
                  剩余积分: {user.credits}
                </p>
              </div>
            </button>

            {/* More Menu */}
            <button className="p-2 rounded-lg hover:bg-surface-hover transition-colors">
              <MoreVertical className="w-5 h-5 text-foreground-secondary" />
            </button>
          </>
        ) : (
          <Link href="/login">
            <Button>登录</Button>
          </Link>
        )}
      </div>
    </header>
  )
}
