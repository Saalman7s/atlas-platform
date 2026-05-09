# فرایند خرید اعتباری (Credit Purchase Process)

## نمای کلی

این سند فرایند کامل خرید اعتباری پرسنل از فروشگاه‌های طرف قرارداد را شرح می‌دهد. این فرایند پس از تخصیص اعتبار ماهیانه (مستند در `01-TAKHSISE-ETEBAR.md`) آغاز می‌شود.

**پیش‌نیاز**: پرسنل باید دارای اعتبار ماهیانه تأییدشده (`Personnel.monthlyLimit > 0`) باشد.

---

## مفاهیم کلیدی

### 1. اعتبار کلی ماهیانه (Total Monthly Limit)
- مبلغی که توسط واحد مالی برای پرسنل تعیین می‌شود
- ذخیره در `Personnel.monthlyLimit`
- قابل تغییر از طریق ورود تجمیعی ماهیانه یا درخواست انفرادی

### 2. اعتبار باقیمانده ماهیانه (Available Monthly Credit)
- اعتبار قابل استفاده برای خرید جدید
- **فرمول محاسبه**:
  ```
  اعتبار باقیمانده = اعتبار کلی - مجموع اقساط ماهیانه فعال
  ```
- **مثال**:
  - اعتبار کلی: 5,000,000 تومان
  - قسط 1: 2,000,000 تومان × 6 ماه (ماه جاری: 3)
  - قسط 2: 1,000,000 تومان × 10 ماه (ماه جاری: 2)
  - اعتبار باقیمانده = 5,000,000 - (2,000,000 + 1,000,000) = **2,000,000 تومان**
  - پس از 6 ماه (قسط 1 تمام می‌شود):
    - اعتبار باقیمانده = 5,000,000 - 1,000,000 = **4,000,000 تومان**

### 3. محاسبه اقساط فعال
```typescript
// اقساط فعالی که هنوز تمام نشده‌اند
const activeInstallments = await db.installment.findMany({
  where: {
    personnelId: personnel.id,
    currentMonth: { lte: db.raw('installmentCount') }, // قسط تمام نشده
    status: { in: ['PENDING', 'ACTIVE'] }
  }
})

const monthlyDeduction = activeInstallments.reduce((sum, inst) => {
  return sum + inst.installmentValue
}, 0)

const availableCredit = personnel.monthlyLimit - monthlyDeduction
```

### 4. هزینه خدمات (Service Fee)
- درصدی از مبلغ خرید که به عنوان هزینه خدمات دریافت می‌شود
- تعیین در تنظیمات سیستم (مثلاً 2%)
- **محاسبه**: `serviceFee = totalAmount × serviceFeeRate`
- **نحوه پرداخت**: توسط پرسنل (اضافه به اقساط)

### 5. رُندسازی اقساط
- اقساط ماهیانه به 100,000 تومان (1,000,000 ریال) رُند می‌شوند
- روش: `FLOOR` (به سمت پایین)
- مبلغ کسری به **ماه اول** اضافه می‌شود
- **مثال**:
  ```
  مبلغ باقیمانده: 5,500,000 تومان
  تعداد اقساط: 6 ماه
  
  قسط استاندارد = FLOOR(5,500,000 / 6 / 100,000) × 100,000 = 900,000 تومان
  مبلغ ماه اول = 5,500,000 - (900,000 × 6) = 5,500,000 - 5,400,000 = 100,000 تومان
  
  نتیجه:
  - ماه 1: 900,000 + 100,000 = 1,000,000 تومان
  - ماه 2-6: 900,000 تومان
  ```

---

## ساختار داده‌ها

### PurchaseRequest Model (Updated)
```prisma
model PurchaseRequest {
  id                   String                @id @default(uuid())
  organizationId       String
  personnelId          String
  supplierId           String
  requestNote          String?               // توضیحات درخواست پرسنل
  
  // وضعیت و مراحل
  status               PurchaseRequestStatus @default(PENDING)
  
  // مرحله 1: تعیین شرایط توسط فروشگاه
  totalAmount          Decimal?              @db.Decimal(15, 0)
  downPayment          Decimal?              @default(0) @db.Decimal(15, 0)
  installmentCount     Int?
  installmentValue     Decimal?              @db.Decimal(15, 0)
  monthAmount          Decimal?              @default(0) @db.Decimal(15, 0)
  serviceFee           Decimal?              @default(0) @db.Decimal(15, 0)
  termsSetAt           DateTime?
  termsSetById         String?
  
  // مرحله 2: تأیید پرسنل
  personnelConfirmedAt DateTime?
  
  // مرحله 3: بارگزاری فاکتور و تکمیل
  invoiceNumber        String?
  invoiceDate          DateTime?
  invoiceFileUrl       String?               // آدرس فایل فاکتور
  completedAt          DateTime?
  completedById        String?
  
  // رد درخواست
  rejectionNote        String?
  rejectedAt           DateTime?
  rejectedById         String?
  
  createdById          String?
  createdAt            DateTime              @default(now())
  updatedAt            DateTime              @updatedAt

  // روابط
  organization         Organization          @relation(fields: [organizationId], references: [id])
  personnel            Personnel             @relation(fields: [personnelId], references: [id])
  supplier             Supplier              @relation(fields: [supplierId], references: [id])
  termsSetBy           User?                 @relation("PurchaseRequestTermsSetBy", fields: [termsSetById], references: [id])
  completedBy          User?                 @relation("PurchaseRequestCompletedBy", fields: [completedById], references: [id])
  rejectedBy           User?                 @relation("PurchaseRequestRejectedBy", fields: [rejectedById], references: [id])
  createdBy            User?                 @relation("PurchaseRequestCreatedBy", fields: [createdById], references: [id])
  installment          Installment?          // رابطه یک‌به‌یک با قسط ایجادشده
}

enum PurchaseRequestStatus {
  PENDING              // در انتظار تعیین شرایط توسط فروشگاه
  TERMS_SET            // شرایط تعیین شده، در انتظار تأیید پرسنل
  CONFIRMED            // تأیید شده توسط پرسنل، در انتظار بارگزاری فاکتور
  COMPLETED            // فاکتور بارگزاری شده، قسط ثبت شده
  REJECTED             // رد شده
}
```

