import Link from "next/link"
import {
  Lightbulb,
  Sparkles,
  Film,
  Copy,
  User,
  Link as LinkIcon,
  Shield,
  CheckCircle,
} from "lucide-react"
import { Button } from "@/components/ui"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">TK</span>
            </div>
            <span className="font-semibold text-foreground text-lg">TKCreator</span>
          </Link>

          <div className="flex items-center gap-6">
            <Link href="#features" className="text-foreground-secondary hover:text-foreground transition-colors">
              功能特性
            </Link>
            <Link href="#pricing" className="text-foreground-secondary hover:text-foreground transition-colors">
              价格方案
            </Link>
            <Link href="/dashboard">
              <Button variant="outline">
                <Sparkles className="w-4 h-4 mr-2" />
                进入工作台
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-5xl font-bold mb-6">
              <span className="gradient-text">TKCreator.ai</span>
              <br />
              跨境电商AI视频广告平台
            </h1>
            <p className="text-xl text-foreground-secondary mb-8">
              不只是AI视频生成工具，更是从内容生成到多渠道分发的新一代AI广告平台。
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link href="/dashboard">
                <Button size="lg" className="gradient-button">
                  <Sparkles className="w-5 h-5 mr-2" />
                  进入工作台
                </Button>
              </Link>
              <Link href="https://docs.tkcreator.ai" target="_blank">
                <Button size="lg" variant="outline">
                  查看介绍文档
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-6 bg-background-secondary">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-primary-400 text-sm font-medium uppercase tracking-wider mb-2">
              AI Content Engine
            </p>
            <h2 className="text-3xl font-bold">AI广告内容生成引擎</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Lightbulb,
                title: "一站创作",
                description: "集成Sora2、Veo3和Nano Banana Pro等主流AI模型，无需跳转，一站式完成创作。",
              },
              {
                icon: Film,
                title: "一键成片",
                description: "预设多种视频模板，AI一键批量生成优质广告视频内容，效率提升10倍。",
              },
              {
                icon: Copy,
                title: "爆款复刻",
                description: "AI自动拆解爆款视频的脚本结构及风格，一键完成模仿复刻，蹭热点更轻松。",
              },
              {
                icon: User,
                title: "数字分身",
                description: "自定义创建AI数字人角色，一键克隆形象声音，轻松组建AI达人矩阵。",
              },
            ].map((feature, index) => (
              <div
                key={index}
                className="bg-surface rounded-xl p-6 border border-border card-hover"
              >
                <div className="w-12 h-12 rounded-lg bg-primary-500/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary-400" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-foreground-secondary text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TikTok API Section */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-500/10 text-primary-400 text-sm font-medium mb-4">
                <LinkIcon className="w-4 h-4" />
                API
              </div>
              <p className="text-sm text-primary-400 mb-2">TIKTOK 官方合作伙伴</p>
              <h2 className="text-3xl font-bold mb-6">TikTok官方API发布</h2>

              <div className="space-y-4">
                {[
                  {
                    icon: LinkIcon,
                    title: "直连发布",
                    description: "直连TikTok官方API，一键发布挂车视频图文，告别繁琐的手动上传。",
                  },
                  {
                    icon: Shield,
                    title: "合规安全",
                    description: "多账号安全管理，内容合规预审机制，提前规避风险，抢占流量先机。",
                  },
                ].map((item, index) => (
                  <div key={index} className="flex gap-4">
                    <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center shrink-0">
                      <item.icon className="w-5 h-5 text-primary-400" />
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">{item.title}</h4>
                      <p className="text-sm text-foreground-secondary">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center gap-2">
                <span className="text-sm text-foreground-muted">目前已支持市场</span>
                <span className="px-2 py-1 rounded bg-surface text-sm">美国</span>
              </div>
            </div>

            <div className="bg-surface rounded-xl border border-border p-8">
              {/* Placeholder for visual */}
              <div className="aspect-video bg-surface-active rounded-lg flex items-center justify-center">
                <p className="text-foreground-muted">TikTok API Demo</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-6 bg-background-secondary">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">灵活定价，满足不同阶段需求</h2>
            <p className="text-foreground-secondary">选择最适合您的方案</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: "免费版",
                description: "适合体验与测试",
                price: "免费",
                period: "永久免费使用",
                credits: 20,
                videos: 4,
                images: 10,
                features: ["生成最长15秒视频", "生成无水印视频/图片", "可创建专属数字人角色"],
                cta: "免费开始",
                href: "/dashboard",
              },
              {
                name: "初创版 (Starter)",
                description: "适合个人卖家与起步阶段",
                price: "$29",
                period: "USD/月",
                credits: 900,
                videos: 180,
                images: 450,
                features: ["生成最长25秒视频", "可用Sora2官标接口", "作品仅自己可见"],
                cta: "立即购买",
                href: "/pricing",
                popular: true,
              },
              {
                name: "专业版 (Pro)",
                description: "适合规模化运营团队",
                price: "$109",
                period: "USD/月",
                credits: 4000,
                videos: 800,
                images: 2000,
                features: ["生成最长25秒视频", "可用Sora2官标接口", "可加入微信社群"],
                cta: "立即购买",
                href: "/pricing",
              },
            ].map((plan, index) => (
              <div
                key={index}
                className={`bg-surface rounded-xl border ${
                  plan.popular ? "border-primary-500" : "border-border"
                } p-6 card-hover relative`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-primary-500 rounded-full text-xs font-medium text-white">
                    超高性价比
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="font-semibold text-lg">{plan.name}</h3>
                  <p className="text-sm text-foreground-secondary">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold">{plan.price}</span>
                    {plan.period !== "永久免费使用" && (
                      <span className="text-foreground-muted">{plan.period}</span>
                    )}
                  </div>
                  <p className="text-sm text-foreground-muted">{plan.period}</p>
                </div>

                <div className="mb-6 p-4 rounded-lg bg-surface-active">
                  <div className="flex items-center gap-2 text-sm mb-2">
                    <CheckCircle className="w-4 h-4 text-primary-400" />
                    <span>赠送{plan.credits}积分</span>
                  </div>
                  <p className="text-xs text-foreground-muted">
                    最多生成{plan.videos}条视频，{plan.images}张图片
                  </p>
                </div>

                <ul className="space-y-2 mb-6">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-primary-400 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link href={plan.href}>
                  <Button
                    className="w-full"
                    variant={plan.popular ? "default" : "outline"}
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">立即体验AI驱动的TikTok电商增长</h2>
          <p className="text-foreground-secondary mb-8">告别内容焦虑，高效触达精准客户。</p>
          <Link href="/dashboard">
            <Button size="xl" className="gradient-button">
              立即免费开始 — 生成您的第一个视频
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-border">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center">
                <span className="font-bold text-primary-400">TK</span>
              </div>
              <div>
                <h4 className="font-semibold mb-2">法律条款</h4>
                <div className="flex gap-4 text-sm">
                  <Link href="/terms" className="text-foreground-secondary hover:text-foreground">
                    服务条款
                  </Link>
                  <Link href="/policy" className="text-foreground-secondary hover:text-foreground">
                    隐私政策
                  </Link>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2">联系客服</h4>
              <div className="flex gap-4 text-sm">
                <Link href="mailto:support@tkcreator.ai" className="text-foreground-secondary hover:text-foreground">
                  support@tkcreator.ai
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-border text-center text-sm text-foreground-muted">
            © 2026 TKCreator All Rights Reserved
          </div>
        </div>
      </footer>
    </div>
  )
}
