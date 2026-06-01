# تست پرداخت انعطاف‌پذیر اقساط

## سناریوهای تست

### سناریو 1: پرداخت دقیق (Exact Payment)

**شرایط:**
- خرید 55M با 6 قسط
- قسط ماهیانه: 9M
- ماه اول: 10M (9M + 1M باقیمانده)

**تست:**
1. پرداخت ماه 1: 10M
   - انتظار: currentMonth = 2, carryOverAmount = 0, status = ACTIVE
2. پرداخت ماه 2: 9M
   - انتظار: currentMonth = 3, carryOverAmount = 0, status = ACTIVE

---

### سناریو 2: پرداخت کمتر (Underpayment)

**شرایط:**
- خرید 55M با 6 قسط
- قسط ماهیانه: 9M
- ماه اول: 10M

**تست:**
1. پرداخت ماه 1: 8M (کمتر از 10M)
   - انتظار: 
     - currentMonth = 2
     - carryOverAmount = +2M (مانده برای ماه بعد)
     - status = PARTIAL
     - paymentHistory[0].difference = +2M

2. پرداخت ماه 2: 11M (9M + 2M مانده)
   - انتظار:
     - currentMonth = 3
     - carryOverAmount = 0
     - status = ACTIVE

---

### سناریو 3: پرداخت بیشتر (Overpayment)

**شرایط:**
- خرید 55M با 6 قسط
- قسط ماهیانه: 9M
- ماه اول: 10M

**تست:**
1. پرداخت ماه 1: 15M (5M بیشتر از 10M)
   - محاسبات:
     - overpayment = 5M
     - remainingMonths = 5
     - perMonthReduction = floor(5M / 5 / 1M) * 1M = 1M
     - totalReduction = 1M * 5 = 5M
     - remainder = 5M - 5M = 0
     - carryOverAmount = -(1M + 0) = -1M
   
   - انتظار:
     - currentMonth = 2
     - carryOverAmount = -1M
     - status = ACTIVE
     - paymentHistory[0].difference = -5M

2. پرداخت ماه 2: 8M (9M - 1M)
   - انتظار:
     - currentMonth = 3
     - carryOverAmount = -1M (همچنان کسر می‌شود)
     - status = ACTIVE

---

## چک‌لیست تست

### UI
- [ ] فیلد input برای مبلغ پرداختی نمایش داده می‌شود
- [ ] مبلغ پیشنهادی (با carryOver) به درستی محاسبه می‌شود
- [ ] پیام carryOver (مثبت/منفی) نمایش داده می‌شود
- [ ] تاریخچه پرداخت‌ها در جدول نمایش داده می‌شود
- [ ] تاریخ‌ها به شمسی نمایش داده می‌شوند

### API
- [ ] currentMonth به درستی افزایش می‌یابد
- [ ] carryOverAmount در underpayment مثبت است
- [ ] carryOverAmount در overpayment منفی است
- [ ] paymentHistory به درستی ذخیره می‌شود
- [ ] status به PAID تغییر می‌کند وقتی currentMonth > installmentCount
