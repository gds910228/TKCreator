"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Phone, Lock, Eye, EyeOff, AlertCircle, UserCheck } from "lucide-react"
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

  // Password validation
  const validatePassword = (password: string): { valid: boolean; message?: string } => {
    if (password.length < 6) {
      return { valid: false, message: "密码长度不能少于6位" }
    }
    const hasLetter = /[a-zA-Z]/.test(password)
    const hasNumber = /[0-9]/.test(password)
    if (!hasLetter || !hasNumber) {
      return { valid: false, message: "密码必须包含字母和数字" }
    }
    return { valid: true }
  }

  // Check password strength
  const getPasswordStrength = (password: string): string => {
    if (password.length === 0) return ""
    const validation = validatePassword(password)
    if (!validation.valid) return "weak"

    let strength = 0
    if (password.length >= 8) strength++
    if (password.length >= 12) strength++
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) strength++
    if (/[^a-zA-Z0-9]/.test(password)) strength++

    if (strength <= 1) return "weak"
    if (strength <= 2) return "medium"
    return "strong"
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

    // Password validation
    const passwordValidation = validatePassword(phoneForm.password)
    if (!passwordValidation.valid) {
      setLocalError(passwordValidation.message || "密码格式不正确")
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
      console.error('[Register] Registration failed:', err)
      // The error message should be in the store's error state
    }
  }

  const displayError = localError || error

  // Debug: log error state changes
  useEffect(() => {
    if (error) {
      console.log('[Register] Store error updated:', error)
    }
  }, [error])

  useEffect(() => {
    if (localError) {
      console.log('[Register] Local error updated:', localError)
    }
  }, [localError])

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

        {/* Error Modal */}
        {displayError && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
            <div className="bg-background rounded-xl shadow-2xl max-w-md w-full p-6 animate-scale-in">
              {/* Icon */}
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-error/10 rounded-full flex items-center justify-center animate-bounce-in">
                  <AlertCircle className="w-8 h-8 text-error" />
                </div>
              </div>

              {/* Message */}
              <div className="text-center mb-6">
                <h3 className="text-lg font-semibold text-foreground mb-2">注册失败</h3>
                <p className="text-foreground-secondary text-sm">{displayError}</p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                {displayError.includes("已注册") && (
                  <Button
                    className="w-full"
                    onClick={() => {
                      clearError()
                      router.push("/login")
                    }}
                  >
                    <UserCheck className="w-4 h-4 mr-2" />
                    去登录
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    clearError()
                  }}
                >
                  关闭
                </Button>
              </div>
            </div>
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
                    placeholder="请输入密码（6位以上，包含字母和数字）"
                    icon={<Lock className="w-4 h-4" />}
                    value={phoneForm.password}
                    onChange={(e) =>
                      setPhoneForm({ ...phoneForm, password: e.target.value })
                    }
                    minLength={6}
                    className={phoneForm.password && !validatePassword(phoneForm.password).valid ? "border-error" : ""}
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
                {/* Password requirements */}
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-foreground-muted">密码要求：</p>
                  <ul className="text-xs text-foreground-muted space-y-1 ml-4">
                    <li className={phoneForm.password.length >= 6 ? "text-green-500" : ""}>
                      • 长度不少于6位
                    </li>
                    <li className={/[a-zA-Z]/.test(phoneForm.password) ? "text-green-500" : ""}>
                      • 包含字母
                    </li>
                    <li className={/[0-9]/.test(phoneForm.password) ? "text-green-500" : ""}>
                      • 包含数字
                    </li>
                  </ul>
                </div>
                {/* Password strength indicator */}
                {phoneForm.password && validatePassword(phoneForm.password).valid && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1 bg-gray-200 rounded overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          getPasswordStrength(phoneForm.password) === "weak"
                            ? "w-1/3 bg-red-500"
                            : getPasswordStrength(phoneForm.password) === "medium"
                            ? "w-2/3 bg-yellow-500"
                            : "w-full bg-green-500"
                        }`}
                      />
                    </div>
                    <span className="text-xs text-foreground-muted">
                      {getPasswordStrength(phoneForm.password) === "weak"
                        ? "弱"
                        : getPasswordStrength(phoneForm.password) === "medium"
                        ? "中"
                        : "强"}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="text-error">*</span> 确认密码
                </label>
                <div className="relative">
                  <Input
                    type="password"
                    placeholder="请再次输入密码"
                    icon={<Lock className="w-4 h-4" />}
                    value={phoneForm.confirmPassword}
                    onChange={(e) =>
                      setPhoneForm({ ...phoneForm, confirmPassword: e.target.value })
                    }
                    minLength={6}
                    className={
                      phoneForm.confirmPassword &&
                      phoneForm.password !== phoneForm.confirmPassword
                        ? "border-error"
                        : phoneForm.confirmPassword && phoneForm.password === phoneForm.confirmPassword
                        ? "border-green-500"
                        : ""
                    }
                  />
                  {phoneForm.confirmPassword && phoneForm.password === phoneForm.confirmPassword && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500">
                      ✓
                    </div>
                  )}
                </div>
                {phoneForm.confirmPassword && phoneForm.password !== phoneForm.confirmPassword && (
                  <p className="text-xs text-error mt-1">两次输入的密码不一致</p>
                )}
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
