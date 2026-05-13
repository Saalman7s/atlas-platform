# راهنمای Authorization در API های اعتبار

این سند نحوه پیاده‌سازی صحیح authorization در API route های اپلیکیشن اعتبار را توضیح می‌دهد.

## نقش‌های کاربری

```typescript
enum Role {
  SUPER_ADMIN  // دسترسی به همه سازمان‌ها
  ADMIN        // دسترسی به سازمان خودش
  OPERATOR     // دسترسی محدود به سازمان خودش
  USER         // دسترسی خواندن به سازمان خودش
}
```

## ساختار دیتابیس

- **SUPER_ADMIN**: `organizationId` در دیتابیس `null` است (دسترسی به همه)
- **سایر نقش‌ها**: `organizationId` در دیتابیس مقدار دارد

## نحوه دریافت organizationId

### 1. برای SUPER_ADMIN

SUPER_ADMIN سازمان فعال را از **organization switcher** در header انتخاب می‌کند. این مقدار در:
- Session ذخیره می‌شود: `session.user.organizationId`
- از طریق هدر HTTP ارسال می‌شود: `x-organization-id`

### 2. برای سایر نقش‌ها

سازمان از رکورد user در دیتابیس خوانده می‌شود: `user.organizationId`

## الگوی استاندارد API Route

### الگوی کامل (با چک دسترسی)

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    // 1. چک احراز هویت
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    // 2. دریافت اطلاعات کاربر از دیتابیس
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, organizationId: true },
    })

    // 3. چک نقش کاربر
    if (!user || !['SUPER_ADMIN', 'ADMIN', 'OPERATOR'].includes(user.role)) {
      return NextResponse.json(
        { error: 'شما دسترسی لازم برای این عملیات را ندارید' },
        { status: 403 }
      )
    }

    // 4. دریافت organizationId
    let organizationId: string | null = null
    
    if (user.role === 'SUPER_ADMIN') {
      // برای SUPER_ADMIN از هدر می‌خوانیم
      organizationId = req.headers.get('x-organization-id')
      if (!organizationId) {
        return NextResponse.json(
          { error: 'لطفاً سازمان را انتخاب کنید' },
          { status: 400 }
        )
      }
    } else {
      // برای سایر نقش‌ها از user record
      organizationId = user.organizationId
      if (!organizationId) {
        return NextResponse.json(
          { error: 'سازمان یافت نشد' },
          { status: 400 }
        )
      }
    }

    // 5. اطمینان از وجود سازمان (اختیاری اما توصیه می‌شود)
    const orgExists = await db.organization.findUnique({
      where: { id: organizationId },
    })
    
    if (!orgExists) {
      return NextResponse.json(
        { error: 'سازمان یافت نشد' },
        { status: 400 }
      )
    }

    // 6. انجام عملیات با organizationId
    const result = await db.someModel.create({
      data: {
        organizationId,
        // ... سایر فیلدها
      },
    })

    return NextResponse.json({ success: true, data: result })
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: error.message || 'خطای سرور' },
      { status: 500 }
    )
  }
}
```

### الگوی ساده (با استفاده از helper ها)

```typescript
import { requireSession, getOrgFilter, jsonError } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  
  // برای SUPER_ADMIN: null (می‌تواند همه را ببیند)
  // برای سایرین: organizationId آن‌ها
  const organizationId = getOrgFilter(user)

  const items = await db.personnel.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      deletedAt: null,
    },
  })

  return NextResponse.json({ success: true, data: items })
}
```

## الگوی Frontend (ارسال هدر)

```typescript
'use client'

import { useSession } from 'next-auth/react'

export default function MyComponent() {
  const { data: session } = useSession()

  const handleSubmit = async () => {
    const headers: HeadersInit = {}
    
    // اضافه کردن organizationId به هدر (برای SUPER_ADMIN)
    if (session?.user?.organizationId) {
      headers['x-organization-id'] = session.user.organizationId
    }

    const res = await fetch('/api/some-endpoint', {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    })

    // ...
  }
}
```

## Helper Functions در `/lib/api-helpers.ts`

### `requireSession()`
بازگرداندن user از session یا null

```typescript
const user = await requireSession()
if (!user) return jsonError('دسترسی غیرمجاز', 401)
```

### `getOrgFilter(user)`
برای query هایی که SUPER_ADMIN باید همه را ببیند:
- SUPER_ADMIN → `null` (بدون فیلتر)
- سایرین → `organizationId`

```typescript
const organizationId = getOrgFilter(user)
const where = {
  ...(organizationId ? { organizationId } : {}),
  // سایر شرایط
}
```

### `requireOrganizationId(user)`
برای عملیاتی که حتماً به organizationId نیاز دارد:
- همه نقش‌ها → `organizationId` یا `null`

```typescript
const organizationId = requireOrganizationId(user)
if (!organizationId) {
  return jsonError('سازمان یافت نشد', 400)
}
```

## چک‌لیست پیاده‌سازی

- [ ] Session را چک کنید (`getServerSession`)
- [ ] User را از دیتابیس بخوانید (برای role و organizationId)
- [ ] نقش کاربر را بررسی کنید
- [ ] برای SUPER_ADMIN از هدر `x-organization-id` استفاده کنید
- [ ] برای سایر نقش‌ها از `user.organizationId` استفاده کنید
- [ ] وجود سازمان را چک کنید (اختیاری)
- [ ] در frontend هدر `x-organization-id` را ارسال کنید

## نکات مهم

1. **هرگز به session.user.organizationId برای SUPER_ADMIN اعتماد نکنید** - همیشه از هدر بخوانید
2. **برای سایر نقش‌ها از دیتابیس بخوانید** - نه از session
3. **همیشه وجود سازمان را چک کنید** - قبل از عملیات
4. **در frontend حتماً هدر را ارسال کنید** - برای SUPER_ADMIN
5. **از helper ها استفاده کنید** - برای کد تمیزتر

## مثال‌های واقعی

- ✅ خوب: `apps/etebar/app/api/personnel/bulk-import/route.ts`
- ✅ خوب: `apps/etebar/app/api/personnel/route.ts`
- ✅ خوب: `apps/etebar/app/dashboard/personnel/bulk-import/page.tsx`

## خطاهای رایج

### ❌ اشتباه: استفاده از session برای SUPER_ADMIN
```typescript
const organizationId = session.user.organizationId // ممکن است null باشد
```

### ✅ درست: استفاده از هدر برای SUPER_ADMIN
```typescript
const organizationId = user.role === 'SUPER_ADMIN'
  ? req.headers.get('x-organization-id')
  : user.organizationId
```

### ❌ اشتباه: فراموش کردن ارسال هدر در frontend
```typescript
fetch('/api/endpoint', { method: 'POST', body: data })
```

### ✅ درست: ارسال هدر در frontend
```typescript
const headers: HeadersInit = {}
if (session?.user?.organizationId) {
  headers['x-organization-id'] = session.user.organizationId
}
fetch('/api/endpoint', { method: 'POST', headers, body: data })
```