### Installment Model (Existing)
```prisma
model Installment {
  id                  String            @id @default(uuid())
  organizationId      String
  personnelId         String
  supplierId          String
  purchaseRequestId   String?           @unique  // رابطه با درخواست خرید
  
  invoiceNumber       String
  invoiceDate         DateTime
  totalAmount         Decimal           @db.Decimal(15, 0)
  downPayment         Decimal           @default(0) @db.Decimal(15, 0)
  remainingAmount     Decimal           @db.Decimal(15, 0)
  installmentCount    Int
  installmentValue    Decimal           @db.Decimal(15, 0)  // قسط ماهیانه استاندارد
  monthAmount         Decimal           @default(0) @db.Decimal(15, 0)  // مبلغ ماه اول
  serviceFee          Decimal           @default(0) @db.Decimal(15, 0)  // هزینه خدمات
  currentMonth        Int               @default(1)
  pxdCode             String
  description         String?
  status              InstallmentStatus @default(ACTIVE)
  
  createdById         String?
  createdAt           DateTime          @default(now())
  updatedAt           DateTime          @updatedAt

  organization        Organization      @relation(fields: [organizationId], references: [id])
  personnel           Personnel         @relation(fields: [personnelId], references: [id])
  supplier            Supplier          @relation(fields: [supplierId], references: [id])
  purchaseRequest     PurchaseRequest?  @relation(fields: [purchaseRequestId], references: [id])
  createdBy           User?             @relation("InstallmentCreatedBy", fields: [createdById], references: [id])
}
```

---

## فرایند خرید اعتباری

### نمودار جریان کلی
```
┌─────────────────────────────────────────────────────────────────┐
│ پیش‌نیاز: پرسنل دارای اعتبار ماهیانه تأییدشده                   │
│ Personnel.monthlyLimit > 0                                      │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ مرحله 1: ثبت درخواست خرید                                      │
│ ─────────────────────────────────────────────────────────────── │
│ • پرسنل یا فروشگاه درخواست ثبت می‌کند                         │
│ • نمایش اعتبار کلی و اعتبار باقیمانده                         │
│ • بررسی اعتبار کافی (availableCredit > 0)                     │
│ • وضعیت: PENDING                                                │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ مرحله 2: تعیین شرایط توسط فروشگاه                              │
│ ─────────────────────────────────────────────────────────────── │
│ • فروشگاه مبلغ کل، پیش‌پرداخت، تعداد اقساط را وارد می‌کند    │
│ • سیستم محاسبه می‌کند:                                          │
│   - serviceFee = totalAmount × serviceFeeRate                   │
│   - remainingAmount = totalAmount - downPayment + serviceFee    │
│   - installmentValue (رُند به 100K)                            │
│   - monthAmount (مبلغ ماه اول)                                  │
│ • بررسی: installmentValue ≤ availableCredit                    │
│ • وضعیت: TERMS_SET                                              │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ مرحله 3: تأیید پرسنل                                           │
│ ─────────────────────────────────────────────────────────────── │
│ • پرسنل شرایط را مشاهده می‌کند:                                │
│   - مبلغ کل، پیش‌پرداخت، هزینه خدمات                           │
│   - تعداد اقساط، مبلغ قسط ماهیانه                              │
│   - اعتبار کلی و اعتبار باقیمانده                             │
│ • پرسنل تأیید یا رد می‌کند                                     │
│ • در صورت تأیید → وضعیت: CONFIRMED                             │
│ • در صورت رد → وضعیت: REJECTED                                 │
└─────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│ مرحله 4: بارگزاری فاکتور و تکمیل                               │
│ ─────────────────────────────────────────────────────────────── │
│ • فروشگاه فاکتور با امضای تحویل مشتری را بارگزاری می‌کند     │
│ • سیستم خودکار:                                                 │
│   1. قسط (Installment) ایجاد می‌کند                            │
│   2. اقساط ماهیانه را از اعتبار کسر می‌کند                    │
│   3. وضعیت درخواست: COMPLETED                                  │
│   4. وضعیت قسط: ACTIVE                                          │
└─────────────────────────────────────────────────────────────────┘
```


