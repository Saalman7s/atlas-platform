'use client';

import { Fragment, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { toast, Toaster } from 'sonner';
import { Container } from '@atlas/ui';
import { Toolbar, ToolbarHeading } from '@/layouts/main/components/toolbar';

export default function SettingsPage() {
  const { data: session } = useSession();
  const [name, setName] = useState(session?.user?.name || '');
  const [email] = useState(session?.user?.email || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch('/api/user-management/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || 'خطا در ذخیره تنظیمات');
      }

      toast.success('تنظیمات ذخیره شد');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'خطا در ذخیره تنظیمات');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title="تنظیمات"
            description="مدیریت اطلاعات حساب کاربری"
          />
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>اطلاعات حساب کاربری</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-sm font-medium mb-2">نام</label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="نام شما"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">ایمیل</label>
                  <Input type="email" value={email} disabled className="bg-muted" />
                  <p className="text-xs text-muted-foreground mt-1">ایمیل قابل تغییر نیست</p>
                </div>

                <Button type="submit" disabled={isSaving}>
                  {isSaving ? 'درحال ذخیره...' : 'ذخیره تنظیمات'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>امنیت</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button variant="outline">تغییر رمز عبور</Button>
              <p className="text-sm text-muted-foreground">• فعال‌سازی احراز هویت دو مرحله‌ای</p>
              <p className="text-sm text-muted-foreground">• مدیریت دستگاه‌های متصل</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>اشتراک و پرداخت</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">پلان فعلی:</p>
                <p className="text-lg font-bold">پیشرفته</p>
              </div>
              <Button variant="outline">مدیریت اشتراک</Button>
            </CardContent>
          </Card>
        </div>
      </Container>
    </Fragment>
  );
}
