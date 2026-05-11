'use client';

import { Fragment, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast, Toaster } from 'sonner';
import { Container } from '@/components/common/container';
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
      toast.success('تنظیمات ذخیره شد');
    } catch (error: any) {
      toast.error(error.message || 'خطا در ذخیره تنظیمات');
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
                  <Input type="email" value={email} disabled className="bg-gray-50" />
                  <p className="text-xs text-gray-500 mt-1">ایمیل قابل تغییر نیست</p>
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
              <p className="text-sm text-gray-600">• فعال‌سازی احراز هویت دو مرحله‌ای</p>
              <p className="text-sm text-gray-600">• مدیریت دستگاه‌های متصل</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>اشتراک و پرداخت</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-600">پلان فعلی:</p>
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
