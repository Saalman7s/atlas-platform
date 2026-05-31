# Task 3: Detailed Context for Implementation

> **این فایل برای agent است که می‌خواهد Task 3 را پیاده‌سازی کند.**
> **فایل اصلی**: `TASK3_IMPLEMENTATION_GUIDE.md` (خلاصه 181 خط)
> **این فایل**: جزئیات کامل برای جلوگیری از سردرگمی

---

## چرا این تسک پیچیده است؟

### مشکل اصلی
سیستم‌های حقوق در ایران **قالب ثابت ندارند**:
- هر ماه ممکن است ستون‌های جدید اضافه شود
- هر پیمان ممکن است ساختار متفاوتی داشته باشد
- یک فایل Excel ممکن است 11 شیت داشته باشد
- برخی شیت‌ها کد ملی ندارند، فقط نام دارند

### راه‌حل ما
سیستمی که **پویا** است:
1. هر ستون Excel را می‌پذیرد
2. کاربر تصمیم می‌گیرد هر ستون چیست
3. ستون‌های جدید را به سیستم اضافه می‌کند
4. همه شیت‌ها را یکجا پردازش می‌کند

---

## مدل‌های دیتابیس مرتبط

### PayrollImport (اصلی)
```prisma
model PayrollImport {
  id                  String   @id @default(cuid())
  monthlyPayrollId    String?
  contractId          String
  month               Int      // 1-12 (فروردین تا اسفند)
  year                Int      // 1403, 1404, ...
  fileName            String
  fileSize            Int
  status              String   @default("PENDING")  // PENDING | PROCESSING | COMPLETED | FAILED
  uploadedAt          DateTime @default(now())
  processedAt         DateTime?
  uploadedById        String
  errorMessage        String?
  columnMapping       Json?    // ذخیره تطبیق ستون‌ها
  summary             Json?    // خلاصه نتایج
  report              Json?    // داده‌های کامل Excel
  autoCreatePersonnel Boolean  @default(true)
  
  contract            PayrollContract @relation(...)
  monthlyPayroll      MonthlyPayroll? @relation(...)
  uploadedBy          User @relation(...)
}
```

**نکته مهم**: `report` فیلد Json است که **تمام داده‌های Excel** را ذخیره می‌کند:
```json
{
  "sheets": [
    {
      "name": "حقوق فروردین",
      "headers": ["ردیف", "کد ملی", "نام", "نام خانوادگی", "مزد مبنا", ...],
      "rows": [
        [1, "1234567890", "علی", "احمدی", 50000000, ...],
        [2, "0987654321", "زهرا", "محمدی", 45000000, ...],
        ...
      ]
    },
    {
      "name": "گازکارت فروردین",
      "headers": ["کد ملی", "گاز کارت"],
      "rows": [
        ["1234567890", 5000000],
        ["0987654321", 5000000],
        ...
      ]
    }
  ]
}
```

### PayrollConfig (تنظیمات هر پیمان)
```prisma
model PayrollConfig {
  id                String   @id @default(cuid())
  contractId        String   @unique
  salaryColumns     String[] @default([])    // ["baseWage", "overtime", "seniority"]
  benefitColumns    String[] @default([])    // ["housing", "children", "food"]
  deductionColumns  String[] @default([])    // ["tax", "insurance", "loan"]
  gasCardColumns    String[] @default([])    // ["gasCard1", "gasCard2"]
  bonCardColumns    String[] @default([])    // ["bonCard1", "bonCard2"]
  
  contract          PayrollContract @relation(...)
}
```

**نکته مهم**: این آرایه‌ها **پویا** هستند. وقتی کاربر ستون جدیدی می‌سازد، به آرایه مربوطه اضافه می‌شود.

