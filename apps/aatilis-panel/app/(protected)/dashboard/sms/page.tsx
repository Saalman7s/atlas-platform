'use client';

import { Fragment, useState } from 'react';
import { useSMSTemplates, useSendSMS } from '@/hooks/useAPI';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { Button } from '@atlas/ui';
import { Input } from '@atlas/ui';
import { Textarea } from '@atlas/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui';
import { toast, Toaster } from 'sonner';
import { Send } from 'lucide-react';
import { Container } from '@atlas/ui';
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
                  <Select
                    value={selectedTemplate ?? 'none'}
                    onValueChange={(value) => setSelectedTemplate(value === 'none' ? null : value)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="-- الگویی انتخاب نشده --" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">-- الگویی انتخاب نشده --</SelectItem>
                      {templates.map((t: any) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">متن پیامک</label>
                  <Textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="متن پیامک را وارد کنید"
                    className="h-32 resize-none"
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
                          : 'border-border hover:bg-muted'
                      }`}
                    >
                      <p className="font-medium">{t.name}</p>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{t.content}</p>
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
