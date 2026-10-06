# بازسازی صفحات Account طبق Metronic

> تاریخ: 1404/02/12 (2025-05-01)

## خلاصه تغییرات

صفحات account به طور کامل طبق ساختار Metronic بازسازی شدند تا یکپارچگی و سازگاری بهتری داشته باشند.

---

## 1. ساختار Menu (Nested Structure)

### قبل
```typescript
{
  title: 'حساب کاربری',
  children: [
    { title: 'پروفایل', path: '/account/home/profile' },
    { title: 'ظاهر', path: '/account/appearance' },
    { title: 'امنیت', path: '/account/security/overview' },
    { title: 'مدیریت دستگاه‌ها', path: '/account/security/device-management' },
    // ... لیست صاف
  ]
}
```

### بعد (طبق Metronic)
```typescript
{
  title: 'حساب کاربری',
  children: [
    {
      title: 'حساب',
      children: [
        { title: 'پروفایل', path: '/account/home/profile' },
        { title: 'ویرایش پروفایل', path: '/account/home/edit-profile' },
      ],
    },
    {
      title: 'امنیت',
      children: [
        { title: 'نمای کلی امنیت', path: '/account/security/overview' },
        { title: 'مدیریت دستگاه‌ها', path: '/account/security/device-management' },
        { title: 'بک‌آپ و بازیابی', path: '/account/security/backup-and-recovery' },
        { title: 'لاگ امنیتی', path: '/account/security/security-log' },
      ],
    },
    { title: 'اعلان‌ها', path: '/account/notifications' },
    {
      title: 'بیشتر',
      collapse: true,
      children: [
        { title: 'ظاهر', path: '/account/appearance' },
        { title: 'معرفی دوستان', path: '/account/referral' },
        { title: 'اتصالات', path: '/account/connections' },
        { title: 'تاریخچه فعالیت', path: '/account/activity' },
      ],
    },
  ],
}
```

---

## 2. Layout مشترک با UserHero

### ایجاد `frontend/app/(protected)/account/layout.tsx`

```typescript
export default function AccountLayout({ children }: AccountLayoutProps) {
  return (
    <Fragment>
      <UserHero
        name={displayName}
        image={avatarImage}
        info={[...]}
      />
      <PageNavbar />
      {children}
    </Fragment>
  );
}
```

### مزایا
- ✅ UserHero در تمام صفحات account نمایش داده می‌شود
- ✅ PageNavbar به صورت خودکار در همه صفحات اضافه می‌شود
- ✅ کد تکراری حذف شد
- ✅ سازگاری کامل با Metronic

---

## 3. حذف AccountShell

### قبل
```typescript
// profile/page.tsx
export default function AccountProfilePage() {
  return (
    <AccountShell>
      <ProfileDefaultContent />
    </AccountShell>
  );
}
```

### بعد
```typescript
// profile/page.tsx
export default function AccountProfilePage() {
  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="پروفایل کاربری" />
          </ToolbarHeading>
        </Toolbar>
        <ProfileDefaultContent />
      </Container>
    </Fragment>
  );
}
```

**توضیح:** Layout مشترک، UserHero و PageNavbar را اضافه می‌کند.

---

## 4. رفع مشکلات DataGrid

### مشکل
```
Error: useDataGrid must be used within a DataGridProvider
```

### علت
DataGrid باید wrapper کل Card باشد، نه داخل CardTable.

### قبل (اشتباه)
```typescript
<Card>
  <CardHeader>...</CardHeader>
  <CardTable>
    <DataGrid table={table} recordCount={data.length}>
      <DataGridTable />
    </DataGrid>
  </CardTable>
  <CardFooter>
    <DataGridPagination /> {/* خطا: خارج از DataGrid */}
  </CardFooter>
</Card>
```

### بعد (درست - طبق Metronic)
```typescript
<DataGrid table={table} recordCount={data.length}>
  <Card>
    <DataGridToolbar />
    <CardTable>
      <ScrollArea>
        <DataGridTable />
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </CardTable>
    <CardFooter>
      <DataGridPagination /> {/* درست: داخل DataGrid */}
    </CardFooter>
  </Card>
</DataGrid>
```

### صفحات اصلاح شده
- ✅ `account/security/device-management/components/device.tsx`
- ✅ `account/security/security-log/components/security-log.tsx`

---

## 5. انتقال صورتحساب به Workspace

صفحات billing از account به workspace منتقل شدند:
- ❌ حذف از menu account
- ✅ نگهداری در workspace/billing
- ✅ navbar آن‌ها WorkspacePageNavbar است

---

## 6. فایل‌های تغییر یافته

### ایجاد شده
```
frontend/app/(protected)/account/layout.tsx
```

### به‌روزرسانی شده
```
frontend/config/menu.config.tsx
frontend/app/(protected)/account/home/profile/page.tsx
frontend/app/(protected)/account/home/edit-profile/page.tsx
frontend/app/(protected)/account/appearance/page.tsx
frontend/app/(protected)/account/notifications/page.tsx
frontend/app/(protected)/account/security/overview/page.tsx
frontend/app/(protected)/account/security/device-management/page.tsx
frontend/app/(protected)/account/security/device-management/components/device.tsx
frontend/app/(protected)/account/security/security-log/page.tsx
frontend/app/(protected)/account/security/security-log/components/security-log.tsx
frontend/app/(protected)/account/security/backup-and-recovery/page.tsx
frontend/app/(protected)/account/referral/page.tsx
frontend/app/(protected)/account/connections/page.tsx
frontend/app/(protected)/account/activity/page.tsx
```

### حذف شده
- هیچ فایلی حذف نشد (AccountShell نگه داشته شد برای سازگاری با آینده)

---

## 7. نتیجه نهایی

### ✅ مزایا
1. **سازگاری کامل با Metronic** - ساختار دقیقاً مطابق template
2. **UserHero در همه صفحات** - تجربه کاربری یکپارچه
3. **Navbar یکپارچه** - منوی nested با دسته‌بندی منطقی
4. **کد تمیزتر** - حذف تکرار و استفاده از layout مشترک
5. **رفع باگ‌های DataGrid** - ساختار صحیح طبق Metronic
6. **TypeScript بدون خطا** - تمام تغییرات تست شده

### 📊 آمار
- **صفحات به‌روزرسانی شده:** 14
- **فایل‌های ایجاد شده:** 1
- **خطاهای رفع شده:** 2 (DataGrid errors)
- **بهبود UX:** UserHero + Navbar در همه صفحات

---

**تاریخ تکمیل:** 1404/02/12 (2025-05-01)
**وضعیت:** ✅ تکمیل شده و تست شده