### PayrollItem (فیش حقوقی هر پرسنل)
```prisma
model PayrollItem {
  id                String   @id @default(cuid())
  monthlyPayrollId  String
  personnelId       String
  
  // Salary fields (حقوق)
  baseWage          Float    @default(0)
  overtime          Float    @default(0)
  seniority         Float    @default(0)
  monthlyWage       Float    @default(0)
  
  // Benefit fields (مزایا)
  housing           Float    @default(0)
  children          Float    @default(0)
  food              Float    @default(0)
  
  // Deduction fields (کسورات)
  tax               Float    @default(0)
  insurance         Float    @default(0)
  loan              Float    @default(0)
  
  // Gas/Bon card
  gasCard1          Float    @default(0)
  gasCard2          Float    @default(0)
  bonCard1          Float    @default(0)
  bonCard2          Float    @default(0)
  
  // Totals
  totalSalary       Float    @default(0)
  totalBenefits     Float    @default(0)
  totalDeductions   Float    @default(0)
  totalGasCard      Float    @default(0)
  totalBonCard      Float    @default(0)
  netPayable        Float    @default(0)
  
  // Metadata for unmapped columns
  metadata          Json?    // ستون‌های اضافی که map نشدند
  
  monthlyPayroll    MonthlyPayroll @relation(...)
  personnel         PayrollPersonnel @relation(...)
}
```

**نکته مهم**: `metadata` برای ذخیره ستون‌هایی است که کاربر ignore کرد یا map نکرد:
```json
{
  "محل خدمت": "تهران",
  "شماره حساب": "1234567890",
  "ستون اضافی": 12000
}
```

---

## جریان کامل کار (Step by Step)

### مرحله 1: آپلود فایل
**صفحه**: `/dashboard/monthly-payroll/bulk-import`

**کاربر**:
1. پیمان را انتخاب می‌کند
2. سال شمسی را انتخاب می‌کند (1403، 1404، ...)
3. ماه شمسی را انتخاب می‌کند (1=فروردین، 2=اردیبهشت، ...)
4. فایل Excel را آپلود می‌کند

**سیستم**:
1. فایل را با XLSX.readFile می‌خواند
2. تمام شیت‌ها را پارس می‌کند
3. برای هر شیت:
   - Headers (ردیف اول) را استخراج می‌کند
   - تعداد ردیف‌های داده را می‌شمارد
   - 5 ردیف اول را برای preview ذخیره می‌کند
4. یک رکورد `PayrollImport` با status=PENDING ایجاد می‌کند
5. تمام داده‌ها را در فیلد `report` ذخیره می‌کند
6. کاربر را به `/bulk-import/:id` هدایت می‌کند

**API**: `POST /api/payroll-import`

### مرحله 2: انتخاب شیت‌ها و تطبیق ستون‌ها
**صفحه**: `/dashboard/monthly-payroll/bulk-import/:id`

**کاربر می‌بیند**:
1. لیست تمام شیت‌ها با checkbox
2. برای هر شیت: نام، تعداد ستون، تعداد ردیف
3. Preview از 5 ردیف اول

**کاربر انتخاب می‌کند**:
- کدام شیت‌ها را می‌خواهد import کند (مثلاً "حقوق فروردین" و "گازکارت فروردین")

**سیستم نمایش می‌دهد**:
- برای هر شیت انتخاب شده، یک tab یا accordion
- در هر tab، لیست ستون‌های Excel

**برای هر ستون Excel، سیستم**:
1. سعی می‌کند auto-detect کند (مثلاً "کد ملی" → nationalCode)
2. اگر detect کرد، آن را mapped نشان می‌دهد
3. اگر detect نکرد، آن را unmapped نشان می‌دهد

**کاربر برای ستون‌های unmapped**:
- **گزینه 1**: از dropdown یک فیلد موجود انتخاب می‌کند
- **گزینه 2**: دکمه "ایجاد فیلد جدید" را می‌زند:
  - نام فارسی فیلد را وارد می‌کند (مثلاً "حق شیفت")
  - دسته را انتخاب می‌کند (salary/benefit/deduction/gasCard/bonCard)
  - سیستم یک key می‌سازد (مثلاً "shiftAllowance")
  - این فیلد به لیست اضافه می‌شود
- **گزینه 3**: ignore می‌کند (این ستون در metadata ذخیره می‌شود)

**کاربر همچنین**:
- Checkbox "ایجاد خودکار پرسنل" را فعال/غیرفعال می‌کند
- Checkbox "استفاده از تطبیق فازی" را فعال/غیرفعال می‌کند

**کاربر دکمه "شروع پردازش" را می‌زند**

**API**: `POST /api/payroll-import/:id/process`

### مرحله 3: پردازش
**سیستم**:

1. **آماده‌سازی**:
   - PayrollConfig پیمان را می‌خواند
   - فیلدهای جدید را به PayrollConfig اضافه می‌کند
   - PayrollConfig را update می‌کند