---

## جزئیات مراحل

### مرحله 1: ثبت درخواست خرید

#### نقش‌ها
- **پرسنل**: می‌تواند درخواست خرید ثبت کند
- **فروشگاه**: می‌تواند به نمایندگی از پرسنل درخواست ثبت کند

#### اطلاعات مورد نیاز
- شناسه پرسنل
- شناسه فروشگاه
- توضیحات (اختیاری)

#### بررسی‌های اولیه
```typescript
// 1. بررسی وجود اعتبار
if (personnel.monthlyLimit <= 0) {
  throw new Error('پرسنل فاقد اعتبار ماهیانه است')
}

// 2. محاسبه اعتبار باقیمانده
const activeInstallments = await db.installment.findMany({
  where: {
    personnelId: personnel.id,
    status: { in: ['PENDING', 'ACTIVE'] },
    currentMonth: { lte: db.raw('installmentCount') }
  }
})

const monthlyDeduction = activeInstallments.reduce((sum, inst) => 
  sum + inst.installmentValue, 0
)

const availableCredit = personnel.monthlyLimit - monthlyDeduction

// 3. بررسی اعتبار کافی
if (availableCredit <= 0) {
  throw new Error('اعتبار باقیمانده کافی نیست')
}
```

#### API Endpoint
```typescript
POST /api/purchase-requests

Request Body:
{
  personnelId: string
  supplierId: string
  requestNote?: string
}

Response:
{
  id: string
  status: 'PENDING'
  personnel: {
    firstName: string
    lastName: string
    monthlyLimit: number
    availableCredit: number  // محاسبه شده
  }
  supplier: {
    name: string
  }
  createdAt: string
}
```

#### UI: صفحه ثبت درخواست
```tsx
// apps/etebar/app/dashboard/purchase-requests/new/page.tsx

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'

export default function NewPurchaseRequestPage() {
  const router = useRouter()
  const [personnelId, setPersonnelId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [creditInfo, setCreditInfo] = useState(null)
  
  // بارگذاری اطلاعات اعتبار پرسنل
  useEffect(() => {
    if (personnelId) {
      fetch(`/api/personnel/${personnelId}/credit-info`)
        .then(r => r.json())
        .then(data => setCreditInfo(data))
    }
  }, [personnelId])
  
  const handleSubmit = async () => {
    const res = await fetch('/api/purchase-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ personnelId, supplierId })
    })
    
    const data = await res.json()
    if (data.success) {
      router.push(`/dashboard/purchase-requests/${data.id}`)
    }
  }
  
  return (
    <div className="container mx-auto p-6">
      <Card className="p-6">
        <h1 className="text-2xl font-bold mb-6">درخواست خرید اعتباری جدید</h1>
        
        {/* انتخاب پرسنل */}
        <div className="mb-4">
          <label>پرسنل</label>
          <Select onChange={(e) => setPersonnelId(e.target.value)}>
            {/* لیست پرسنل */}
          </Select>
        </div>
        
        {/* نمایش اطلاعات اعتبار */}
        {creditInfo && (
          <div className="mb-6 p-4 bg-blue-50 rounded">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm text-gray-600">اعتبار کلی ماهیانه:</span>
                <p className="text-lg font-bold">
                  {creditInfo.monthlyLimit.toLocaleString('fa-IR')} تومان
                </p>
              </div>
              <div>
                <span className="text-sm text-gray-600">اعتبار باقیمانده:</span>
                <p className="text-lg font-bold text-green-600">
                  {creditInfo.availableCredit.toLocaleString('fa-IR')} تومان
                </p>
              </div>
            </div>
            
            {creditInfo.availableCredit <= 0 && (
              <p className="text-red-600 mt-2">
                ⚠️ اعتبار باقیمانده کافی نیست
              </p>
            )}
          </div>
        )}
        
        {/* انتخاب فروشگاه */}
        <div className="mb-4">
          <label>فروشگاه</label>
          <Select onChange={(e) => setSupplierId(e.target.value)}>
            {/* لیست فروشگاه‌ها */}
          </Select>
        </div>
        
        <Button 
          onClick={handleSubmit}
          disabled={!personnelId || !supplierId || creditInfo?.availableCredit <= 0}
        >
          ثبت درخواست
        </Button>
      </Card>
    </div>
  )
}
```

---

### مرحله 2: تعیین شرایط توسط فروشگاه

#### نقش
- **فروشگاه**: مبلغ کل، پیش‌پرداخت و تعداد اقساط را تعیین می‌کند

#### محاسبات خودکار
```typescript
// apps/etebar/lib/utils/purchase-calc.ts

interface PurchaseTerms {
  totalAmount: number
  downPayment: number
  installmentCount: number
  serviceFeeRate: number  // از تنظیمات سیستم (مثلاً 0.02)
}

interface CalculatedTerms {
  serviceFee: number
  remainingAmount: number
  installmentValue: number
  monthAmount: number
}

export function calculatePurchaseTerms(
  terms: PurchaseTerms
): CalculatedTerms {
  // 1. محاسبه هزینه خدمات
  const serviceFee = Math.floor(terms.totalAmount * terms.serviceFeeRate)
  
  // 2. مبلغ باقیمانده (شامل هزینه خدمات)
  const remainingAmount = terms.totalAmount - terms.downPayment + serviceFee
  
  // 3. قسط ماهیانه استاندارد (رُند به 100,000 تومان)
  const installmentValue = Math.floor(
    remainingAmount / terms.installmentCount / 100000
  ) * 100000
  
  // 4. مبلغ ماه اول (شامل باقیمانده رُندسازی)
  const monthAmount = remainingAmount - (installmentValue * terms.installmentCount)
  
  return {
    serviceFee,
    remainingAmount,
    installmentValue,
    monthAmount
  }
}
```

