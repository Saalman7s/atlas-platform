# Account Navbar — راهنمای پیاده‌سازی

> تاریخ: 1404/02/15 (2025-05-04)
> مرجع: Metronic Template Structure

---

## 📋 خلاصه تغییرات

### مشکلات قبلی
1. ❌ Navbar در صفحات account نمایش داده نمی‌شد
2. ❌ ساختار منو nested بود و پیچیده
3. ❌ دکمه "ویرایش پروفایل" در منو بود به جای navbar
4. ❌ "معرفی دوستان" در بخش "بیشتر" قرار داشت

### راه‌حل‌های پیاده‌سازی شده
1. ✅ اضافه شدن Container دور Navbar در PageNavbar
2. ✅ ساده‌سازی ساختار منو (حذف گروه "حساب")
3. ✅ اضافه شدن دکمه "ویرایش پروفایل" در انتهای navbar
4. ✅ انتقال "معرفی دوستان" به قبل از "اعلان‌ها"

---

## 🏗️ ساختار Layout

### قبل از تغییرات
```tsx
// layout.tsx
<Fragment>
  <UserHero />
  <PageNavbar />  // ❌ Navbar نمایش داده نمی‌شد
  {children}
</Fragment>
```

### بعد از تغییرات
```tsx
// layout.tsx
<Fragment>
  <UserHero />
  <PageNavbar />  // ✅ با Container دور Navbar
  {children}
</Fragment>

// page-navbar.tsx
<Container>
  <Navbar>
    <NavbarMenu items={accountMenuConfig} />
    <NavbarActions>
      <Button>ویرایش پروفایل</Button>
    </NavbarActions>
  </Navbar>
</Container>
```

---

## 📂 ساختار منوی Account

### قبل از تغییرات
```typescript
{
  title: 'حساب کاربری',
  children: [
    {
      title: 'حساب',  // ❌ گروه اضافی
      children: [
        { title: 'پروفایل', path: '/account/home/profile' },
        { title: 'ویرایش پروفایل', path: '/account/home/edit-profile' },
      ],
    },
    {
      title: 'امنیت',
      children: [...]
    },
    { title: 'اعلان‌ها', path: '/account/notifications' },
    {
      title: 'بیشتر',
      children: [
        { title: 'ظاهر', path: '/account/appearance' },
        { title: 'معرفی دوستان', path: '/account/referral' },  // ❌ در بخش بیشتر
        { title: 'اتصالات', path: '/account/connections' },
        { title: 'تاریخچه فعالیت', path: '/account/activity' },
      ],
    },
  ],
}
```

### بعد از تغییرات
```typescript
{
  title: 'حساب کاربری',
  children: [
    { title: 'پروفایل', path: '/account/home/profile' },  // ✅ مستقیم
    {
      title: 'امنیت',
      children: [
        { title: 'نمای کلی امنیت', path: '/account/security/overview' },
        { title: 'مدیریت دستگاه‌ها', path: '/account/security/device-management' },
        { title: 'بک‌آپ و بازیابی', path: '/account/security/backup-and-recovery' },
        { title: 'لاگ امنیتی', path: '/account/security/security-log' },
      ],
    },
    { title: 'معرفی دوستان', path: '/account/referral' },  // ✅ قبل از اعلان‌ها
    { title: 'اعلان‌ها', path: '/account/notifications' },
    {
      title: 'بیشتر',
      collapse: true,
      children: [
        { title: 'ظاهر', path: '/account/appearance' },
        { title: 'اتصالات', path: '/account/connections' },
        { title: 'تاریخچه فعالیت', path: '/account/activity' },
      ],
    },
  ],
}
```

---

## 🎨 ساختار Navbar طبق Metronic

### الگوی صحیح
```tsx
<Container>
  <Navbar>
    <NavbarMenu items={menuItems} />
    <NavbarActions>
      <Button>Action 1</Button>
      <Button>Action 2</Button>
    </NavbarActions>
  </Navbar>
</Container>
```

### نکات مهم
1. ✅ Container باید دور Navbar باشه (نه دور NavbarMenu)
2. ✅ NavbarMenu و NavbarActions هر دو مستقیم زیر Navbar
3. ✅ Navbar از `justify-between` استفاده می‌کنه
4. ✅ NavbarActions با `grow lg:grow-0` فضا را مدیریت می‌کنه

---

## 📝 فایل‌های تغییر یافته

### 1. frontend/app/(protected)/account/layout.tsx
```tsx
// تغییری نداشت - فقط UserHero و PageNavbar را render می‌کنه
export default function AccountLayout({ children }: AccountLayoutProps) {
  return (
    <Fragment>
      <UserHero {...} />
      <PageNavbar />
      {children}
    </Fragment>
  );
}
```

### 2. frontend/app/(protected)/account/page-navbar.tsx
```tsx
// اضافه شدن Container و NavbarActions
const PageNavbar = () => {
  const accountMenu = MENU_SIDEBAR.find((item) => item.title === 'حساب کاربری');
  const accountMenuConfig = accountMenu?.children;

  if (accountMenuConfig && settings?.layout === 'main') {
    return (
      <Container>
        <Navbar>
          <NavbarMenu items={accountMenuConfig} />
          <NavbarActions>
            <Button asChild>
              <Link href="/account/home/edit-profile">ویرایش پروفایل</Link>
            </Button>
          </NavbarActions>
        </Navbar>
      </Container>
    );
  }
  
  return null;
};
```

### 3. frontend/config/menu.config.tsx
```tsx
// ساده‌سازی ساختار و جابجایی آیتم‌ها
{
  title: 'حساب کاربری',
  icon: UserCircle2,
  children: [
    { title: 'پروفایل', path: '/account/home/profile' },  // حذف گروه "حساب"
    { title: 'امنیت', children: [...] },
    { title: 'معرفی دوستان', path: '/account/referral' },  // جابجایی
    { title: 'اعلان‌ها', path: '/account/notifications' },
    { title: 'بیشتر', collapse: true, children: [...] },
  ],
}
```

---

## ✅ چک‌لیست تست

- [x] Navbar در تمام صفحات account نمایش داده می‌شود
- [x] دکمه "ویرایش پروفایل" در انتهای navbar قرار دارد
- [x] "معرفی دوستان" قبل از "اعلان‌ها" نمایش داده می‌شود
- [x] ساختار منو ساده و flat است
- [x] Navbar در موبایل wrap می‌شود
- [x] Navbar در دسکتاپ در یک خط قرار دارد
- [x] TypeScript بدون خطا کامپایل می‌شود

---

## 🔗 فایل‌های مرتبط

- `docs/TEMPLATE.md` — راهنمای استفاده از Metronic
- `docs/CHANGELOG.md` — تاریخچه تغییرات
- `docs/WORKSPACE_PAGES.md` — راهنمای صفحات Workspace
- `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/` — مرجع Metronic

---

**تاریخ ایجاد:** 1404/02/15
**آخرین به‌روزرسانی:** 1404/02/15
