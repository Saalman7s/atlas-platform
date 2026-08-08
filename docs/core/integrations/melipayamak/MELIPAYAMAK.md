# مقدمه

در این بخش مفاهیم و قراردادهای کلی مربوط به استفاده از وب‌سرویس REST شرکت **ملی پیامک (MeliPayamak / Payamak-Panel)** شرح داده خواهند شد.

- **وب‌سایت:** https://www.melipayamak.com/api/
- **پنل REST API:** https://console.melipayamak.com
- **سازمان گیت‌هاب:** https://github.com/melipayamak (شامل SDKهای رسمی برای Node.js، PHP، Python، Laravel، C#/.NET)

> نکته: ملی پیامک هم سرویس **SOAP** (`api.payamak-panel.com/post/Send.asmx`) و هم سرویس **REST** (`rest.payamak-panel.com/api/SendSMS`) ارائه می‌دهد. در این سند و در پیاده‌سازی پکیج `@atlas/sms`، از سرویس **REST** استفاده شده است.

---

# آدرس پایه و احراز هویت (Authentication)

برخلاف `sms.ir` که از هدر `X-API-KEY` استفاده می‌کند، ملی پیامک بر پایه **نام کاربری و رمز عبور** (یا `apiKey` به‌جای رمز عبور، در صورت فعال‌سازی) احراز هویت می‌کند. این مقادیر در **بدنه درخواست (Body)** و نه در هدر ارسال می‌شوند.

- **Base URL:** `https://rest.payamak-panel.com/api/SendSMS`
- **الگوی آدرس هر متد:** `{Base URL}/{MethodName}`
- **Request Method:** `POST`
- **Content-Type:** `application/x-www-form-urlencoded; charset=UTF-8`

### پارامترهای احراز هویت (در تمامی درخواست‌ها)

| کلید | نوع | توضیح |
|---|---|---|
| `username` | `String` | نام کاربری پنل ملی پیامک |
| `password` | `String` | رمز عبور پنل (یا در صورت فعال بودن، `apiKey`) |

---

# مدل بازگشتی

بیشتر متدها یک شیء JSON با ساختار زیر بازمی‌گردانند (برخی متدهای قدیمی‌تر فقط یک رشته عددی `RecId` یا کد خطا برمی‌گردانند):

```json
{
  "RetStatus": 1,
  "StrRetStatus": "Ok",
  "Value": "356545689"
}
```

| مشخصه | توضیح |
|---|---|
| `RetStatus` | کد وضعیت؛ `1` به معنای موفقیت است |
| `StrRetStatus` | توضیح متنی وضعیت (`Ok` در صورت موفقیت) |
| `Value` | دیتای بازگشتی؛ بسته به متد می‌تواند شناسه پیامک (`RecId`)، مقدار اعتبار و... باشد |

---

# ارسال

## ارسال ساده (Simple SMS)

این متد برای ارسال یک متن پیامک از طریق خط اختصاصی به یک یا چند شماره موبایل استفاده می‌شود.

- **URL:** `https://rest.payamak-panel.com/api/SendSMS/SendSMS`
- **Request Method:** `POST`

### پارامترهای بدنه درخواست

| مشخصه | ارسال | نوع | توضیح |
|---|---|---|---|
| `username` | اجباری | `String` | نام کاربری |
| `password` | اجباری | `String` | رمز عبور / apiKey |
| `to` | اجباری | `String` | شماره موبایل مقصد (برای چند شماره، جدا شده با `,`) |
| `from` | اجباری | `String` | شماره خط ارسال‌کننده |
| `text` | اجباری | `String` | متن پیامک |
| `isFlash` | اختیاری | `Boolean` | ارسال به‌صورت Flash SMS (پیش‌فرض `false`) |

### Request Body (نمونه)

```json
{
  "username": "MY_USERNAME",
  "password": "MY_PASSWORD",
  "to": "09123456789",
  "from": "50002710012345",
  "text": "این یک پیام آزمایشی است",
  "isFlash": false
}
```

### Response Body (نمونه)

```json
{
  "RetStatus": 1,
  "StrRetStatus": "Ok",
  "Value": "356545689"
}
```

`Value` در پاسخ موفق، شناسه یکتای پیامک (`RecId`) است که برای پیگیری وضعیت تحویل (`isDelivered`) استفاده می‌شود.

---

## ارسال با شماره اختصاصی سرویس (Pattern / OTP)

معادل متد `ارسال VERIFY` در `sms.ir`. برای ارسال پیامک‌های الگو-محور (کد تایید، فاکتور و ...) از طریق خط اختصاصی سرویس (Base Number) به کار می‌رود. ابتدا باید الگوی پیامک (Pattern/BodyId) در پنل ملی پیامک تعریف و تایید شود.

- **URL:** `https://rest.payamak-panel.com/api/SendSMS/BaseServiceNumber`
- **Request Method:** `POST`

### نکات

- تنها امکان ارسال به **یک شماره موبایل** در هر درخواست وجود دارد.
- مقادیر جایگزین‌شونده در الگو (`{0}`, `{1}`, ...) باید با کاراکتر `;` از هم جدا و به همان ترتیب تعریف‌شده در پنل ارسال شوند.

### پارامترهای بدنه درخواست

| مشخصه | ارسال | نوع | توضیح |
|---|---|---|---|
| `username` | اجباری | `String` | نام کاربری |
| `password` | اجباری | `String` | رمز عبور / apiKey |
| `bodyId` | اجباری | `Integer` | شناسه الگوی تاییدشده در پنل |
| `to` | اجباری | `String` | شماره موبایل مقصد (فقط یک شماره) |
| `text` | اجباری | `String` | مقادیر جایگزین به ترتیب، جدا شده با `;` (مثال: `"12345"` یا `"علی;12345"`) |

