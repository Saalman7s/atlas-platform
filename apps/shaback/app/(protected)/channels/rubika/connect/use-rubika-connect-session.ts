import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';

const POLL_INTERVAL_MS = 3000;

type SessionStatus = 'idle' | 'pending' | 'matched' | 'expired' | 'error';

interface MatchedInfo {
  chatId: string;
  channelTitle: string | null;
  channelUsername: string | null;
}

export function useRubikaConnectSession() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<SessionStatus>('idle');
  const [code, setCode] = useState('');
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [matched, setMatched] = useState<MatchedInfo | null>(null);
  const [error, setError] = useState('');
  const sessionIdRef = useRef('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const poll = useCallback(async () => {
    if (!sessionIdRef.current) return;
    try {
      const { data } = await api.get(
        `/api/v1/channels/rubika/connect-sessions/${sessionIdRef.current}`,
      );
      if (data.status === 'matched') {
        setMatched({
          chatId: data.chat_id,
          channelTitle: data.channel_title,
          channelUsername: data.channel_username,
        });
        setStatus('matched');
        stopPolling();
      } else if (data.status === 'expired') {
        setStatus('expired');
        stopPolling();
      }
    } catch (err) {
      // Transient poll failures shouldn't kill the session — keep retrying
      // until it actually expires.
      console.error('rubika connect session poll failed', err);
    }
  }, [stopPolling]);

  const start = useCallback(async () => {
    stopPolling();
    setError('');
    setMatched(null);
    try {
      const { data } = await api.post('/api/v1/channels/rubika/connect-sessions');
      sessionIdRef.current = data.session_id;
      setCode(data.code);
      setExpiresAt(Date.now() + data.expires_in * 1000);
      setStatus('pending');
      intervalRef.current = setInterval(poll, POLL_INTERVAL_MS);
    } catch (err) {
      setError(getErrorMessage(err, t('channels.platforms.rubika.connect.sessionCreateError')));
      setStatus('error');
    }
  }, [poll, stopPolling, t]);

  useEffect(() => stopPolling, [stopPolling]);

  return { status, code, expiresAt, matched, error, start, checkNow: poll };
}
