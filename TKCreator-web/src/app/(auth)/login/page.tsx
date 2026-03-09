"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Phone, Lock, Eye, EyeOff, AlertCircle, UserPlus, KeyRound } from "lucide-react"
import { Button, Input, Card, CardContent } from "@/components/ui"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { useAuthStore } from "@/lib/store"

export default function LoginPage() {
  const router = useRouter()
  const { loginWithCode, loginWithPassword, sendCode, isLoading, error, clearError } = useAuthStore()

  const [showPassword, setShowPassword] = useState(false)
  const [activeTab, setActiveTab] = useState("password")
  const [localError, setLocalError] = useState("")

  // Password login form
  const [passwordForm, setPasswordForm] = useState({
    phone: "",
    password: "",
  })

  // SMS login form
  const [smsForm, setSmsForm] = useState({
    phone: "",
    code: "",
  })
  const [countdown, setCountdown] = useState(0)

  // Format phone number with country code
  const formatPhone = (phone: string): string => {
    const cleaned = phone.replace(/\D/g, "")
    if (cleaned.startsWith("86")) {
      return `+${cleaned}`
    }
    return `+86${cleaned}`
  }

  const handleSendCode = async () => {
    if (!smsForm.phone || countdown > 0) return

    setLocalError("")
    clearError()

    const formattedPhone = formatPhone(smsForm.phone)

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

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!passwordForm.phone) {
      setLocalError("请输入手机号")
      return
    }

    if (!passwordForm.password) {
      setLocalError("请输入密码")
      return
    }

    setLocalError("")
    clearError()

    const formattedPhone = formatPhone(passwordForm.phone)

    try {
      await loginWithPassword(formattedPhone, passwordForm.password)
      router.push("/dashboard")
    } catch (err) {
      // Error is already set in the store
    }
  }

  const handleSmsLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!smsForm.phone) {
      setLocalError("请输入手机号")
      return
    }

    if (!smsForm.code) {
      setLocalError("请输入验证码")
      return
    }

    setLocalError("")
    clearError()

    const formattedPhone = formatPhone(smsForm.phone)

    try {
      await loginWithCode(formattedPhone, smsForm.code)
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
          <h1 className="text-2xl font-bold">登录到 TKCreator</h1>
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
                <h3 className="text-lg font-semibold text-foreground mb-2">登录失败</h3>
                <p className="text-foreground-secondary text-sm">{displayError}</p>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                {/* 用户不存在 - 显示去注册按钮 */}
                {displayError.includes("不存在") || displayError.includes("请先注册") ? (
                  <Button
                    className="w-full"
                    onClick={() => {
                      clearError()
                      router.push("/register")
                    }}
                  >
                    <UserPlus className="w-4 h-4 mr-2" />
                    去注册
                  </Button>
                ) : null}

                {/* 密码错误 - 显示忘记密码按钮 */}
                {displayError.includes("密码") || displayError.includes("验证码") ? (
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={() => {
                      clearError()
                      router.push("/forgot-password")
                    }}
                  >
                    <KeyRound className="w-4 h-4 mr-2" />
                    忘记密码？
                  </Button>
                ) : null}

                {/* 关闭按钮 */}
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

        {/* Login Card */}
        <Card>
          <CardContent className="pt-6">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-full mb-6">
                <TabsTrigger value="password" className="flex-1">
                  密码登录
                </TabsTrigger>
                <TabsTrigger value="sms" className="flex-1">
                  验证码登录
                </TabsTrigger>
              </TabsList>

              <TabsContent value="password">
                <form onSubmit={handlePasswordLogin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <span className="text-error">*</span> 手机号
                    </label>
                    <Input
                      placeholder="请输入手机号"
                      icon={<Phone className="w-4 h-4" />}
                      value={passwordForm.phone}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, phone: e.target.value })
                      }
                      type="tel"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <span className="text-error">*</span> 密码
                    </label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="请输入密码"
                        icon={<Lock className="w-4 h-4" />}
                        value={passwordForm.password}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, password: e.target.value })
                        }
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

                  <Button type="submit" className="w-full" loading={isLoading}>
                    登 录
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="sms">
                <form onSubmit={handleSmsLogin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <span className="text-error">*</span> 手机号
                    </label>
                    <Input
                      placeholder="请输入手机号"
                      icon={<Phone className="w-4 h-4" />}
                      value={smsForm.phone}
                      onChange={(e) =>
                        setSmsForm({ ...smsForm, phone: e.target.value })
                      }
                      type="tel"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">
                      <span className="text-error">*</span> 验证码
                    </label>
                    <div className="flex gap-3">
                      <Input
                        placeholder="请输入验证码"
                        value={smsForm.code}
                        onChange={(e) =>
                          setSmsForm({ ...smsForm, code: e.target.value })
                        }
                        className="flex-1"
                        type="text"
                        inputMode="numeric"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleSendCode}
                        disabled={countdown > 0 || !smsForm.phone || isLoading}
                      >
                        {countdown > 0 ? `${countdown}s` : "获取验证码"}
                      </Button>
                    </div>
                  </div>

                  <Button type="submit" className="w-full" loading={isLoading}>
                    登 录
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-6 text-center text-sm text-foreground-secondary">
              <p>
                还没有账户？{" "}
                <Link href="/register" className="text-primary-400 hover:text-primary-300">
                  立即注册
                </Link>
              </p>
              <p className="mt-2">
                <Link href="/forgot-password" className="hover:text-foreground">
                  忘记密码？
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Terms */}
        <p className="mt-6 text-center text-xs text-foreground-muted">
          <Link href="/terms" className="hover:text-foreground">
            用户协议
          </Link>
        </p>
      </div>
    </div>
  )
}
