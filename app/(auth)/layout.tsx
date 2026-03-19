export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen bg-muted/40 flex flex-col items-center justify-center p-4"
      dir="rtl"
    >
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary mb-3">
            <span className="text-primary-foreground font-bold text-lg">ا</span>
          </div>
          <h1 className="text-2xl font-bold text-foreground">اعتبار</h1>
          <p className="text-muted-foreground text-sm mt-1">سامانه مدیریت اعتبارات</p>
        </div>
        {children}
      </div>
      <footer className="mt-6 text-center text-xs text-muted-foreground">
        سامانه مدیریت اعتبارات &copy; ۱۴۰۴
      </footer>
    </div>
  )
}
