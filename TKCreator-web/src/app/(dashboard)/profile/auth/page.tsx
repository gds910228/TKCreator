"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, Shield, Smartphone, Key, Bell, CheckCircle } from "lucide-react"
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui"
import { authApi } from "@/lib/api"
import { useAuthStore } from "@/lib/store"

export default function AuthSettingsPage() {
  const router = useRouter()
  const { user } = useAuthStore()
  const [changingPassword, setChangingPassword] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState("")

  // 密码验证规则
  const validatePassword = (password: string): string | null => {
    if (password.length < 6) {
      return "密码长度不能少于6位"
    }
    const hasLetter = /[a-zA-Z]/.test(password)
    const hasNumber = /[0-9]/.test(password)
    if (!hasLetter || !hasNumber) {
      return "密码必须包含字母和数字"
    }
    return null
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setSuccessMessage("")

    // 验证当前密码
    if (!passwordForm.currentPassword) {
      setErrors({ currentPassword: "请输入当前密码" })
      return
    }

    // 验证新密码
    const passwordError = validatePassword(passwordForm.newPassword)
    if (passwordError) {
      setErrors({ newPassword: passwordError })
      return
    }

    // 验证确认密码
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setErrors({ confirmPassword: "两次输入的密码不一致" })
      return
    }

    setIsSubmitting(true)

    try {
      const requestData = {
        current_password: passwordForm.currentPassword,
        new_password: passwordForm.newPassword,
      }
      console.log('[Frontend] Sending change password request:', {
        ...requestData,
        current_password: '***',
        new_password: requestData.new_password.length + ' chars'
      })

      const response = await authApi.changePassword(requestData)

      console.log('[Frontend] Change password response:', response)
      setSuccessMessage("密码修改成功！")

      // 清空表单
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      })

      // 2秒后关闭表单
      setTimeout(() => {
        setChangingPassword(false)
        setSuccessMessage("")
      }, 2000)

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "修改密码失败，请稍后重试"
      setErrors({ submit: message })
    } finally {
      setIsSubmitting(false)
    }
  }

  // 格式化手机号显示
  const formatPhone = (phone: string) => {
    if (!phone) return ""
    if (phone.startsWith("+")) {
      return `${phone.slice(0, 3)} ${phone.slice(3, 7)}****${phone.slice(-4)}`
    }
    return `+86 ${phone.slice(0, 3)}****${phone.slice(-4)}`
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ChevronLeft className="w-4 h-4 mr-2" />
          返回
        </Button>
        <div>
          <h1 className="text-2xl font-bold">账号与安全</h1>
          <p className="text-foreground-secondary">管理您的账号安全设置</p>
        </div>
      </div>

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            安全设置
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-surface">
            <div className="flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-foreground-muted" />
              <div>
                <p className="font-medium">绑定手机</p>
                <p className="text-sm text-foreground-muted">
                  已绑定 {user ? formatPhone(user.phone) : "+86 138****8888"}
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm">修改</Button>
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-surface">
            <div className="flex items-center gap-3">
              <Key className="w-5 h-5 text-foreground-muted" />
              <div>
                <p className="font-medium">登录密码</p>
                <p className="text-sm text-foreground-muted">已设置</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setChangingPassword(!changingPassword)
                setErrors({})
                setSuccessMessage("")
              }}
            >
              {changingPassword ? "取消" : "修改"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Change Password Form */}
      {changingPassword && (
        <Card>
          <CardHeader>
            <CardTitle>修改密码</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              {/* 成功提示 */}
              {successMessage && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 text-green-700 mb-4">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm">{successMessage}</span>
                </div>
              )}

              {/* 错误提示 */}
              {errors.submit && (
                <div className="p-3 rounded-lg bg-red-50 text-red-700 mb-4 text-sm">
                  {errors.submit}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-2">当前密码</label>
                <Input
                  type="password"
                  placeholder="请输入当前密码"
                  value={passwordForm.currentPassword}
                  onChange={(e) => {
                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                    if (errors.currentPassword) setErrors({ ...errors, currentPassword: "" })
                  }}
                  className={errors.currentPassword ? "border-red-500" : ""}
                />
                {errors.currentPassword && (
                  <p className="text-xs text-red-500 mt-1">{errors.currentPassword}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">新密码</label>
                <Input
                  type="password"
                  placeholder="请输入新密码（6位以上，包含字母和数字）"
                  value={passwordForm.newPassword}
                  onChange={(e) => {
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                    if (errors.newPassword) setErrors({ ...errors, newPassword: "" })
                  }}
                  className={errors.newPassword ? "border-red-500" : ""}
                />
                {errors.newPassword && (
                  <p className="text-xs text-red-500 mt-1">{errors.newPassword}</p>
                )}
                <p className="text-xs text-foreground-muted mt-1">
                  密码要求：6位以上，包含字母和数字
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">确认新密码</label>
                <Input
                  type="password"
                  placeholder="请再次输入新密码"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => {
                    setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                    if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: "" })
                  }}
                  className={errors.confirmPassword ? "border-red-500" : ""}
                />
                {errors.confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "提交中..." : "确认修改"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            通知设置
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-surface">
            <div>
              <p className="font-medium">任务完成通知</p>
              <p className="text-sm text-foreground-muted">视频生成完成后通知</p>
            </div>
            <input type="checkbox" defaultChecked className="toggle" />
          </div>
          <div className="flex items-center justify-between p-4 rounded-lg bg-surface">
            <div>
              <p className="font-medium">积分变动通知</p>
              <p className="text-sm text-foreground-muted">积分收支时通知</p>
            </div>
            <input type="checkbox" defaultChecked className="toggle" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
