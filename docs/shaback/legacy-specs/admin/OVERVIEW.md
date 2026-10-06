# مستندات پنل مدیریت (Admin Panel)

## نمای کلی

پنل مدیریت شاباک یک رابط کاربری جامع برای مدیریت کاربران، محیط‌های کاری، و سایر منابع سیستم است. این پنل با استفاده از الگوی طراحی Metronic DataGrid پیاده‌سازی شده و تجربه کاربری یکپارچه و حرفه‌ای را ارائه می‌دهد.

## ساختار کلی

```
frontend/app/(protected)/admin/
├── workspaces/                    # مدیریت محیط‌های کاری
│   ├── content.tsx               # لیست محیط‌های کاری با DataGrid
│   └── [workspaceId]/            # جزئیات محیط کاری
│       ├── overview/             # نمای کلی
│       ├── members/              # مدیریت اعضا
│       ├── channels/             # مدیریت کانال‌ها
│       ├── posts/                # مدیریت پست‌ها
│       ├── teams/                # مدیریت تیم‌ها
│       └── components/           # کامپوننت‌های مشترک
└── users/                         # مدیریت کاربران (آینده)
```

## صفحات اصلی

### 1. لیست محیط‌های کاری (`/admin/workspaces`)

**ویژگی‌ها:**
- DataGrid کامل با قابلیت جستجو، مرتب‌سازی، و صفحه‌بندی
- انتخاب چندگانه ردیف‌ها (Row Selection)
- ستون‌های قابل تنظیم (Resizable Columns)
- منوی عملیات برای هر ردیف (DropdownMenu)
- نمایش آمار: تعداد اعضا، کانال‌ها، پست‌ها، تیم‌ها

**ستون‌ها:**
- چک‌باکس انتخاب (60px ثابت)
- نام محیط کاری
- نوع (شخصی/تیمی/سازمانی)
- مالک
- پلن اشتراک
- تعداد اعضا
- تعداد کانال‌ها
- تاریخ ایجاد
- عملیات (60px ثابت)

### 2. جزئیات محیط کاری (`/admin/workspaces/[workspaceId]`)

#### 2.1 نمای کلی (Overview)

**Layout دو ستونی:**

**ستون چپ (1/3 عرض):**
- کارت اطلاعات محیط کاری
  - نوع محیط کاری
  - توضیحات
  - تاریخ ایجاد
  - تاریخ به‌روزرسانی

- کارت اطلاعات مالک
  - نام کامل
  - شماره تلفن
  - ایمیل
  - آواتار

- کارت اطلاعات اشتراک
  - پلن فعلی
  - وضعیت (فعال/منقضی/لغو شده/آزمایشی)
  - تاریخ شروع
  - تاریخ پایان
  - منوی عملیات (⋮):
    - تغییر پلن
    - تمدید اشتراک

**ستون راست (2/3 عرض):**
- کارت‌های آمار (4 کارت در یک ردیف)
  - تعداد اعضا
  - تعداد کانال‌ها
  - تعداد پست‌ها
  - تعداد تیم‌ها

- کارت خلاصه اعضا (5 عضو اول)
- کارت خلاصه کانال‌ها (5 کانال اول)
- کارت خلاصه پست‌ها (5 پست اول)
- کارت خلاصه تیم‌ها (5 تیم اول با اعضا)

#### 2.2 تب اعضا (Members)

**ویژگی‌ها:**
- DataGrid کامل
- جستجو در نام، شماره، نقش
- مرتب‌سازی بر اساس تاریخ عضویت
- نمایش آواتار کاربر

**ستون‌ها:**
- چک‌باکس
- کاربر (آواتار + نام/شماره)
- نقش (owner/admin/member)
- تاریخ عضویت
- عملیات

#### 2.3 تب کانال‌ها (Channels)

**ویژگی‌ها:**
- DataGrid کامل
- جستجو در نام کانال
- Badge رنگی برای وضعیت

**ستون‌ها:**
- چک‌باکس
- نام کانال
- پلتفرم (Telegram/Instagram/...)
- وضعیت (فعال/غیرفعال)
- تاریخ اتصال
- عملیات

#### 2.4 تب پست‌ها (Posts)

**ویژگی‌ها:**
- DataGrid کامل
- جستجو در عنوان
- Badge رنگی برای وضعیت‌های مختلف

