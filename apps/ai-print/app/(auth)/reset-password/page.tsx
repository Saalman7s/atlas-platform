// Source: vendor/metronic/.../app/(auth)/reset-password/page.tsx
'use client';

import Link from 'next/link';

export default function ResetPasswordPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1.5 pb-3">
        <h1 className="text-2xl font-semibold tracking-tight text-center">
          بازیابی رمز عبور
        </h1>
        <p className="text-sm text-muted-foreground text-center">
          به زودی...
        </p>
      </div>
      
      <p className="text-sm text-muted-foreground text-center">
        رمز عبور خود را به یاد آوردید؟{' '}
        <Link
          href="/login"
          className="text-sm font-semibold text-foreground hover:text-primary"
        >
          وارد شوید
        </Link>
      </p>
    </div>
  );
}
