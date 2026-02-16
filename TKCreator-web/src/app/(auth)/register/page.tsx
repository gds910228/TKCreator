"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Phone, Lock, Eye, EyeOff, AlertCircle } from "lucide-react"
import { Button, Input, Card, CardContent } from "@/components/ui"
import { useAuthStore } from "@/lib/store"

export default function RegisterPage() {
  const router = useRouter()
  const { sendCode, register, isLoading, error, clearError } = useAuthStore()

  const [showPassword, setShowPassword] = useState(false)
  const [phoneForm, setPhoneForm] = useState({
    phone: "",
    code: "",
    password: "",
    confirmPassword: "",
  })
  const [countdown, setCountdown] = useState(0)
  const [localError, setLocalError] = useState("")

  // Format phone number with country code
  const formatPhone = (phone: string): string => {
    const cleaned = phone.replace(/\D/g, "")
    if (cleaned.startsWith("86")) {
      return `+${cleaned}`
    }
    return `+86${cleaned}`
  }

  const handleSendCode = async () => {
    if (!phoneForm.phone || countdown > 0) return

    setLocalError("")
    clearError()

    const formattedPhone = formatPhone(phoneForm.phone)

    try {
      await sendCode(formattedPhone)

      // Start countdown
      setCountdown(60)
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (err) {
      setLocalError("发送验证码失败，请稍后重试")
    }
  }

  const handlePhoneRegister = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validation
    if (!phoneForm.phone) {
      setLocalError("请输入手机号")
      return
    }

    if (!phoneForm.code) {
      setLocalError("请输入验证码")
      return
    }

    if (phoneForm.password.length < 6) {
      setLocalError("密码至少需要6位")
      return
    }

    if (phoneForm.password !== phoneForm.confirmPassword) {
      setLocalError("两次输入的密码不一致")
      return
    }

    setLocalError("")
    clearError()

    const formattedPhone = formatPhone(phoneForm.phone)

    try {
      await register(formattedPhone, phoneForm.code, phoneForm.password)
      router.push("/dashboard")
    } catch (err) {
      // Error is already set in the store
    }
  }

  const displayError = localError || error

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 mb-4">
            <span className="text-white font-bold text-2xl">TK</span>
          </div>
          <p className="text-sm text-primary-400 mb-2">开启您的营销之旅</p>
          <h1 className="text-2xl font-bold">注册 TKCreator 账户</h1>
        </div>

        {/* Error Alert */}
        {displayError && (
          <div className="mb-4 p-3 bg-error/10 border border-error/20 rounded-lg flex items-center gap-2 text-error text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{displayError}</span>
          </div>
        )}

        {/* Register Card */}
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handlePhoneRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 手机号
                </label>
                <div className="flex gap-2">
                  <div className="flex items-center px-3 bg-background-secondary border border-border rounded-lg text-sm text-foreground-secondary">
                    +86
                  </div>
                  <Input
                    placeholder="请输入手机号"
                    icon={<Phone className="w-4 h-4" />}
                    value={phoneForm.phone}
                    onChange={(e) =>
                      setPhoneForm({ ...phoneForm, phone: e.target.value })
                    }
                    className="flex-1"
                    type="tel"
                    maxLength={11}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 验证码
                </label>
                <div className="flex gap-3">
                  <Input
                    placeholder="请输入验证码"
                    value={phoneForm.code}
                    onChange={(e) =>
                      setPhoneForm({ ...phoneForm, code: e.target.value })
                    }
                    className="flex-1"
                    maxLength={6}
                    type="text"
                    inputMode="numeric"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSendCode}
                    disabled={countdown > 0 || !phoneForm.phone || isLoading}
                  >
                    {countdown > 0 ? `${countdown}s` : "获取验证码"}
                  </Button>
                </div>
                <p className="text-xs text-foreground-muted mt-1">
                  开发环境验证码会打印在后端控制台
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 密码
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="请输入密码 (至少6位)"
                    icon={<Lock className="w-4 h-4" />}
                    value={phoneForm.password}
                    onChange={(e) =>
                      setPhoneForm({ ...phoneForm, password: e.target.value })
                    }
                    minLength={6}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 确认密码
                </label>
                <Input
                  type="password"
                  placeholder="请再次输入密码"
                  icon={<Lock className="w-4 h-4" />}
                  value={phoneForm.confirmPassword}
                  onChange={(e) =>
                    setPhoneForm({ ...phoneForm, confirmPassword: e.target.value })
                  }
                  minLength={6}
                />
              </div>

              <Button type="submit" className="w-full" loading={isLoading}>
                注 册
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-foreground-secondary">
              <p>
                已有账户？{" "}
                <Link href="/login" className="text-primary-400 hover:text-primary-300">
                  立即登录
                </Link>
              </p>
            </div>

            <p className="mt-4 text-center text-xs text-foreground-muted">
              注册即表示您同意我们的
              <Link href="/terms" className="hover:text-foreground mx-1">
                用户协议
              </Link>
              和
              <Link href="/policy" className="hover:text-foreground mx-1">
                隐私政策
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
