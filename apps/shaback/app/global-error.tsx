'use client';

export const dynamic = 'force-dynamic';

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html dir="rtl" lang="fa">
      <body>
        <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <div style={{ maxWidth: '28rem', textAlign: 'center' }}>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 700, marginBottom: '1rem' }}>خطای سیستمی</h1>
            <p style={{ fontSize: '0.875rem', marginBottom: '1rem', color: '#6b7280' }}>
              یک خطای غیرمنتظره رخ داد. لطفاً صفحه را بارگذاری مجدد کنید.
            </p>
            <button
              onClick={reset}
              style={{ padding: '0.5rem 1.25rem', background: '#000', color: '#fff', borderRadius: '0.375rem', cursor: 'pointer', border: 'none' }}
            >
              تلاش مجدد
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