#### بررسی اعتبار کافی
```typescript
// بررسی اینکه قسط ماهیانه از اعتبار باقیمانده بیشتر نباشد
const availableCredit = await getAvailableCredit(personnelId)

if (calculatedTerms.installmentValue > availableCredit) {
  throw new Error(
    `قسط ماهیانه (${calculatedTerms.installmentValue.toLocaleString()}) ` +
    `از اعتبار باقیمانده (${availableCredit.toLocaleString()}) بیشتر است`
  )
}
```

#### API Endpoint
```typescript
PATCH /api/purchase-requests/:id/set-terms

Request Body:
{
  totalAmount: number
  downPayment: number
  installmentCount: number
}

Response:
{
  id: string
  status: 'TERMS_SET'
  totalAmount: number
  downPayment: number
  installmentCount: number
  serviceFee: number          // محاسبه شده
  remainingAmount: number     // محاسبه شده
  installmentValue: number    // محاسبه شده
  monthAmount: number         // محاسبه شده
  termsSetAt: string
}
```

---

### مرحله 3: تأیید پرسنل

#### نقش
- **پرسنل**: شرایط را بررسی و تأیید یا رد می‌کند

#### اطلاعات نمایشی
```tsx
// صفحه جزئیات درخواست برای پرسنل

<Card>
  <h2>اطلاعات اعتبار</h2>
  <div className="grid grid-cols-2 gap-4">
    <div>
      <label>اعتبار کلی ماهیانه</label>
      <p>{personnel.monthlyLimit.toLocaleString('fa-IR')} تومان</p>
    </div>
    <div>
      <label>اعتبار باقیمانده</label>
      <p className="text-green-600">
        {availableCredit.toLocaleString('fa-IR')} تومان
      </p>
    </div>
  </div>
</Card>

<Card>
  <h2>شرایط خرید</h2>
  <div className="space-y-2">
    <div className="flex justify-between">
      <span>مبلغ کل:</span>
      <span className="font-bold">
        {request.totalAmount.toLocaleString('fa-IR')} تومان
      </span>
    </div>
    <div className="flex justify-between">
      <span>پیش‌پرداخت:</span>
      <span>{request.downPayment.toLocaleString('fa-IR')} تومان</span>
    </div>
    <div className="flex justify-between">
      <span>هزینه خدمات (2%):</span>
      <span>{request.serviceFee.toLocaleString('fa-IR')} تومان</span>
    </div>
    <div className="flex justify-between border-t pt-2">
      <span>مبلغ قابل پرداخت:</span>
      <span className="font-bold">
        {request.remainingAmount.toLocaleString('fa-IR')} تومان
      </span>
    </div>
    <div className="flex justify-between">
      <span>تعداد اقساط:</span>
      <span>{request.installmentCount} ماه</span>
    </div>
    <div className="flex justify-between">
      <span>قسط ماهیانه:</span>
      <span className="font-bold text-blue-600">
        {request.installmentValue.toLocaleString('fa-IR')} تومان
      </span>
    </div>
    <div className="flex justify-between text-sm text-gray-600">
      <span>مبلغ ماه اول:</span>
      <span>
        {(request.installmentValue + request.monthAmount).toLocaleString('fa-IR')} تومان
      </span>
    </div>
  </div>
</Card>

<div className="flex gap-4">
  <Button variant="primary" onClick={handleConfirm}>
    تأیید و ادامه
  </Button>
  <Button variant="destructive" onClick={handleReject}>
    رد درخواست
  </Button>
</div>
```

#### API Endpoints
```typescript
// تأیید
POST /api/purchase-requests/:id/confirm

Response:
{
  id: string
  status: 'CONFIRMED'
  personnelConfirmedAt: string
}

// رد
POST /api/purchase-requests/:id/reject

Request Body:
{
  rejectionNote: string
}

Response:
{
  id: string
  status: 'REJECTED'
  rejectionNote: string
  rejectedAt: string
}
```

---

### مرحله 4: بارگزاری فاکتور و تکمیل

#### نقش
- **فروشگاه**: فاکتور با امضای تحویل مشتری را بارگزاری می‌کند