2. **برای هر شیت انتخاب شده**:
   - تمام ردیف‌ها را از `report` می‌خواند
   - columnMapping مربوط به این شیت را می‌گیرد

3. **برای هر ردیف**:
   
   a. **پیدا کردن پرسنل**:
   ```typescript
   // روش 1: با کد ملی
   let personnel = await db.payrollPersonnel.findUnique({
     where: { nationalCode: rowData.nationalCode }
   });
   
   // روش 2: fuzzy match (اگر فعال باشد و کد ملی نباشد)
   if (!personnel && useFuzzyMatch && rowData.firstName && rowData.lastName) {
     const candidates = await db.payrollPersonnel.findMany({
       where: {
         contractId,
         firstName: { contains: rowData.firstName, mode: 'insensitive' },
         lastName: { contains: rowData.lastName, mode: 'insensitive' }
       }
     });
     
     // استفاده از fuzzball برای یافتن بهترین match
     let bestMatch = null;
     let bestScore = 0;
     
     for (const candidate of candidates) {
       const fullName = `${rowData.firstName} ${rowData.lastName}`;
       const candidateName = `${candidate.firstName} ${candidate.lastName}`;
       const score = fuzzball.ratio(fullName, candidateName);
       
       if (score > bestScore && score > 80) { // threshold 80%
         bestScore = score;
         bestMatch = candidate;
       }
     }
     
     personnel = bestMatch;
   }
   
   // روش 3: ایجاد خودکار (اگر فعال باشد)
   if (!personnel && autoCreatePersonnel) {
     personnel = await db.payrollPersonnel.create({
       data: {
         firstName: rowData.firstName,
         lastName: rowData.lastName,
         nationalCode: rowData.nationalCode || `AUTO-${Date.now()}`,
         mobile: rowData.mobile || '09000000000',
         personnelCode: rowData.personnelCode || `AUTO-${Date.now()}`,
         joinDate: new Date(),
         contractId,
         isActive: true
       }
     });
   }
   ```
   
   b. **ساخت PayrollItem**:
   ```typescript
   // Map کردن مقادیر از Excel به فیلدهای PayrollItem
   const itemData: any = {
     personnelId: personnel.id,
     monthlyPayrollId: monthlyPayroll.id
   };
   
   // فیلدهای mapped
   Object.entries(columnMapping[sheetName]).forEach(([excelCol, fieldKey]) => {
     const value = rowData[excelCol];
     itemData[fieldKey] = parseFloat(value) || 0;
   });
   
   // فیلدهای unmapped (ignore شده) → metadata
   const metadata: any = {};
   Object.keys(rowData).forEach(excelCol => {
     if (!columnMapping[sheetName][excelCol]) {
       metadata[excelCol] = rowData[excelCol];
     }
   });
   
   if (Object.keys(metadata).length > 0) {
     itemData.metadata = metadata;
   }
   
   // محاسبه totals
   itemData.totalSalary = calculateTotalSalary(itemData);
   itemData.totalBenefits = calculateTotalBenefits(itemData);
   itemData.totalDeductions = calculateTotalDeductions(itemData);
   itemData.netPayable = itemData.totalSalary + itemData.totalBenefits - itemData.totalDeductions;
   
   await db.payrollItem.create({ data: itemData });
   ```

4. **ایجاد/بروزرسانی MonthlyPayroll**:
   ```typescript
   const monthlyPayroll = await db.monthlyPayroll.upsert({
     where: {
       contractId_month_year: {
         contractId,
         month,
         year
       }
     },
     create: {
       contractId,
       month,
       year,
       status: 'DRAFT'
     },
     update: {}
   });
   ```

5. **بروزرسانی PayrollImport**:
   ```typescript
   await db.payrollImport.update({
     where: { id: importId },
     data: {
       status: 'COMPLETED',
       processedAt: new Date(),
       monthlyPayrollId: monthlyPayroll.id,
       summary: {
         totalRows: processedCount,
         created: createdCount,
         updated: updatedCount,
         skipped: skippedCount,
         errors: errorCount,
         autoCreatedPersonnel: autoCreatedCount
       }
     }
   });
   ```

---

## نکات مهم برای پیاده‌سازی

