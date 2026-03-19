'use client';

export function Header() {
  return (
    <header className="h-16 border-b flex items-center justify-between px-6 bg-background">
      <div className="text-sm text-muted-foreground">سامانه مدیریت اعتبارات</div>
      <div className="flex items-center gap-4">
        <span className="text-sm">کاربر</span>
      </div>
    </header>
  );
}