#### فرایند تکمیل خودکار
```typescript
// POST /api/purchase-requests/:id/complete

async function completePurchaseRequest(
  requestId: string,
  invoiceData: {
    invoiceNumber: string
    invoiceDate: Date
    invoiceFile: File
  }
) {
  const request = await db.purchaseRequest.findUnique({
    where: { id: requestId },
    include: { personnel: true, supplier: true }
  })
  
  if (request.status !== 'CONFIRMED') {
    throw new Error('درخواست باید توسط پرسنل تأیید شده باشد')
  }
  
  // 1. آپلود فایل فاکتور
  const invoiceFileUrl = await uploadToS3(invoiceData.invoiceFile)
  
  // 2. ایجاد قسط
  const installment = await db.installment.create({
    data: {
      organizationId: request.organizationId,
      personnelId: request.personnelId,
      supplierId: request.supplierId,
      purchaseRequestId: request.id,
      invoiceNumber: invoiceData.invoiceNumber,
      invoiceDate: invoiceData.invoiceDate,
      totalAmount: request.totalAmount,
      downPayment: request.downPayment,
      remainingAmount: request.remainingAmount,
      installmentCount: request.installmentCount,
      installmentValue: request.installmentValue,
      monthAmount: request.monthAmount,
      serviceFee: request.serviceFee,
      pxdCode: generatePXDCode(),
      status: 'ACTIVE',
      currentMonth: 1
    }
  })
  
  // 3. به‌روزرسانی درخواست
  await db.purchaseRequest.update({
    where: { id: requestId },
    data: {
      status: 'COMPLETED',
      invoiceNumber: invoiceData.invoiceNumber,
      invoiceDate: invoiceData.invoiceDate,
      invoiceFileUrl,
      completedAt: new Date(),
      completedById: currentUser.id
    }
  })
  
  return { installment, request }
}
```

#### UI: فرم بارگزاری فاکتور
```tsx
// apps/etebar/app/dashboard/purchase-requests/[id]/upload-invoice/page.tsx

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FileUpload } from '@/components/ui/file-upload'

export default function UploadInvoicePage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [invoiceDate, setInvoiceDate] = useState('')
  const [invoiceFile, setInvoiceFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  
  const handleSubmit = async () => {
    if (!invoiceFile) return
    
    setUploading(true)
    
    const formData = new FormData()
    formData.append('invoiceNumber', invoiceNumber)
    formData.append('invoiceDate', invoiceDate)
    formData.append('invoiceFile', invoiceFile)
    
    try {
      const res = await fetch(`/api/purchase-requests/${params.id}/complete`, {
        method: 'POST',
        body: formData
      })
      
      const data = await res.json()
      
      if (data.success) {
        router.push(`/dashboard/purchase-requests/${params.id}`)
      }
    } catch (error) {
      console.error(error)
    } finally {
      setUploading(false)
    }
  }
  
  return (
    <div className="container mx-auto p-6">
      <Card className="p-6">
        <h1 className="text-2xl font-bold mb-6">بارگزاری فاکتور خرید</h1>
        
        <div className="space-y-4">
          <div>
            <label>شماره فاکتور</label>
            <Input
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="مثال: INV-2025-001"
            />
          </div>
          
          <div>
            <label>تاریخ فاکتور</label>
            <Input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
            />
          </div>
          
          <div>
            <label>فایل فاکتور (با امضای تحویل مشتری)</label>
            <FileUpload
              accept="image/*,application/pdf"
              onChange={(file) => setInvoiceFile(file)}
            />
          </div>
          
          <Button
            onClick={handleSubmit}
            disabled={!invoiceNumber || !invoiceDate || !invoiceFile || uploading}
          >
            {uploading ? 'در حال بارگزاری...' : 'تکمیل خرید و ثبت قسط'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
```

---

## API Endpoints خلاصه

| Method | Endpoint | توضیح |
|--------|----------|-------|
| `POST` | `/api/purchase-requests` | ثبت درخواست خرید جدید |
| `GET` | `/api/purchase-requests` | لیست درخواست‌های خرید |
| `GET` | `/api/purchase-requests/:id` | جزئیات یک درخواست |
| `PATCH` | `/api/purchase-requests/:id/set-terms` | تعیین شرایط توسط فروشگاه |
| `POST` | `/api/purchase-requests/:id/confirm` | تأیید توسط پرسنل |
| `POST` | `/api/purchase-requests/:id/reject` | رد درخواست |
| `POST` | `/api/purchase-requests/:id/complete` | بارگزاری فاکتور و تکمیل |
| `GET` | `/api/personnel/:id/credit-info` | اطلاعات اعتبار پرسنل |

---

## محاسبه اعتبار باقیمانده (Utility Function)

