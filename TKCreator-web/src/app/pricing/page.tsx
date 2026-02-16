"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, Sparkles, Zap, Briefcase, Building2 } from "lucide-react"
import { Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui"

const plans = [
  {
    id: "free",
    name: "免费版",
    icon: Sparkles,
    price: 0,
    period: "永久",
    description: "适合个人用户体验 AI 视频生成",
    features: [
      "每日 20 免费积分",
      "标准清晰度视频",
      "基础视频模型",
      "720p 分辨率",
      "社区支持",
    ],
    limitations: [
      "不支持商业用途",
      "视频带有水印",
      "排队时间较长",
    ],
    cta: "开始使用",
    popular: false,
  },
  {
    id: "starter",
    name: "基础版",
    icon: Zap,
    price: 99,
    period: "月付",
    description: "适合内容创作者和小微企业",
    features: [
      "每月 1000 积分",
      "高清视频生成",
      "所有视频模型",
      "1080p 分辨率",
      "优先生成队列",
      "无水印输出",
      "邮件支持",
    ],
    limitations: [],
    cta: "立即订阅",
    popular: true,
  },
  {
    id: "pro",
    name: "专业版",
    icon: Briefcase,
    price: 299,
    period: "月付",
    description: "适合专业团队和 MCN 机构",
    features: [
      "每月 5000 积分",
      "4K 超清视频",
      "优先体验新模型",
      "批量生成",
      "API 访问权限",
      "定制模板",
      "专属客服",
      "商业授权",
    ],
    limitations: [],
    cta: "立即订阅",
    popular: false,
  },
  {
    id: "enterprise",
    name: "企业版",
    icon: Building2,
    price: 999,
    period: "月付",
    description: "适合大型企业和品牌广告主",
    features: [
      "每月 20000 积分",
      "专属模型训练",
      "私有化部署",
      "白标解决方案",
      "SLA 保障",
      "7x24 技术支持",
      "客户经理",
    ],
    limitations: [],
    cta: "联系销售",
    popular: false,
  },
]

const faqs = [
  {
    question: "积分如何计算？",
    answer: "不同模型和时长的视频消耗不同积分。例如：Veo3 Fast 4 秒视频消耗 5 积分，8 秒消耗 10 积分。Sora2 官标版 4 秒消耗 10 积分，8 秒消耗 18 积分。",
  },
  {
    question: "积分会过期吗？",
    answer: "免费版每日赠送的 20 积分当日有效。付费套餐的积分在订阅期内有效，订阅到期后未使用的积分将失效。",
  },
  {
    question: "可以升级或降级套餐吗？",
    answer: "可以随时升级套餐，升级后立即享受新套餐权益。降级将在下个计费周期生效。",
  },
  {
    question: "支持哪些支付方式？",
    answer: "目前支持微信支付、支付宝和对公转账（企业版）。",
  },
]

export default function PricingPage() {
  const router = useRouter()
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "yearly">("monthly")

  const handleSubscribe = (planId: string) => {
    if (planId === "free") {
      router.push("/register")
    } else if (planId === "enterprise") {
      // Open contact form
      console.log("Contact sales for enterprise plan")
    } else {
      // Go to checkout
      router.push(`/pricing/checkout?plan=${planId}`)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-4xl font-bold mb-4">选择适合您的套餐</h1>
        <p className="text-xl text-foreground-secondary max-w-2xl mx-auto mb-8">
          从免费开始，按需升级。透明定价，无隐藏费用。
        </p>

        {/* Billing Toggle */}
        <div className="flex items-center justify-center gap-4 mb-12">
          <span className={`text-sm ${billingPeriod === "monthly" ? "text-foreground" : "text-foreground-muted"}`}>
            月付
          </span>
          <button
            className="relative w-12 h-6 rounded-full bg-primary-500/20 transition-colors"
            onClick={() => setBillingPeriod(billingPeriod === "monthly" ? "yearly" : "monthly")}
          >
            <div
              className={`absolute top-1 w-4 h-4 rounded-full bg-primary-500 transition-transform ${
                billingPeriod === "yearly" ? "translate-x-7" : "translate-x-1"
              }`}
            />
          </button>
          <span className={`text-sm ${billingPeriod === "yearly" ? "text-foreground" : "text-foreground-muted"}`}>
            年付 <span className="text-success text-xs ml-1">省 20%</span>
          </span>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="container mx-auto px-4 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const Icon = plan.icon
            const price = billingPeriod === "yearly"
              ? Math.round(plan.price * 12 * 0.8)
              : plan.price

            return (
              <Card
                key={plan.id}
                className={`relative flex flex-col ${
                  plan.popular ? "border-primary-500 shadow-lg shadow-primary-500/20" : ""
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-primary-500 text-white text-xs font-medium rounded-full">
                    最受欢迎
                  </div>
                )}

                <CardHeader className="text-center pb-2">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-primary-500/10 flex items-center justify-center">
                    <Icon className="w-6 h-6 text-primary-400" />
                  </div>
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  <p className="text-sm text-foreground-muted">{plan.description}</p>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col">
                  <div className="text-center mb-6">
                    {plan.price === 0 ? (
                      <div>
                        <span className="text-4xl font-bold">免费</span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-4xl font-bold">¥{price}</span>
                        <span className="text-foreground-muted">/{billingPeriod === "yearly" ? "年" : "月"}</span>
                      </div>
                    )}
                    {billingPeriod === "yearly" && plan.price > 0 && (
                      <p className="text-xs text-success mt-1">
                        相当于 ¥{Math.round(price / 12)}/月
                      </p>
                    )}
                  </div>

                  <Button
                    className="w-full mb-6"
                    variant={plan.popular ? "default" : "outline"}
                    onClick={() => handleSubscribe(plan.id)}
                  >
                    {plan.cta}
                  </Button>

                  <div className="space-y-3 flex-1">
                    <p className="text-xs font-semibold text-foreground-muted uppercase tracking-wider">
                      包含功能
                    </p>
                    {plan.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm">
                        <Check className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                        <span className="text-foreground-secondary">{feature}</span>
                      </div>
                    ))}
                    {plan.limitations && plan.limitations.length > 0 && (
                      <>
                        <p className="text-xs font-semibold text-foreground-muted uppercase tracking-wider pt-4">
                          限制
                        </p>
                        {plan.limitations.map((limitation, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm">
                            <span className="text-warning flex-shrink-0">•</span>
                            <span className="text-foreground-secondary">{limitation}</span>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* FAQ Section */}
      <div className="container mx-auto px-4 py-16 border-t border-border">
        <h2 className="text-2xl font-bold text-center mb-8">常见问题</h2>
        <div className="max-w-3xl mx-auto space-y-6">
          {faqs.map((faq, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <h3 className="font-semibold mb-2">{faq.question}</h3>
                <p className="text-foreground-secondary text-sm">{faq.answer}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* CTA Section */}
      <div className="container mx-auto px-4 py-16">
        <Card className="bg-gradient-to-r from-primary-500/10 to-primary-600/10 border-primary-500/20">
          <CardContent className="py-12 text-center">
            <h2 className="text-2xl font-bold mb-4">还没准备好？</h2>
            <p className="text-foreground-secondary mb-6 max-w-xl mx-auto">
              免费注册账户，每日获得 20 积分，体验 AI 视频生成的强大功能。
            </p>
            <Button size="lg" onClick={() => router.push("/register")}>
              免费注册
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