### Request Body (نمونه)

```json
{
  "username": "MY_USERNAME",
  "password": "MY_PASSWORD",
  "bodyId": 123456,
  "to": "09123456789",
  "text": "12345"
}
```

### Response Body (نمونه)

```json
{
  "RetStatus": 1,
  "StrRetStatus": "Ok",
  "Value": "356545690"
}
```

---

## دریافت وضعیت تحویل پیامک

با استفاده از `RecId` دریافتی از ارسال‌های قبلی، وضعیت تحویل پیامک قابل استعلام است.

- **URL:** `https://rest.payamak-panel.com/api/SendSMS/GetDeliveries2`
- **Request Method:** `POST`

### پارامترهای بدنه درخواست

| مشخصه | ارسال | نوع | توضیح |
|---|---|---|---|
| `username` | اجباری | `String` | نام کاربری |
| `password` | اجباری | `String` | رمز عبور / apiKey |
| `recId` | اجباری | `String` | شناسه پیامک ارسالی |

---

## دریافت پیامک‌های دریافتی/ارسالی

- **URL:** `https://rest.payamak-panel.com/api/SendSMS/GetMessages`
- **Request Method:** `POST`

### پارامترهای بدنه درخواست

| مشخصه | ارسال | نوع | توضیح |
|---|---|---|---|
| `username` | اجباری | `String` | نام کاربری |
| `password` | اجباری | `String` | رمز عبور / apiKey |
| `location` | اجباری | `Integer` | صندوق پیام (ارسالی/دریافتی) |
| `index` | اجباری | `Integer` | شماره صفحه |
| `count` | اجباری | `Integer` | تعداد رکورد درخواستی |

---

# تنظیمات

## دریافت مقدار اعتبار فعلی

- **URL:** `https://rest.payamak-panel.com/api/SendSMS/GetCredit`
- **Request Method:** `POST`

### پارامترهای بدنه درخواست

| مشخصه | ارسال | نوع | توضیح |
|---|---|---|---|
| `username` | اجباری | `String` | نام کاربری |
| `password` | اجباری | `String` | رمز عبور / apiKey |

### Response Body (نمونه)

```json
{
  "RetStatus": 1,
  "StrRetStatus": "Ok",
  "Value": "1000"
}
```

## دریافت تعرفه پایه

- **URL:** `https://rest.payamak-panel.com/api/SendSMS/GetBasePrice`
- **Request Method:** `POST`

## دریافت لیست شماره‌های اختصاصی کاربر

- **URL:** `https://rest.payamak-panel.com/api/SendSMS/GetUserNumbers`
- **Request Method:** `POST`

---

# جدول کدهای خطا

کدهای خطای رایج در متدهای `SendSMS` و `BaseServiceNumber` (مقدار عددی در `Value` یا در پاسخ‌های قدیمی‌تر، خروجی مستقیم متد):

| کد وضعیت | توضیح |
|---|---|
| `0` | نام کاربری یا رمز عبور نامعتبر است |
| `1` | عملیات با موفقیت انجام شد (مقدار بازگشتی، RecId است) |
| `2` | اعتبار کافی نیست |
| `3` | محدودیت تعداد ارسال روزانه |
| `4` | flash sms مجاز نیست |
| `5` | شماره فرستنده نامعتبر است |
| `6` | سامانه در حال بروزرسانی است |
| `7` | متن پیام حاوی کلمات فیلترشده است |
| `9` | کاربر غیرفعال شده است |
| `10` | کاربر به این سرویس دسترسی ندارد |
| `11` | مقادیر ارسالی نامعتبر است |
| `12` | ارسال از خطوط عمومی(رند) از طریق وب‌سرویس امکان‌پذیر نیست |
| `13` | ارسال به لیست سیاه انجام نشد |
| `14` | تعداد شماره‌ها بیشتر از حد مجاز است |
| `15` | خط ارسالی در سیستم تعریف نشده است |
| `16` | شماره گیرنده در سیستم ثبت نشده است |
| `17` | متن پیام خالی است |
| `18` | شماره گیرنده نامعتبر است |
| `35` | شماره گیرنده در لیست سیاه است |
| `-1` | دسترسی سرویس غیرفعال است |
| `-2` | متد `BaseServiceNumber` تنها امکان ارسال به یک شماره را دارد |
| `-4` | شناسه الگو (bodyId) نامعتبر یا تاییدنشده است |
| `-5` | تعداد پارامترهای ارسالی با الگوی تعریف‌شده مطابقت ندارد |
| `-108` | IP به‌دلیل تلاش‌های ناموفق مسدود شده است |
| `-109` | نیاز به تعریف IP مجاز (IP Whitelist) در پنل |
| `-110` | باید به‌جای رمز عبور از apiKey استفاده شود |

---

# Sandbox / تست

ملی پیامک محیط Sandbox مجزا ندارد؛ برای تست، از خط رایگان آزمایشی (Demo Line) که در پنل پس از ثبت‌نام در دسترس قرار می‌گیرد استفاده کنید. ارسال از این خط به تعداد محدودی شماره تایید‌شده در پنل امکان‌پذیر است و اعتبار واقعی کسر نمی‌شود.

---

# SDK‌های رسمی

| زبان/فریم‌ورک | مخزن |
|---|---|
| Node.js | https://github.com/melipayamak/melipayamak-node |
| PHP | https://github.com/melipayamak/melipayamak-php |
| Python | https://github.com/melipayamak/melipayamak-python |
| Laravel | https://github.com/melipayamak/melipayamak-laravel |
| C# | https://github.com/melipayamak/melipayamak-Csharp |
| ASP.NET Core | https://github.com/melipayamak/melipayamak-Asp.net-Core |
