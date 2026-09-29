'use client';

// Message bubble list + composer adapted from Metronic's chat panel:
// vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/chat-sheet.tsx

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import { api } from '@/lib/axios';
import { getInitials } from '@/lib/helpers';
import { useAuthStore } from '@/store/authStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { MessageCircle, Loader2, Check, CheckCheck } from 'lucide-react';
import { CreateTicketForm } from './create-ticket-form';

function formatMessageTime(isoDate: string): string {
  return new DateObject({ date: new Date(isoDate), calendar: persian, locale: persian_fa }).format('HH:mm');
}

// پیامی که وقتی اپراتور مدتی طولانی پاسخ ندهد، به‌جای اپراتور در چت نشان داده می‌شود —
// به‌جای نمایش شمارنده‌ی ثانیه به کاربر (که حس منفی القا می‌کند)
function getDelayedResponseNotice(t: TFunction) {
  return t('support.liveChat.delayedResponseNotice');
}

const TIMEOUT_SECONDS = parseInt(process.env.NEXT_PUBLIC_SUPPORT_TIMEOUT || '300000') / 1000;
const POLL_INTERVAL_MS = 2500;

interface ChatMessage {
  id: string;
  sender_type: 'user' | 'agent';
  message: string;
  created_at: string;
}

interface PendingMessage {
  clientId: string;
  message: string;
  created_at: string;
  status: 'sending' | 'sent';
}

