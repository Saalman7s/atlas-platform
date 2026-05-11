'use client';

import { Fragment, useState } from 'react';
import { useSMSTemplates, useSendSMS } from '@/hooks/useAPI';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast, Toaster } from 'sonner';
import { Send } from 'lucide-react';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading } from '@/layouts/main/components/toolbar';

export default function SMSPage() {
  const { data: templatesData, isLoading } = useSMSTemplates();
  const sendSMS = useSendSMS();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);

  const templates = templatesData?.templates || [];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!phoneNumber.trim()) {
      toast.error('لطفا شماره تماس را وارد کنید');
      return;
    }

    if (!message.trim() && !selectedTemplate) {
      toast.error('لطفا متن پیامک یا الگو را انتخاب کنید');
      return;
    }

    try {
      await sendSMS.mutateAsync({
        phoneNumber,
        ...(selectedTemplate ? { templateId: selectedTemplate } : { message }),
      });
      toast.success('پیامک ارسال شد');
      setPhoneNumber('');
      setMessage('');
      setSelectedTemplate(null);
    } catch (error: any) {
      toast.error(error.message || 'خطا در ارسال پیامک');
    }
  };

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading title="ارسال پیامک" description="ارسال پیامک به مشتریان" />
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>ارسال پیامک جدید</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSend} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">شماره تماس</label>
                  <Input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="989xxxxxxxxx"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">الگو</label>
                  <select
                    value={selectedTemplate || ''}
                    onChange={(e) => setSelectedTemplate(e.target.value || null)}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="">-- الگویی انتخاب نشده --</option>
                    {templates.map((t: any) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">متن پیامک</label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="متن پیامک را وارد کنید"
                    className="w-full px-3 py-2 border rounded-lg h-32 resize-none"
                    disabled={!!selectedTemplate}
                  />
                </div>

                <Button type="submit" disabled={sendSMS.isPending} className="w-full gap-2">
                  {sendSMS.isPending ? (
                    'درحال ارسال...'
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      ارسال پیامک
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {!isLoading && templates.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>الگوهای ذخیره‌شده</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {templates.map((t: any) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        setSelectedTemplate(t.id);
                        setMessage('');
                      }}
                      className={`block w-full p-3 text-left text-sm rounded-lg border transition ${
                        selectedTemplate === t.id
                          ? 'border-primary bg-primary/5'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <p className="font-medium">{t.name}</p>
                      <p className="text-xs text-gray-600 mt-1 line-clamp-2">{t.content}</p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </Container>
    </Fragment>
  );
}