```typescript
// apps/etebar/lib/utils/credit-calc.ts

import { db } from '@/lib/db'

export async function getAvailableCredit(personnelId: string): Promise<number> {
  // 1. دریافت اطلاعات پرسنل
  const personnel = await db.personnel.findUnique({
    where: { id: personnelId },
    select: { monthlyLimit: true }
  })
  
  if (!personnel) {
    throw new Error('پرسنل یافت نشد')
  }
  
  // 2. محاسبه مجموع اقساط ماهیانه فعال
  const activeInstallments = await db.installment.findMany({
    where: {
      personnelId,
      status: { in: ['PENDING', 'ACTIVE'] },
      // فقط اقساطی که هنوز تمام نشده‌اند
      currentMonth: { lte: db.raw('installmentCount') }
    },
    select: {
      installmentValue: true,
      currentMonth: true,
      installmentCount: true
    }
  })
  
  const monthlyDeduction = activeInstallments.reduce((sum, inst) => {
    // فقط اگر قسط هنوز تمام نشده
    if (inst.currentMonth <= inst.installmentCount) {
      return sum + Number(inst.installmentValue)
    }
    return sum
  }, 0)
  
  // 3. محاسبه اعتبار باقیمانده
  const availableCredit = Number(personnel.monthlyLimit) - monthlyDeduction
  
  return Math.max(0, availableCredit)
}

export async function getCreditSummary(personnelId: string) {
  const personnel = await db.personnel.findUnique({
    where: { id: personnelId },
    select: { monthlyLimit: true }
  })
  
  const activeInstallments = await db.installment.findMany({
    where: {
      personnelId,
      status: { in: ['PENDING', 'ACTIVE'] },
      currentMonth: { lte: db.raw('installmentCount') }
    },
    select: {
      id: true,
      invoiceNumber: true,
      installmentValue: true,
      currentMonth: true,
      installmentCount: true,
      supplier: {
        select: { name: true }
      }
    }
  })
  
  const monthlyDeduction = activeInstallments.reduce((sum, inst) => 
    sum + Number(inst.installmentValue), 0
  )
  
  const availableCredit = Number(personnel.monthlyLimit) - monthlyDeduction
  
  return {
    monthlyLimit: Number(personnel.monthlyLimit),
    monthlyDeduction,
    availableCredit: Math.max(0, availableCredit),
    activeInstallments: activeInstallments.map(inst => ({
      id: inst.id,
      invoiceNumber: inst.invoiceNumber,
      supplierName: inst.supplier.name,
      installmentValue: Number(inst.installmentValue),
      progress: `${inst.currentMonth}/${inst.installmentCount}`
    }))
  }
}
```

---

## تست‌های واحد

```typescript
// apps/etebar/lib/utils/__tests__/purchase-calc.test.ts

import { calculatePurchaseTerms } from '../purchase-calc'

describe('calculatePurchaseTerms', () => {
  it('should calculate terms correctly for standard purchase', () => {
    const result = calculatePurchaseTerms({
      totalAmount: 10000000,  // 10M تومان
      downPayment: 2000000,   // 2M تومان
      installmentCount: 6,
      serviceFeeRate: 0.02    // 2%
    })
    
    // هزینه خدمات: 10M × 2% = 200K
    expect(result.serviceFee).toBe(200000)
    
    // مبلغ باقیمانده: 10M - 2M + 200K = 8.2M
    expect(result.remainingAmount).toBe(8200000)
    
    // قسط ماهیانه: FLOOR(8.2M / 6 / 100K) × 100K = 1.3M
    expect(result.installmentValue).toBe(1300000)
    
    // مبلغ ماه اول: 8.2M - (1.3M × 6) = 400K
    expect(result.monthAmount).toBe(400000)
  })
  
  it('should handle rounding correctly', () => {
    const result = calculatePurchaseTerms({
      totalAmount: 5500000,   // 5.5M تومان
      downPayment: 0,
      installmentCount: 6,
      serviceFeeRate: 0.02
    })
    
    // هزینه خدمات: 5.5M × 2% = 110K
    expect(result.serviceFee).toBe(110000)
    
    // مبلغ باقیمانده: 5.5M + 110K = 5.61M
    expect(result.remainingAmount).toBe(5610000)
    
    // قسط ماهیانه: FLOOR(5.61M / 6 / 100K) × 100K = 900K
    expect(result.installmentValue).toBe(900000)
    
    // مبلغ ماه اول: 5.61M - (900K × 6) = 210K
    expect(result.monthAmount).toBe(210000)
  })
})
```

---

## چک‌لیست پیاده‌سازی

### Phase 1: Database Schema ✅

- [x] به‌روزرسانی `PurchaseRequest` model
  - [x] حذف `creditRequestId`
  - [x] اضافه کردن `monthAmount`, `serviceFee`
  - [x] اضافه کردن `invoiceNumber`, `invoiceDate`, `invoiceFileUrl`
  - [x] اضافه کردن `completedAt`, `completedById`
  - [x] اضافه کردن `rejectedAt`, `rejectedById`
- [x] به‌روزرسانی `PurchaseRequestStatus` enum
  - [x] حذف وضعیت‌های قدیمی
  - [x] اضافه کردن: `PENDING`, `TERMS_SET`, `CONFIRMED`, `COMPLETED`, `REJECTED`
- [x] به‌روزرسانی `Installment` model
  - [x] اضافه کردن `purchaseRequestId` (unique)
  - [x] اضافه کردن `serviceFee`
  - [x] اضافه کردن `monthAmount`
- [x] به‌روزرسانی `Introduction` model
  - [x] حذف `purchaseRequestId` (جدا شدن فرایندها)
- [x] ایجاد و اجرای migrations
  - [x] Migration `20260510001603_update_purchase_request_workflow_v2`
  - [x] Migration `20260510001851_update_purchase_request_fields`

### Phase 2: Utility Functions ✅

- [x] ایجاد `apps/etebar/lib/utils/credit-calc.ts`
  - [x] تابع `getAvailableCredit(personnelId)` - محاسبه اعتبار باقیمانده
  - [x] تابع `getCreditSummary(personnelId)` - خلاصه اعتبار + اقساط فعال
