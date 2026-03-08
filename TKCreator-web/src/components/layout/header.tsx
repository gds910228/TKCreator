"use client"

import { useState, useRef, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { User, MoreVertical, LogOut, Settings } from "lucide-react"
import { Button } from "@/components/ui"
import { useAuthStore } from "@/lib/store"

interface HeaderProps {
  user?: {
    phone: string
    planType: string
    credits: number
  }
}

export function Header({ user }: HeaderProps) {
  const [showMenu, setShowMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const { logout } = useAuthStore()

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false)
      }
    }

    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [showMenu])

  const handleLogout = () => {
    logout()
    setShowMenu(false)
    router.push("/login")
  }

  return (
    <header className="h-16 border-b border-border bg-background-secondary flex items-center justify-between px-6 relative">
      {/* Left - Page Title (can be dynamic) */}
      <div />

      {/* Right - User Info */}
      <div className="flex items-center gap-4" ref={menuRef}>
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
            <button
              className="p-2 rounded-lg hover:bg-surface-hover transition-colors"
              onClick={() => setShowMenu(!showMenu)}
            >
              <MoreVertical className="w-5 h-5 text-foreground-secondary" />
            </button>

            {/* Dropdown Menu */}
            {showMenu && (
              <div className="absolute top-16 right-6 w-48 bg-background-secondary border border-border rounded-lg shadow-lg py-2 z-50">
                {/* User Info Section */}
                <div className="px-4 py-3 border-b border-border">
                  <p className="text-sm font-medium text-foreground">
                    {user.phone.slice(0, 3)}****{user.phone.slice(-4)}
                  </p>
                  <p className="text-xs text-foreground-muted mt-1">
                    {user.planType === 'free' ? '免费版' : user.planType}
                  </p>
                </div>

                {/* Menu Items */}
                <div className="py-2">
                  <Link
                    href="/profile"
                    className="flex items-center gap-3 px-4 py-2 text-sm text-foreground hover:bg-surface-hover transition-colors"
                    onClick={() => setShowMenu(false)}
                  >
                    <Settings className="w-4 h-4" />
                    账号设置
                  </Link>

                  <button
                    className="flex items-center gap-3 px-4 py-2 text-sm text-destructive hover:bg-surface-hover transition-colors w-full text-left"
                    onClick={handleLogout}
                  >
                    <LogOut className="w-4 h-4" />
                    退出登录
                  </button>
                </div>
              </div>
            )}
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