**ستون‌ها:**
- چک‌باکس
- عنوان پست
- وضعیت (پیش‌نویس/زمان‌بندی شده/منتشر شده)
- زمان‌بندی
- تاریخ انتشار
- تاریخ ایجاد
- عملیات

#### 2.5 تب تیم‌ها (Teams)

**ویژگی‌ها:**
- DataGrid کامل
- نمایش تعداد اعضای هر تیم
- جستجو در نام تیم

**ستون‌ها:**
- چک‌باکس
- نام تیم
- تعداد اعضا (Badge)
- تاریخ ایجاد
- عملیات

## الگوهای طراحی

### 1. DataGrid Pattern

تمام لیست‌ها از الگوی Metronic DataGrid استفاده می‌کنند:

```tsx
<DataGrid table={table} recordCount={data.length}>
  <Card>
    <CardHeader>
      <CardHeading>
        {/* Search Input */}
      </CardHeading>
    </CardHeader>
    <CardTable>
      <ScrollArea>
        <DataGridTable />
      </ScrollArea>
    </CardTable>
    <CardFooter>
      <DataGridPagination />
    </CardFooter>
  </Card>
</DataGrid>
```

### 2. Column Definition

```tsx
const columns: ColumnDef<T>[] = [
  {
    id: 'select',
    header: () => <DataGridTableRowSelectAll />,
    cell: ({ row }) => <DataGridTableRowSelect row={row} />,
    size: 60,
    enableResizing: false,
  },
  // ... other columns
  {
    id: 'actions',
    cell: ({ row }) => (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button mode="icon" variant="ghost">
            <MoreVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {/* Menu items */}
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    size: 60,
    enableResizing: false,
  },
];
```

### 3. Card with Actions Menu

```tsx
<Card>
  <CardHeader>
    <CardTitle>عنوان</CardTitle>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon">
          <EllipsisVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>
          <Icon className="size-4" />
          <span>عملیات</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </CardHeader>
  <CardContent>
    {/* Content */}
  </CardContent>
</Card>
```

## API Endpoints

### Backend (`/api/v1/admin/`)

#### Workspaces

- `GET /workspaces` - لیست محیط‌های کاری با آمار
- `GET /workspaces/{workspace_id}` - جزئیات محیط کاری
- `GET /workspaces/{workspace_id}/members` - لیست اعضا
- `GET /workspaces/{workspace_id}/channels` - لیست کانال‌ها
- `GET /workspaces/{workspace_id}/posts` - لیست پست‌ها
- `GET /workspaces/{workspace_id}/teams` - لیست تیم‌ها با اعضا

#### Response Examples

**Workspace List:**
```json
{
  "items": [
    {
      "id": "uuid",
      "name": "نام محیط کاری",
      "slug": "workspace-slug",
      "type": "team",
      "owner_name": "نام مالک",
      "owner_phone": "09123456789",
      "plan_name": "حرفه‌ای",
      "members_count": 5,
      "channels_count": 3,
      "posts_count": 120,
      "teams_count": 2,
      "created_at": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 100,
  "page": 1,
  "size": 10
}
```

**Workspace Detail:**
```json
{
  "id": "uuid",
  "name": "نام محیط کاری",
  "slug": "workspace-slug",
  "type": "team",
  "description": "توضیحات",
  "logo_url": "https://...",
  "owner": {
    "id": "uuid",
    "phone": "09123456789",
    "full_name": "نام کامل",
    "email": "email@example.com",
    "avatar_url": "https://..."
  },
  "subscription": {
    "id": "uuid",
    "plan": {
      "id": "uuid",
      "name": "حرفه‌ای",
      "slug": "pro"
    },
    "status": "ACTIVE",
    "started_at": "2024-01-01T00:00:00Z",
    "expires_at": "2025-01-01T00:00:00Z"
  },
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-01T00:00:00Z"
}
```

**Teams with Members:**
```json
[
  {
    "id": "uuid",
    "name": "نام تیم",
    "created_at": "2024-01-01T00:00:00Z",
    "members": [
      {
        "id": "uuid",
        "user_id": "uuid",
        "user_phone": "09123456789",
        "user_name": "نام کاربر",
        "user_avatar_url": "https://...",
        "joined_at": "2024-01-01T00:00:00Z"
      }
    ]
  }
]
```