- [x] ایجاد `apps/etebar/lib/utils/purchase-calc.ts`
  - [x] تابع `calculatePurchaseTerms()` - محاسبه serviceFee و رُندسازی اقساط
  - [x] تست‌های واحد در مستندات

### Phase 3: API Endpoints ⏳

- [x] `GET /api/personnel/:id/credit-info`
  - [x] دریافت اطلاعات اعتبار (کلی، باقیمانده، اقساط فعال)
- [x] `POST /api/purchase-requests`
  - [x] حذف وابستگی به `creditRequestId`
  - [x] بررسی اعتبار باقیمانده
  - [x] ایجاد درخواست با وضعیت `PENDING`
- [ ] `PATCH /api/purchase-requests/:id/set-terms`
  - [ ] استفاده از `calculatePurchaseTerms()`
  - [ ] بررسی اعتبار باقیمانده
  - [ ] ذخیره `serviceFee` و `monthAmount`
  - [ ] تغییر وضعیت به `TERMS_SET`
- [ ] `POST /api/purchase-requests/:id/confirm`
  - [ ] بررسی وضعیت `TERMS_SET`
  - [ ] تأیید توسط پرسنل
  - [ ] تغییر وضعیت به `CONFIRMED`
- [ ] `POST /api/purchase-requests/:id/reject`
  - [ ] امکان رد در هر مرحله
  - [ ] ذخیره دلیل رد
  - [ ] تغییر وضعیت به `REJECTED`
- [ ] `POST /api/purchase-requests/:id/complete`
  - [ ] بررسی وضعیت `CONFIRMED`
  - [ ] بارگزاری فاکتور (invoiceNumber, invoiceDate, invoiceFileUrl)
  - [ ] ایجاد `Installment` با اقساط محاسبه‌شده
  - [ ] تغییر وضعیت به `COMPLETED`
- [ ] `GET /api/purchase-requests/:id`
  - [ ] حذف include `creditRequest`
  - [ ] اضافه کردن محاسبه اعتبار در response

### Phase 4: Cleanup ⏳

- [ ] حذف endpoints قدیمی
  - [ ] حذف `/api/purchase-requests/:id/delivery`
  - [ ] حذف `/api/purchase-requests/:id/delivery-confirm`
  - [ ] حذف `/api/purchase-requests/:id/personnel-confirm` (جایگزین با `confirm`)
- [ ] به‌روزرسانی validation schemas
  - [ ] `purchaseRequestSetTermsSchema` - اضافه کردن serviceFeeRate
  - [ ] ایجاد `purchaseRequestConfirmSchema`
  - [ ] ایجاد `purchaseRequestRejectSchema`
  - [ ] ایجاد `purchaseRequestCompleteSchema`

### Phase 5: Frontend (اختیاری - در صورت درخواست)

- [ ] به‌روزرسانی فرم ایجاد درخواست
  - [ ] حذف انتخاب `creditRequest`
  - [ ] نمایش اعتبار کلی و باقیمانده
  - [ ] غیرفعال کردن دکمه در صورت عدم اعتبار کافی
- [ ] به‌روزرسانی صفحه جزئیات درخواست
  - [ ] نمایش اعتبار باقیمانده به جای اعتبار کلی
  - [ ] نمایش serviceFee و monthAmount
  - [ ] فرم بارگزاری فاکتور
- [ ] به‌روزرسانی فرم تعیین شرایط فروشگاه
  - [ ] نمایش محاسبه خودکار serviceFee
  - [ ] نمایش پیش‌نمایش اقساط با رُندسازی

---

## نکات مهم برای Session بعدی

### 1. خطاهای TypeScript Frontend (باید رفع شود)

فایل‌های زیر به‌روزرسانی نیاز دارند چون هنوز از `purchaseRequestId` در `Introduction` استفاده می‌کنند:

- `app/dashboard/introductions/[id]/page.tsx` - حذف ارجاعات به `purchaseRequest` و `purchaseRequestId`
- سایر صفحات مرتبط با Introduction که ممکن است از این relation استفاده کنند

**راه‌حل:** فرایند Introduction و PurchaseRequest کاملاً جدا شده‌اند. باید UI را به‌روزرسانی کنیم تا این جدایی را منعکس کند.

### 2. Validation Schemas نیاز به به‌روزرسانی

فایل `apps/etebar/lib/validations/introduction-request.ts` باید به‌روزرسانی شود:

- `purchaseRequestSetTermsSchema` - حذف `installmentValue` (محاسبه خودکار می‌شود)
- `introductionRequestFormSchema` - حذف `creditRequestId` (دیگر استفاده نمی‌شود)
- ایجاد schema های جدید:
  - `purchaseRequestConfirmSchema` (اگر نیاز به پارامتر باشد)
  - `purchaseRequestRejectSchema` (فعلاً وجود دارد - بررسی شود)
  - `purchaseRequestCompleteSchema` (برای بارگزاری فاکتور)

### 3. Service Fee Rate باید از تنظیمات خوانده شود

