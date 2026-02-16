"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, Shield, Smartphone, Key, Bell } from "lucide-react"
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui"

export default function AuthSettingsPage() {
  const router = useRouter()
  const [changingPassword, setChangingPassword] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  })

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: Call API to change password
    console.log("Changing password:", passwordForm)
    setChangingPassword(false)
    setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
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
                <p className="text-sm text-foreground-muted">已绑定 +86 138****8888</p>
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
            <Button variant="outline" size="sm" onClick={() => setChangingPassword(!changingPassword)}>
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
              <div>
                <label className="block text-sm font-medium mb-2">当前密码</label>
                <Input
                  type="password"
                  placeholder="请输入当前密码"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">新密码</label>
                <Input
                  type="password"
                  placeholder="请输入新密码"
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">确认新密码</label>
                <Input
                  type="password"
                  placeholder="请再次输入新密码"
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                />
              </div>
              <Button type="submit" className="w-full">
                确认修改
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