### 1. استفاده از Transaction
**همه عملیات باید در یک transaction باشد**:
```typescript
await db.$transaction(async (tx) => {
  // Update PayrollConfig
  await tx.payrollConfig.update({ ... });
  
  // Process all sheets
  for (const sheet of selectedSheets) {
    for (const row of sheet.rows) {
      // Find/create personnel
      // Create PayrollItem
    }
  }
  
  // Create/update MonthlyPayroll
  await tx.monthlyPayroll.upsert({ ... });
  
  // Update PayrollImport
  await tx.payrollImport.update({ ... });
});
```

### 2. Auto-detect باید هوشمند باشد
```typescript
const AUTO_DETECT_MAP: Record<string, string> = {
  // Exact matches
  'کد ملی': 'nationalCode',
  'کد': 'personnelCode',
  'نام': 'firstName',
  'نام خانوادگی': 'lastName',
  
  // Salary
  'مزد مبنا': 'baseWage',
  'مزد ماهانه': 'monthlyWage',
  'اضافه کار': 'overtime',
  'اضافه کاری': 'overtime',
  'سنوات': 'seniority',
  
  // Benefits
  'حق مسکن': 'housing',
  'حق اولاد': 'children',
  'بن کارگری': 'food',
  'حق تاهل': 'marriage',
  
  // Deductions
  'مالیات': 'tax',
  'بیمه تامین اجتماعی': 'insurance',
  'بیمه': 'insurance',
  'مساعده': 'loan',
  
  // Gas/Bon
  'گاز کارت': 'gasCard1',
  'گازکارت': 'gasCard1',
  'بن کارت': 'bonCard1',
  'بن خرید': 'bonCard1',
  
  // Totals
  'خالص پرداختی': 'netPayable',
  'پرداختی': 'netPayable',
  'جمع مزایا': 'totalBenefits',
  'جمع کسورات': 'totalDeductions'
};

function autoDetect(excelHeader: string): string | null {
  // Normalize: trim, remove extra spaces, normalize Persian characters
  const normalized = excelHeader
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک');
  
  // Exact match
  if (AUTO_DETECT_MAP[normalized]) {
    return AUTO_DETECT_MAP[normalized];
  }
  
  // Partial match (contains)
  for (const [key, value] of Object.entries(AUTO_DETECT_MAP)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value;
    }
  }
  
  return null;
}
```

### 3. Fuzzy Matching باید threshold داشته باشد
```typescript
import * as fuzzball from 'fuzzball';

function findBestMatch(
  candidates: PayrollPersonnel[],
  firstName: string,
  lastName: string
): PayrollPersonnel | null {
  const searchName = `${firstName} ${lastName}`.toLowerCase();
  
  let bestMatch = null;
  let bestScore = 0;
  
  for (const candidate of candidates) {
    const candidateName = `${candidate.firstName} ${candidate.lastName}`.toLowerCase();
    const score = fuzzball.ratio(searchName, candidateName);
    
    if (score > bestScore && score >= 80) { // threshold 80%
      bestScore = score;
      bestMatch = candidate;
    }
  }
  
  return bestMatch;
}
```

### 4. محاسبه Totals
```typescript
function calculateTotalSalary(data: any): number {
  const salaryFields = ['baseWage', 'overtime', 'seniority', 'monthlyWage'];
  return salaryFields.reduce((sum, field) => sum + (data[field] || 0), 0);
}

function calculateTotalBenefits(data: any): number {
  const benefitFields = ['housing', 'children', 'food', 'marriage'];
  return benefitFields.reduce((sum, field) => sum + (data[field] || 0), 0);
}

function calculateTotalDeductions(data: any): number {
  const deductionFields = ['tax', 'insurance', 'loan'];
  return deductionFields.reduce((sum, field) => sum + (data[field] || 0), 0);
}

function calculateTotalGasCard(data: any): number {
  const gasFields = ['gasCard1', 'gasCard2'];
  return gasFields.reduce((sum, field) => sum + (data[field] || 0), 0);
}

function calculateTotalBonCard(data: any): number {
  const bonFields = ['bonCard1', 'bonCard2'];
  return bonFields.reduce((sum, field) => sum + (data[field] || 0), 0);
}
```

### 5. Error Handling
```typescript
const results = [];
let errorCount = 0;

for (const row of rows) {
  try {
    // Process row
    results.push({ status: 'success', row });
  } catch (error) {
    errorCount++;
    results.push({
      status: 'error',
      row,
      error: error.message
    });
  }
}

// Store results in PayrollImport.report
await db.payrollImport.update({
  where: { id },
  data: {
    report: results,
    summary: { errorCount, ... }
  }
});
```