در `apps/etebar/app/api/purchase-requests/[id]/set-terms/route.ts` خط 26:
```typescript
const serviceFeeRate = 0.02 // 2% - باید از تنظیمات سیستم خوانده شود
```

**راه‌حل پیشنهادی:**
- اضافه کردن `serviceFeeRate` به جدول `Organization` یا `Settings`
- یا ایجاد جدول `SystemSettings` برای تنظیمات عمومی
- مقدار پیش‌فرض: 0.02 (2%)

### 4. PXD Code Generation

در `apps/etebar/app/api/purchase-requests/[id]/complete/route.ts` خط 82:
```typescript
pxdCode: `PXD-${Date.now()}`, // کد موقت - باید از سیستم مالی دریافت شود
```

**راه‌حل:** باید یک الگوریتم مناسب برای تولید کد PXD طراحی شود یا از API مالی دریافت شود.

### 5. File Upload برای فاکتور

Endpoint `complete` فعلاً `invoiceFileUrl` را به صورت string دریافت می‌کند. نیاز به:

- پیاده‌سازی upload handler برای فایل‌های فاکتور
- استفاده از `@atlas/s3` package برای ذخیره در S3
- یا ذخیره در `/public/uploads/invoices/` با نام یکتا

### 6. Frontend Components نیاز به ایجاد/به‌روزرسانی

صفحات و کامپوننت‌های زیر باید ایجاد یا به‌روزرسانی شوند:

**صفحه جزئیات درخواست خرید:**
- نمایش اعتبار کلی و باقیمانده (به جای اعتبار کلی تنها)
- نمایش `serviceFee` و `monthAmount` در جزئیات
- دکمه "تأیید" برای پرسنل (وضعیت TERMS_SET)
- فرم بارگزاری فاکتور برای فروشگاه (وضعیت CONFIRMED)

**فرم ایجاد درخواست خرید:**
- حذف انتخاب `creditRequest`
- نمایش اعتبار باقیمانده به صورت real-time
- غیرفعال کردن دکمه ثبت در صورت عدم اعتبار کافی

**فرم تعیین شرایط (فروشگاه):**
- نمایش محاسبه خودکار `serviceFee` پس از وارد کردن مبلغ
- نمایش پیش‌نمایش اقساط با رُندسازی
- نمایش مبلغ ماه اول (monthAmount)

### 7. تست‌های End-to-End

سناریوهای زیر باید تست شوند:

1. **سناریو کامل خرید موفق:**
   - پرسنل درخواست می‌دهد (PENDING)
   - فروشگاه شرایط تعیین می‌کند (TERMS_SET)
   - پرسنل تأیید می‌کند (CONFIRMED)
   - فروشگاه فاکتور بارگزاری می‌کند (COMPLETED)
   - قسط ایجاد می‌شود و از اعتبار کسر می‌شود

2. **سناریو رد درخواست:**
   - رد در مرحله PENDING
   - رد در مرحله TERMS_SET
   - رد در مرحله CONFIRMED

3. **سناریو عدم اعتبار کافی:**
   - تلاش برای تعیین شرایط با قسط بیشتر از اعتبار باقیمانده
   - نمایش پیام خطای مناسب

4. **سناریو محاسبات:**
   - بررسی صحت محاسبه serviceFee
   - بررسی صحت رُندسازی اقساط
   - بررسی صحت محاسبه monthAmount

### 8. Migration برای داده‌های موجود

اگر در دیتابیس production داده‌های قدیمی با status های `PERSONNEL_CONFIRMED` یا `DELIVERED` وجود دارد:

```sql
-- Migration script برای به‌روزرسانی status های قدیمی
UPDATE "PurchaseRequest" 
SET status = 'CONFIRMED' 
WHERE status = 'PERSONNEL_CONFIRMED';

UPDATE "PurchaseRequest" 
SET status = 'COMPLETED' 
WHERE status = 'DELIVERED';
```

### 9. Endpoints قدیمی را حذف کنید

پوشه‌های `.old` را پس از اطمینان از عملکرد صحیح حذف کنید:
```bash
rm -rf apps/etebar/app/api/purchase-requests/[id]/.delivery.old
rm -rf apps/etebar/app/api/purchase-requests/[id]/.delivery-confirm.old
rm -rf apps/etebar/app/api/purchase-requests/[id]/.personnel-confirm.old
```

### 10. Documentation

مستندات API را به‌روزرسانی کنید:
- Swagger/OpenAPI spec (اگر وجود دارد)
- Postman collection
- README برای توسعه‌دهندگان frontend

---

## منابع

- [Prisma Schema](../../../packages/core/database/prisma/etebar/schema.prisma)
- [Purchase Requests API](../../../apps/etebar/app/api/purchase-requests/)
- [Installments API](../../../apps/etebar/app/api/installments/)
- [Credit Calculation Utility](../../../apps/etebar/lib/utils/credit-calc.ts)
- [Purchase Calculation Utility](../../../apps/etebar/lib/utils/purchase-calc.ts)
- [CHANGELOG](../CHANGELOG.md)
- [PROJECT_CONTEXT](../PROJECT_CONTEXT.md)
- [01-TAKHSISE-ETEBAR](./01-TAKHSISE-ETEBAR.md)
