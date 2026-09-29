'use client';

// Message bubble list + composer، عیناً هم‌سبک با live-chat-tab.tsx که از
// الگوی واقعی Metronic گرفته شده:
// vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/chat-sheet.tsx

import { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import { api } from '@/lib/axios';
import { getInitials } from '@/lib/helpers';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ArrowRight, Loader2, X } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

// همون فاصله‌ی poll که در live-chat-tab.tsx برای رصد echo وبهوک استفاده شده
const POLL_INTERVAL_MS = 2500;

function formatMessageTime(isoDate: string): string {
  return new DateObject({ date: new Date(isoDate), calendar: persian, locale: persian_fa }).format('HH:mm');
}

function formatMessageDate(isoDate: string): string {
  return new DateObject({ date: new Date(isoDate), calendar: persian, locale: persian_fa }).format('YYYY/MM/DD');
}

interface Message {
  id: string;
  message: string;
  sender_type: 'user' | 'agent';
  created_at: string;
}

interface TicketData {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  created_at: string;
  messages: Message[];
}

interface TicketDetailProps {
  ticketId: string;
  onBack: () => void;
}

export function TicketDetail({ ticketId, onBack }: TicketDetailProps) {
  const { t } = useTranslation();
  const [ticket, setTicket] = useState<TicketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    loadTicket();

    // اگر تیکت روی چت‌وود sync شده، پاسخ اپراتور از طریق وبهوک با تاخیر
    // می‌رسد — بدون poll کردن، مشتری پاسخ را فقط با رفرش دستی می‌دید
    const interval = setInterval(refreshTicket, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [ticketId]);

  useEffect(() => {
    scrollToBottom();
  }, [ticket?.messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const refreshTicket = async () => {
    try {
      const response = await api.get(`/api/v1/support-tickets/tickets/${ticketId}`);
      setTicket(response.data);
    } catch (error) {
      console.error('Failed to refresh ticket:', error);
    }
  };

  const loadTicket = async () => {
    setLoading(true);
    await refreshTicket();
    setLoading(false);
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || sending) return;

    setSending(true);
    try {
      await api.post(`/api/v1/support-tickets/tickets/${ticketId}/reply`, {
        message: replyText,
        sender_type: 'user',
      });
      
      setReplyText('');
      await loadTicket();
    } catch (error) {
      console.error('Failed to send reply:', error);
    } finally {
      setSending(false);
    }
  };

  const handleCloseTicket = async () => {
    if (!confirm(t('support.ticketDetail.closeConfirm'))) return;

    try {
      await api.post(`/api/v1/support-tickets/tickets/${ticketId}/close`);
      await loadTicket();
    } catch (error) {
      console.error('Failed to close ticket:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t('support.ticketDetail.notFound')}</p>
        <Button variant="outline" onClick={onBack} className="mt-4">
          {t('support.ticketDetail.back')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowRight className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h3 className="font-semibold">{ticket.subject}</h3>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={ticket.status === 'closed' ? 'secondary' : 'info'} appearance="light" size="sm">
              {ticket.status === 'open' ? t('support.status.open') : ticket.status === 'answered' ? t('support.status.answered') : t('support.status.closed')}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {formatMessageDate(ticket.created_at)}
            </span>
          </div>
        </div>
        {ticket.status !== 'closed' && (
          <Button variant="outline" size="sm" onClick={handleCloseTicket}>
            <X className="w-4 h-4 mr-2" />
            {t('support.ticketDetail.closeButton')}
          </Button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3.5">
        {/* توضیحات اولیه — همون پیام مشتری هنگام ثبت تیکت است */}
        <div className="flex items-end justify-end gap-3">
          <div className="flex flex-col gap-1 items-end">
            <div className="bg-primary text-primary-foreground text-sm font-medium p-3 rounded-lg shadow-xs whitespace-pre-wrap">
              {ticket.description}
            </div>
            <span className="text-xs text-muted-foreground">
              {formatMessageTime(ticket.created_at)}
            </span>
          </div>
          <Avatar className="size-9">
            <AvatarImage src={user?.avatar_url || undefined} alt="" />
            <AvatarFallback>{getInitials(user?.full_name, 2) || t('support.userInitialFallback')}</AvatarFallback>
          </Avatar>
        </div>

        {/* Messages */}
        {ticket.messages.map((message) =>
          message.sender_type === 'user' ? (
            <div key={message.id} className="flex items-end justify-end gap-3">
              <div className="flex flex-col gap-1 items-end">
                <div className="bg-primary text-primary-foreground text-sm font-medium p-3 rounded-lg shadow-xs whitespace-pre-wrap">
                  {message.message}
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatMessageTime(message.created_at)}
                </span>
              </div>
              <Avatar className="size-9">
                <AvatarImage src={user?.avatar_url || undefined} alt="" />
                <AvatarFallback>{getInitials(user?.full_name, 2) || t('support.userInitialFallback')}</AvatarFallback>
              </Avatar>
            </div>
          ) : (
            <div key={message.id} className="flex items-end gap-3">
              <Avatar className="size-9">
                <AvatarFallback>{t('support.agentInitial')}</AvatarFallback>
              </Avatar>
              <div className="flex flex-col gap-1">
                <div className="bg-accent/50 text-secondary-foreground text-sm font-medium p-3 rounded-lg shadow-xs whitespace-pre-wrap">
                  {message.message}
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatMessageTime(message.created_at)}
                </span>
              </div>
            </div>
          ),
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Reply Form — الگوی فوتر Metronic: آواتار شناور روی Input + دکمه‌ی ارسال، بدون پس‌زمینه/باکس اضافه */}
      {ticket.status !== 'closed' && (
        <div className="flex items-center gap-2 relative">
          <Avatar className="size-8 absolute start-3 top-1/2 -translate-y-1/2">
            <AvatarImage src={user?.avatar_url || undefined} alt="" />
            <AvatarFallback>{getInitials(user?.full_name, 2) || 'ش'}</AvatarFallback>
          </Avatar>
          <Input
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendReply();
              }
            }}
            placeholder={t('support.ticketDetail.replyPlaceholder')}
            className="w-full ps-13 pe-20 py-4 h-auto"
            disabled={sending}
          />
          <div className="absolute end-2 top-1/2 -translate-y-1/2">
            <Button
              onClick={handleSendReply}
              disabled={!replyText.trim() || sending}
              size="sm"
              variant="mono"
            >
              {sending ? <Loader2 className="size-4 animate-spin" /> : t('support.liveChat.sendButton')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
