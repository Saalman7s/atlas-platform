# Contact Us Page Implementation

**Route:** `/contact-us`  
**Status:** Not implemented  
**Reference:** `downloads/homepage/shaback.ir/contact-us.html`

## Page Structure

### Hero Section
- Background: Brand red gradient
- Icon: 📧 (email emoji)
- Title: "تماس با ما"
- Subtitle: "ما اینجاییم که کمکت کنیم"
- Description: "سوال داری؟ پیشنهادی؟ بازخوردی؟ دوست داریم از تو بشنویم!"

### Section 1: Contact Form
**Layout:** Centered form with inputs

**Form Fields:**
- نام و نام خانوادگی (Full name) - Required
- ایمیل (Email) - Required
- موضوع (Subject) - Required
- پیام (Message) - Required, textarea
- Submit button: "ارسال پیام"

**Validation:**
- All fields required
- Valid email format
- Message min 10 characters

**Backend:**
- POST `/api/v1/contact` (to be implemented)
- Email notification to support team
- Success message after submission

### Section 2: Contact Information
**Layout:** 3 columns or cards

**Info Cards:**
- 📧 **ایمیل:**
  - support@shaback.ir
  - info@shaback.ir

- 💬 **شبکه‌های اجتماعی:**
  - Eitaa: @shaback
  - Rubika: @shaback
  - Telegram: @shaback_support

- ❓ **سوالات متداول:**
  - Link to FAQ/Help Center
  - "جواب خیلی از سوال‌ها اینجاست"

### Section 3: FAQ Preview (Optional)
**Layout:** Accordion or cards

**Common Questions:**
- چطور ثبت‌نام کنم؟
- پلن‌های قیمتی چطوره؟
- چطور کانال متصل کنم؟
- آیا نسخه رایگان داره؟
- پشتیبانی چطوره؟

Each with brief answer and "بیشتر بخوانید" link

### Section 4: Response Time Notice
- Background: Light info box
- Icon: ⏱️
- Text: "معمولاً ظرف 24 ساعت به پیام‌ها پاسخ می‌دیم"

## Components to Create

```tsx
// app/(landing)/contact-us/page.tsx
export default function ContactUsPage() {
  return (
    <>
      <HeroSection />
      <ContactForm />
      <ContactInfoCards />
      <ResponseTimeNotice />
    </>
  );
}

// components/contact-form.tsx
'use client';
export function ContactForm() {
  const [formData, setFormData] = useState({...});
  const [status, setStatus] = useState('idle');
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('loading');
    
    try {
      await fetch('/api/v1/contact', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setStatus('success');
    } catch (error) {
      setStatus('error');
    }
  };
  
  return <form onSubmit={handleSubmit}>...</form>;
}
```

## Backend API

```python
# backend/app/api/contact.py
@router.post("/contact")
async def submit_contact_form(
    name: str,
    email: str,
    subject: str,
    message: str
):
    # Validate input
    # Send email to support team
    # Store in database (optional)
    # Return success
    return {"message": "پیام شما با موفقیت ارسال شد"}
```

## Assets Required

**Existing:**
- `/landing/Contact-us-*.svg` (if available)
- Social media icons

**New:**
- Email icon
- Chat/support icon

## Styling Notes

- Brand color: `#e41a1c`
- Form with proper validation states
- Success/error messages
- Loading spinner on submit
- Accessible form labels
- RTL direction
- Mobile-friendly form layout

## Success Message

After successful submission:
```
✅ پیام شما با موفقیت ارسال شد!
به زودی با شما تماس می‌گیریم.
```
