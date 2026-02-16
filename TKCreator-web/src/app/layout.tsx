import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "TKCreator - AI 驱动的 TikTok 视频生成平台",
  description: "跨境电商 AI 视频广告平台，从内容生成到多渠道分发的新一代 AI 广告平台",
  keywords: ["AI 视频", "TikTok", "跨境电商", "视频生成", "UGC"],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN" className="dark">
      <body className={`${inter.className} bg-background text-foreground antialiased`}>
        {children}
      </body>
    </html>
  )
}
