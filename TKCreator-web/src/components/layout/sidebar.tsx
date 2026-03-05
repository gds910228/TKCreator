"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Lightbulb,
  Sparkles,
  ShoppingBag,
  User,
  Brain,
  MonitorPlay,
  Image as ImageIcon,
  Send,
  PlusCircle,
  ListTodo,
  HelpCircle,
  Gift,
  Headphones,
  ShoppingCart,
  UserCircle,
  MoreVertical,
} from "lucide-react"
import { cn } from "@/lib/utils"

const navigation = {
  main: [
    { name: "优秀案例", href: "/cases", icon: Lightbulb },
  ],
  create: [
    { name: "一键成片", href: "/generate/one-click", icon: Sparkles },
    { name: "爆款复刻", href: "/generate/viral-clone", icon: ShoppingBag },
    { name: "数字人", href: "/digital-humans", icon: User },
    { name: "反推提示词", href: "/reverse-prompt", icon: Brain },
  ],
  models: [
    { name: "视频模型", href: "/generate/video", icon: MonitorPlay },
    { name: "图片模型", href: "/generate/image", icon: ImageIcon },
  ],
  publish: [
    { name: "TikTok直连发布", href: "/publish", icon: Send },
    { name: "发起任务", href: "/tasks/new", icon: PlusCircle },
    { name: "我的任务", href: "/tasks", icon: ListTodo },
  ],
}

interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname()

  return (
    <aside className={cn("flex flex-col h-full w-64 bg-background-secondary border-r border-border", className)}>
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-border">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
            <span className="text-white font-bold text-sm">TK</span>
          </div>
          <span className="font-semibold text-foreground">TKCreator</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Main */}
        <div>
          {navigation.main.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "nav-item",
                  isActive && "active"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </div>

        {/* Smart Create */}
        <div>
          <h3 className="px-4 text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-2">
            智能创作
          </h3>
          {navigation.create.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "nav-item",
                  isActive && "active"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </div>

        {/* AI Models */}
        <div>
          <h3 className="px-4 text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-2">
            AI模型
          </h3>
          {navigation.models.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "nav-item",
                  isActive && "active"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </div>

        {/* Content Distribution */}
        <div>
          <h3 className="px-4 text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-2">
            内容分发
          </h3>
          {navigation.publish.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "nav-item",
                  isActive && "active"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-border space-y-2">
        <Link
          href="https://docs.tkcreator.ai"
          target="_blank"
          className="nav-item"
        >
          <HelpCircle className="w-5 h-5" />
          <span>使用指引</span>
        </Link>
        <Link
          href="/earn-credits"
          className="nav-item"
        >
          <Gift className="w-5 h-5" />
          <span>赚取积分</span>
        </Link>
        <Link
          href="/support"
          className="nav-item"
        >
          <Headphones className="w-5 h-5" />
          <span>联系客服</span>
        </Link>
        <Link
          href="/pricing"
          className="nav-item text-primary-400 hover:text-primary-300"
        >
          <ShoppingCart className="w-5 h-5" />
          <span>立即购买</span>
        </Link>
      </div>
    </aside>
  )
}
