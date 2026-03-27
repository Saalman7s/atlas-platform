'use client'

export function PasswordStrength({ password }: { password: string }) {
  const score = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /\d/.test(password),
  ].filter(Boolean).length

  const labels = ['ضعیف', 'متوسط', 'قوی', 'بسیار قوی']
  const colors = ['bg-destructive', 'bg-warning', 'bg-info', 'bg-success']
  const index = Math.max(0, score - 1)

  return (
    <div className="space-y-2">
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div className={`h-full ${colors[index]}`} style={{ width: `${Math.max(score, 1) * 25}%` }} />
      </div>
      <p className="text-xs text-muted-foreground">قدرت رمز عبور: {labels[index]}</p>
    </div>
  )
}