export function LiveChatTab() {
  const { t } = useTranslation();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pendingMessages, setPendingMessages] = useState<PendingMessage[]>([]);
  const [waitTime, setWaitTime] = useState(0);
  const [showTicketForm, setShowTicketForm] = useState(false);
  const [operatorResponded, setOperatorResponded] = useState(false);
  const [operatorLastSeenAt, setOperatorLastSeenAt] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [checkingActive, setCheckingActive] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const user = useAuthStore((s) => s.user);

  // چت باز شده رو resume کن — بدون این، بستن و باز کردن دوباره‌ی شیت
  // گفتگو رو گم می‌کرد چون conversationId فقط state محلی کامپوننت بود
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await api.get('/api/v1/support-tickets/chat/active');
        if (!cancelled) setConversationId(response.data.id);
      } catch {
        // هیچ چت بازی وجود نداره — صفحه‌ی «شروع چت» نمایش داده می‌شود
      } finally {
        if (!cancelled) setCheckingActive(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!conversationId) return;

    checkChatStatus(conversationId);
    loadMessages(conversationId);

    const interval = setInterval(() => {
      checkChatStatus(conversationId);
      loadMessages(conversationId);
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingMessages]);

  const checkChatStatus = async (convId: string) => {
    try {
      const response = await api.get(`/api/v1/support-tickets/chat/${convId}/status`);
      const data = response.data;

      setOperatorResponded(data.operator_responded);
      setWaitTime(data.wait_time_seconds);
      setOperatorLastSeenAt(data.operator_last_seen_at ?? null);
    } catch (error) {
      console.error('Failed to check chat status:', error);
    }
  };

  const loadMessages = async (convId: string) => {
    try {
      const response = await api.get(`/api/v1/support-tickets/chat/${convId}/messages`);
      const fetched: ChatMessage[] = response.data;
      setMessages(fetched);
      // پیام‌های موقتی که echo واقعی‌شان از وبهوک رسیده رو از لیست pending حذف کن
      setPendingMessages((prev) =>
        prev.filter((p) => !fetched.some((m) => m.sender_type === 'user' && m.message === p.message)),
      );
    } catch (error) {
      console.error('Failed to load chat messages:', error);
    }
  };

  const handleStartChat = async () => {
    setStarting(true);
    try {
      const response = await api.post('/api/v1/support-tickets/chat/start');
      const conversation = response.data;

      setConversationId(conversation.id);
      setWaitTime(0);
      setMessages([]);
      setPendingMessages([]);
    } catch (error) {
      console.error('Failed to start chat:', error);
    } finally {
      setStarting(false);
    }
  };

  const handleSendMessage = async () => {
    if (!replyText.trim() || sending || !conversationId) return;

    const text = replyText.trim();
    const clientId = `pending-${Date.now()}`;
    setReplyText('');
    setSending(true);
    // پیام رو فوری روی صفحه نشون بده (وضعیت «در حال ارسال»)، به‌جای صبر کردن
    // برای رفت‌وبرگشت webhook که چند ثانیه طول می‌کشد
    setPendingMessages((prev) => [
      ...prev,
      { clientId, message: text, created_at: new Date().toISOString(), status: 'sending' },
    ]);
    try {
      await api.post(`/api/v1/support-tickets/chat/${conversationId}/messages`, { message: text });
      setPendingMessages((prev) =>
        prev.map((p) => (p.clientId === clientId ? { ...p, status: 'sent' } : p)),
      );
      await loadMessages(conversationId);
    } catch (error) {
      console.error('Failed to send chat message:', error);
      setPendingMessages((prev) => prev.filter((p) => p.clientId !== clientId));
      setReplyText(text);
      toast.error(t('support.liveChat.sendError'));
    } finally {
      setSending(false);
    }
  };

  const allowTicketCreation = waitTime >= TIMEOUT_SECONDS && !operatorResponded;

  if (showTicketForm) {
    return (
      <CreateTicketForm
        conversationId={conversationId}
        onSuccess={() => {
          setShowTicketForm(false);
          setConversationId(null);
        }}
        onCancel={() => setShowTicketForm(false)}
      />
    );
  }

  if (checkingActive) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!conversationId) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
          <MessageCircle className="w-16 h-16 text-muted-foreground" />
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">{t('support.liveChat.startHeading')}</h3>
            <p className="text-muted-foreground mb-4">
              {t('support.liveChat.startDescription')}
            </p>
          </div>
          <Button onClick={handleStartChat} size="lg" disabled={starting}>
            {starting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              t('support.liveChat.startButton')
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-3.5">
        {messages.length === 0 && pendingMessages.length === 0 && !allowTicketCreation && (
          <div className="text-center text-muted-foreground py-8">
            <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">{t('support.liveChat.emptyPrompt')}</p>
          </div>
        )}
        {messages.map((message) =>
          message.sender_type === 'user' ? (
            <div key={message.id} className="flex items-end justify-end gap-3">
              <div className="flex flex-col gap-1 items-end">
                <div className="bg-primary text-primary-foreground text-sm font-medium p-3 rounded-lg shadow-xs whitespace-pre-wrap">
                  {message.message}
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">
                    {formatMessageTime(message.created_at)}
                  </span>
                  {operatorLastSeenAt && new Date(message.created_at) <= new Date(operatorLastSeenAt) ? (
                    <CheckCheck className="size-3.5 text-primary" />
                  ) : (
                    <Check className="size-3.5 text-muted-foreground" />
                  )}
                </div>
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

        {/* پیام‌های در حال ارسال — فوری نمایش داده می‌شوند، بدون صبر برای echo وبهوک */}
        {pendingMessages.map((pending) => (
          <div key={pending.clientId} className="flex items-end justify-end gap-3">
            <div className="flex flex-col gap-1 items-end">
              <div className="bg-primary text-primary-foreground text-sm font-medium p-3 rounded-lg shadow-xs whitespace-pre-wrap opacity-80">
                {pending.message}
              </div>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground">
                  {formatMessageTime(pending.created_at)}
                </span>
                {pending.status === 'sending' ? (
                  <Loader2 className="size-3.5 text-muted-foreground animate-spin" />
                ) : (
                  <Check className="size-3.5 text-muted-foreground" />
                )}
              </div>
            </div>
            <Avatar className="size-9">
              <AvatarImage src={user?.avatar_url || undefined} alt="" />
              <AvatarFallback>{getInitials(user?.full_name, 2) || t('support.userInitialFallback')}</AvatarFallback>
            </Avatar>
          </div>
        ))}

        {/* اپراتور مدتی پاسخ نداده — به‌جای شمارنده‌ی ثانیه، یک پیام از طرف پشتیبانی */}
        {allowTicketCreation && (
          <div className="flex items-end gap-3">
            <Avatar className="size-9">
              <AvatarFallback>{t('support.agentInitial')}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-2 items-start">
              <div className="bg-accent/50 text-secondary-foreground text-sm font-medium p-3 rounded-lg shadow-xs whitespace-pre-wrap max-w-full">
                {getDelayedResponseNotice(t)}
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowTicketForm(true)}>
                {t('support.liveChat.createTicketButton')}
              </Button>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Reply Form — عیناً فوتر chat-sheet.tsx: آواتار شناور روی Input + دکمه‌ی ارسال، بدون پس‌زمینه/باکس اضافه */}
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
              handleSendMessage();
            }
          }}
          placeholder={t('support.liveChat.replyPlaceholder')}
          className="w-full ps-13 pe-20 py-4 h-auto"
          disabled={sending}
        />
        <div className="absolute end-2 top-1/2 -translate-y-1/2">
          <Button
            onClick={handleSendMessage}
            disabled={!replyText.trim() || sending}
            size="sm"
            variant="mono"
          >
            {sending ? <Loader2 className="size-4 animate-spin" /> : t('support.liveChat.sendButton')}
          </Button>
        </div>
      </div>
    </div>
  );
}
