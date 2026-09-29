# Workspace Access Control

این پوشه شامل کامپوننت‌های مربوط به کنترل دسترسی صفحات workspace بر اساس نوع محیط کاری است.

## WorkspaceAccessGuard

کامپوننت Guard که دسترسی به صفحات workspace را بر اساس نوع محیط کاری محدود می‌کند.

### قوانین دسترسی

- **Personal workspace**: نمی‌تواند به `/workspace/members` یا `/workspace/teams` دسترسی داشته باشد
- **Team workspace**: می‌تواند به `/workspace/members` دسترسی داشته باشد اما نه `/workspace/teams`
- **Organization workspace**: می‌تواند به هر دو `/workspace/members` و `/workspace/teams` دسترسی داشته باشد

### استفاده

```tsx
import { WorkspaceAccessGuard } from '@/components/workspace/workspace-access-guard';

export default function MyPage() {
  return (
    <WorkspaceAccessGuard requiredTypes={['team', 'organization']}>
      {/* محتوای صفحه */}
    </WorkspaceAccessGuard>
  );
}
```

### Props

- `children`: محتوای صفحه که باید محافظت شود
- `requiredTypes`: آرایه‌ای از انواع workspace که مجاز به دسترسی هستند
- `redirectTo`: مسیر redirect در صورت عدم دسترسی (پیش‌فرض: `/workspace/all`)

### رفتار

1. اگر محیط کاری فعالی وجود نداشته باشد، کاربر به صفحه لیست workspace ها هدایت می‌شود
2. اگر نوع محیط کاری فعال در لیست `requiredTypes` نباشد:
   - یک toast با پیام هشدار نمایش داده می‌شود
   - دکمه "ارتقای محیط کاری" برای هدایت به صفحه ویرایش نمایش داده می‌شود
   - کاربر به صفحه `redirectTo` هدایت می‌شود
3. در غیر این صورت، محتوای صفحه نمایش داده می‌شود

## پیاده‌سازی در صفحات

### /workspace/members

```tsx
<WorkspaceAccessGuard requiredTypes={['team', 'organization']}>
  {/* محتوای صفحه اعضا */}
</WorkspaceAccessGuard>
```

### /workspace/teams

```tsx
<WorkspaceAccessGuard requiredTypes={['organization']}>
  {/* محتوای صفحه تیم‌ها */}
</WorkspaceAccessGuard>
```

## کنترل دسترسی در Navbar

در کامپوننت `navbar-menu.tsx`، آیتم‌های منو که `requiresWorkspaceType` دارند:

1. اگر کاربر دسترسی نداشته باشد، آیکون قفل نمایش داده می‌شود
2. کلیک روی آیتم، toast هشدار نمایش می‌دهد
3. navigation به صفحه مسدود می‌شود

## کنترل دسترسی در Sidebar

در کامپوننت `sidebar-menu.tsx`، منطق مشابهی برای فیلتر کردن و قفل کردن آیتم‌های منو اعمال شده است.
