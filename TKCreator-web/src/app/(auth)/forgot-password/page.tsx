"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Phone, Lock, Eye, EyeOff, ArrowLeft, CheckCircle, AlertCircle } from "lucide-react"
import { Button, Input, Card, CardContent } from "@/components/ui"

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [step, setStep] = useState<"phone" | "verify" | "reset">("phone")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  // Form state
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [countdown, setCountdown] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    newPassword: "",
    confirmPassword: "",
  })

  // Format phone number
  const formatPhone = (phoneInput: string): string => {
    const cleaned = phoneInput.replace(/\D/g, "")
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

  // Step 1: Send verification code
  const handleSendCode = async () => {
    if (!phone) {
      setError("请输入手机号")
      return
    }

    setError("")
    setIsLoading(true)

    try {
      const formattedPhone = formatPhone(phone)
      const response = await fetch("http://localhost:8010/api/v1/auth/reset-password/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: formattedPhone }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || data.detail || "发送失败")
      }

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

      setStep("verify")
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "发送验证码失败"
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  // Step 2: Verify code
  const handleVerifyCode = async () => {
    if (!code) {
      setError("请输入验证码")
      return
    }

    setError("")
    setIsLoading(true)

    try {
      const formattedPhone = formatPhone(phone)
      const response = await fetch("http://localhost:8010/api/v1/auth/reset-password/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: formattedPhone, code }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || data.detail || "验证失败")
      }

      setStep("reset")
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "验证码验证失败"
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  // Step 3: Reset password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()

    // Password validation
    const passwordValidation = validatePassword(passwordForm.newPassword)
    if (!passwordValidation.valid) {
      setError(passwordValidation.message || "密码格式不正确")
      return
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setError("两次输入的密码不一致")
      return
    }

    setError("")
    setIsLoading(true)

    try {
      const formattedPhone = formatPhone(phone)
      const response = await fetch("http://localhost:8010/api/v1/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: formattedPhone,
          code: code,
          new_password: passwordForm.newPassword,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || data.detail || "重置密码失败")
      }

      setSuccessMessage("密码重置成功！即将跳转到登录页面...")

      setTimeout(() => {
        router.push("/login")
      }, 2000)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "重置密码失败"
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 mb-4">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold">重置密码</h1>
          <p className="text-sm text-foreground-secondary mt-2">
            {step === "phone" && "输入手机号接收验证码"}
            {step === "verify" && "输入验证码验证身份"}
            {step === "reset" && "设置新密码"}
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className={`flex items-center ${step === "phone" ? "text-primary" : "text-foreground-muted"}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === "phone" ? "bg-primary text-white" : "bg-surface"}`}>
              1
            </div>
            <span className="ml-2 text-sm">手机号</span>
          </div>
          <div className="w-12 h-0.5 bg-border mx-2" />
          <div className={`flex items-center ${step === "verify" || step === "reset" ? "text-primary" : "text-foreground-muted"}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === "verify" || step === "reset" ? "bg-primary text-white" : "bg-surface"}`}>
              2
            </div>
            <span className="ml-2 text-sm">验证码</span>
          </div>
          <div className="w-12 h-0.5 bg-border mx-2" />
          <div className={`flex items-center ${step === "reset" ? "text-primary" : "text-foreground-muted"}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step === "reset" ? "bg-primary text-white" : "bg-surface"}`}>
              3
            </div>
            <span className="ml-2 text-sm">新密码</span>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 bg-error/10 border border-error/20 rounded-lg flex items-center gap-2 text-error text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Success Alert */}
        {successMessage && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-700 text-sm">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Card */}
        <Card>
          <CardContent className="pt-6">
            {/* Step 1: Phone Input */}
            {step === "phone" && (
              <div className="space-y-4">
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
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="flex-1"
                      type="tel"
                      maxLength={11}
                    />
                  </div>
                </div>

                <Button className="w-full" onClick={handleSendCode} disabled={isLoading}>
                  {isLoading ? "发送中..." : "发送验证码"}
                </Button>
              </div>
            )}

            {/* Step 2: Verify Code */}
            {step === "verify" && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    <span className="text-error">*</span> 验证码
                  </label>
                  <div className="flex gap-3">
                    <Input
                      placeholder="请输入验证码"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className="flex-1"
                      maxLength={6}
                      type="text"
                      inputMode="numeric"
                    />
                    <Button
                      variant="outline"
                      onClick={handleSendCode}
                      disabled={countdown > 0 || isLoading}
                    >
                      {countdown > 0 ? `${countdown}s` : "重新发送"}
                    </Button>
                  </div>
                  <p className="text-xs text-foreground-muted mt-1">
                    开发环境验证码: 123456
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" className="flex-1" onClick={() => setStep("phone")}>
                    返回
                  </Button>
                  <Button className="flex-1" onClick={handleVerifyCode} disabled={isLoading}>
                    {isLoading ? "验证中..." : "下一步"}
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Reset Password */}
            {step === "reset" && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    <span className="text-error">*</span> 新密码
                  </label>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="请输入新密码（6位以上，包含字母和数字）"
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                      }
                    />
                  </div>
                  <p className="text-xs text-foreground-muted mt-1">
                    密码要求：6位以上，包含字母和数字
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    <span className="text-error">*</span> 确认新密码
                  </label>
                  <Input
                    type="password"
                    placeholder="请再次输入新密码"
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                    }
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setStep("verify")}
                  >
                    返回
                  </Button>
                  <Button type="submit" className="flex-1" disabled={isLoading}>
                    {isLoading ? "重置中..." : "重置密码"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Back to Login */}
        <div className="mt-6 text-center">
          <Link
            href="/login"
            className="inline-flex items-center text-sm text-foreground-secondary hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            返回登录
          </Link>
        </div>
      </div>
    </div>
  )
}