---

## UI Components مورد نیاز

### 1. Sheet Selection Component
```typescript
<Card>
  <CardHeader>
    <CardTitle>انتخاب شیت‌ها</CardTitle>
  </CardHeader>
  <CardContent>
    {sheets.map(sheet => (
      <div key={sheet.name} className="flex items-center gap-3 p-3 border rounded">
        <Checkbox
          checked={selectedSheets.includes(sheet.name)}
          onCheckedChange={(checked) => {
            if (checked) {
              setSelectedSheets([...selectedSheets, sheet.name]);
            } else {
              setSelectedSheets(selectedSheets.filter(s => s !== sheet.name));
            }
          }}
        />
        <div className="flex-1">
          <div className="font-medium">{sheet.name}</div>
          <div className="text-sm text-muted-foreground">
            {sheet.headers.length} ستون، {sheet.rowCount} ردیف
          </div>
        </div>
      </div>
    ))}
  </CardContent>
</Card>
```

### 2. Column Mapping Component (per sheet)
```typescript
<Tabs value={activeSheet} onValueChange={setActiveSheet}>
  {selectedSheets.map(sheetName => (
    <TabsContent key={sheetName} value={sheetName}>
      <Card>
        <CardHeader>
          <CardTitle>تطبیق ستون‌های {sheetName}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ستون Excel</TableHead>
                <TableHead>تطبیق با</TableHead>
                <TableHead>نمونه داده</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sheets.find(s => s.name === sheetName)?.headers.map((header, idx) => (
                <TableRow key={idx}>
                  <TableCell>{header}</TableCell>
                  <TableCell>
                    <Select
                      value={columnMapping[sheetName]?.[header] || ''}
                      onValueChange={(value) => {
                        setColumnMapping({
                          ...columnMapping,
                          [sheetName]: {
                            ...columnMapping[sheetName],
                            [header]: value
                          }
                        });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="انتخاب فیلد" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">-- نادیده گرفتن --</SelectItem>
                        {availableFields.map(field => (
                          <SelectItem key={field.key} value={field.key}>
                            {field.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {sheets.find(s => s.name === sheetName)?.sampleData[0]?.[idx]}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          <Button
            variant="outline"
            onClick={() => setShowNewColumnDialog(true)}
            className="mt-4"
          >
            <KeenIcon icon="plus" className="me-2" />
            ایجاد فیلد جدید
          </Button>
        </CardContent>
      </Card>
    </TabsContent>
  ))}
</Tabs>
```

### 3. New Column Dialog
```typescript
<Dialog open={showNewColumnDialog} onOpenChange={setShowNewColumnDialog}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>ایجاد فیلد جدید</DialogTitle>
    </DialogHeader>
    <div className="flex flex-col gap-4">
      <div>
        <Label>نام فیلد (فارسی)</Label>
        <Input
          value={newColumnLabel}
          onChange={(e) => setNewColumnLabel(e.target.value)}
          placeholder="مثال: حق شیفت"
        />
      </div>
      <div>
        <Label>دسته‌بندی</Label>
        <Select value={newColumnCategory} onValueChange={setNewColumnCategory}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="salary">حقوق</SelectItem>
            <SelectItem value="benefit">مزایا</SelectItem>
            <SelectItem value="deduction">کسورات</SelectItem>
            <SelectItem value="gasCard">گازکارت</SelectItem>
            <SelectItem value="bonCard">بن کارت</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={handleCreateNewColumn}>
        ایجاد
      </Button>
    </div>
  </DialogContent>
</Dialog>
```

---

## خلاصه برای Agent

1. **کپی کن**: از `personnel/bulk-import/*` شروع کن
2. **تغییر بده**: 
   - Single sheet → Multi-sheet
   - Fixed fields → Dynamic fields
   - nationalCode only → nationalCode + fuzzy
3. **اضافه کن**:
   - Sheet selection UI
   - Per-sheet mapping
   - New column dialog
   - Fuzzy match option
4. **تست کن**: با `docs/payroll/farvardin-tadil.xlsx`

**مهم**: همه چیز در یک transaction، همه شیت‌ها یکجا پردازش می‌شوند.
