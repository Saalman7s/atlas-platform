'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowRight, Loader2 } from 'lucide-react';

interface CreateTicketFormProps {
  conversationId?: string | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function CreateTicketForm({ conversationId, onSuccess, onCancel }: CreateTicketFormProps) {
  const { t } = useTranslation();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!subject.trim() || subject.length < 3) {
      newErrors.subject = t('support.createTicketForm.subjectMinLength');
    }

    if (!description.trim() || description.length < 10) {
      newErrors.description = t('support.createTicketForm.descriptionMinLength');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);
    try {
      await api.post('/api/v1/support-tickets/tickets', {
        subject: subject.trim(),
        description: description.trim(),
        priority,
        source: conversationId ? 'chat_timeout' : 'manual',
        conversation_id: conversationId || undefined,
      });

      onSuccess();
    } catch (error: any) {
      console.error('Failed to create ticket:', error);
      if (error.response?.data?.detail) {
        setErrors({ form: error.response.data.detail });
      } else {
        setErrors({ form: t('support.createTicketForm.genericError') });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <ArrowRight className="w-5 h-5" />
        </Button>
        <h3 className="text-lg font-semibold">{t('support.createTicketForm.heading')}</h3>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 flex-1">
        {errors.form && (
          <Card className="border-destructive">
            <CardContent className="py-3">
              <p className="text-sm text-destructive">{errors.form}</p>
            </CardContent>
          </Card>
        )}

        <div className="space-y-2">
          <Label htmlFor="subject">{t('support.createTicketForm.subjectLabel')}</Label>
          <Input
            id="subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={t('support.createTicketForm.subjectPlaceholder')}
            disabled={loading}
            className={errors.subject ? 'border-destructive' : ''}
          />
          {errors.subject && (
            <p className="text-sm text-destructive">{errors.subject}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="priority">{t('support.createTicketForm.priorityLabel')}</Label>
          <Select value={priority} onValueChange={(v: any) => setPriority(v)} disabled={loading}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">{t('support.priority.low')}</SelectItem>
              <SelectItem value="normal">{t('support.priority.normal')}</SelectItem>
              <SelectItem value="high">{t('support.priority.high')}</SelectItem>
              <SelectItem value="urgent">{t('support.priority.urgent')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 flex-1 flex flex-col">
          <Label htmlFor="description">{t('support.createTicketForm.descriptionLabel')}</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('support.createTicketForm.descriptionPlaceholder')}
            disabled={loading}
            className={`flex-1 min-h-[120px] ${errors.description ? 'border-destructive' : ''}`}
          />
          {errors.description && (
            <p className="text-sm text-destructive">{errors.description}</p>
          )}
        </div>

        <div className="flex gap-2 justify-end">
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
            {t('common.buttons.cancel')}
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {t('support.createTicketForm.creating')}
              </>
            ) : (
              t('support.createTicketForm.submit')
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