## مسائل حل شده

### 1. Enum Case Sensitivity

**مشکل:** دیتابیس از UPPERCASE برای enum‌ها استفاده می‌کند اما کد Python از lowercase استفاده می‌کرد.

**راه‌حل:**
- `SubscriptionStatus`: تغییر به UPPERCASE (`ACTIVE`, `EXPIRED`, `CANCELLED`, `TRIAL`)
- `ChannelStatus`: باقی ماند lowercase (`active`, `disconnected`, `error`)

### 2. Channel Model Attributes

**مشکل:** کد از `ch.name` استفاده می‌کرد اما مدل `channel_name` دارد.

**راه‌حل:** تغییر به `ch.channel_name` در endpoint

### 3. Team Members Join

**مشکل:** جدول `team_members` از `workspace_member_id` استفاده می‌کند نه `user_id`.

**راه‌حل:** JOIN به `workspace_members` و سپس به `users`:
```sql
FROM team_members tm
JOIN workspace_members wm ON wm.id = tm.workspace_member_id
JOIN users u ON u.id = wm.user_id
```

### 4. تاریخ‌های فارسی

**مشکل:** تاریخ‌ها به صورت انگلیسی نمایش داده می‌شدند.

**راه‌حل:** تغییر `formatDate` از `en-US` به `fa-IR`:
```typescript
date.toLocaleDateString('fa-IR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})
```

## بهترین شیوه‌ها (Best Practices)

### 1. Component Structure

- هر تب یک فایل `content.tsx` جداگانه دارد
- کامپوننت‌های مشترک در پوشه `components/` قرار دارند
- از barrel exports (`index.ts`) برای import آسان‌تر استفاده می‌شود

### 2. State Management

- استفاده از React hooks (`useState`, `useEffect`, `useCallback`, `useMemo`)
- Fetch data در `useEffect` با dependency array
- Memoization برای محاسبات سنگین (filtered data)

### 3. TypeScript

- تعریف interface‌های واضح برای props و data
- استفاده از generic types برای DataGrid
- Type safety در تمام جا

### 4. Styling

- استفاده از Tailwind CSS classes
- پیروی از design system Metronic
- Responsive design با breakpoints

### 5. Performance

- Pagination برای لیست‌های بزرگ
- Lazy loading برای تب‌ها
- Debounce برای search input (در آینده)

## توسعه آینده

### فاز 1: عملیات CRUD
- [ ] ویرایش محیط کاری
- [ ] حذف محیط کاری
- [ ] تغییر پلن اشتراک (API integration)
- [ ] تمدید اشتراک (API integration)

### فاز 2: مدیریت اعضا
- [ ] افزودن عضو
- [ ] حذف عضو
- [ ] تغییر نقش عضو
- [ ] عملیات گروهی (bulk actions)

### فاز 3: مدیریت کانال‌ها
- [ ] قطع اتصال کانال
- [ ] مشاهده جزئیات کانال
- [ ] تنظیمات کانال

### فاز 4: مدیریت پست‌ها
- [ ] مشاهده جزئیات پست
- [ ] ویرایش پست
- [ ] حذف پست
- [ ] تغییر وضعیت پست

### فاز 5: مدیریت تیم‌ها
- [ ] ایجاد تیم جدید
- [ ] ویرایش تیم
- [ ] حذف تیم
- [ ] مدیریت اعضای تیم

### فاز 6: مدیریت کاربران
- [ ] لیست کاربران
- [ ] جزئیات کاربر
- [ ] فعال/غیرفعال کردن کاربر
- [ ] تغییر نقش کاربر (admin/user)

### فاز 7: گزارش‌گیری
- [ ] آمار کلی سیستم
- [ ] نمودارها و چارت‌ها
- [ ] Export به Excel/CSV
- [ ] فیلترهای پیشرفته

## مراجع

- [Metronic React Demos](https://preview.keenthemes.com/metronic/tailwind/react/demo1/)
- [TanStack Table Documentation](https://tanstack.com/table/latest)
- [shadcn/ui Components](https://ui.shadcn.com/)
- [Tailwind CSS](https://tailwindcss.com/)

---

**آخرین به‌روزرسانی:** 21 اردیبهشت 1404  
**نسخه:** 1.0.0  
**نویسنده:** تیم توسعه شاباک
