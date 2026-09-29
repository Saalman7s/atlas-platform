import { ReactElement } from 'react';
import { Laptop, Monitor, Smartphone, Tablet } from 'lucide-react';

export interface DeviceInfo {
  icon: ReactElement;
  name: string;
  browser: string;
}

export interface UserSession {
  id: string;
  jti: string;
  auth_method: string;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  is_current: boolean;
}

export interface IData {
  id: string;
  device: DeviceInfo;
  ipAddress: string;
  location: string;
  added: string;
  lastSession: string;
  customName?: string;
  isCurrent: boolean;
}

// These helpers live outside any component, so `t` is threaded through as an
// argument; calling t() at module scope would freeze the strings at import time.
export type TFunc = (key: string, options?: Record<string, unknown>) => string;

export const parseUserAgent = (
  userAgent: string | null,
  t: TFunc,
): DeviceInfo => {
  const unknown = t('account.security.common.unknown');
  if (!userAgent) {
    return {
      icon: <Monitor className="text-xl text-muted-foreground" />,
      name: unknown,
      browser: unknown,
    };
  }

  const ua = userAgent.toLowerCase();

  let icon: ReactElement;
  let deviceName = t('account.security.common.desktop');

  if (ua.includes('iphone')) {
    icon = <Smartphone className="text-xl text-muted-foreground" />;
    deviceName = 'iPhone';
  } else if (ua.includes('ipad')) {
    icon = <Tablet className="text-xl text-muted-foreground" />;
    deviceName = 'iPad';
  } else if (ua.includes('android') && ua.includes('mobile')) {
    icon = <Smartphone className="text-xl text-muted-foreground" />;
    deviceName = 'Android';
  } else if (ua.includes('android')) {
    icon = <Tablet className="text-xl text-muted-foreground" />;
    deviceName = 'Android Tablet';
  } else if (ua.includes('macintosh') || ua.includes('mac os')) {
    icon = <Monitor className="text-xl text-muted-foreground" />;
    deviceName = 'Mac';
  } else if (ua.includes('windows')) {
    icon = <Laptop className="text-xl text-muted-foreground" />;
    deviceName = 'Windows';
  } else if (ua.includes('linux')) {
    icon = <Laptop className="text-xl text-muted-foreground" />;
    deviceName = 'Linux';
  } else {
    icon = <Monitor className="text-xl text-muted-foreground" />;
  }

  let browser = unknown;
  if (ua.includes('edg/') || ua.includes('edge')) {
    browser = 'Edge';
  } else if (ua.includes('chrome') && !ua.includes('edg')) {
    browser = 'Chrome';
  } else if (ua.includes('safari') && !ua.includes('chrome')) {
    browser = 'Safari';
  } else if (ua.includes('firefox')) {
    browser = 'Firefox';
  } else if (ua.includes('opera') || ua.includes('opr/')) {
    browser = 'Opera';
  }

  let os = '';
  if (ua.includes('windows')) {
    os = 'Windows';
  } else if (ua.includes('mac os')) {
    os = 'macOS';
  } else if (ua.includes('linux')) {
    os = 'Linux';
  } else if (ua.includes('android')) {
    os = 'Android';
  } else if (ua.includes('iphone') || ua.includes('ipad')) {
    os = 'iOS';
  }

  const browserString = os ? `${browser} ${os}` : browser;

  return {
    icon,
    name: deviceName,
    browser: browserString,
  };
};

export const formatRelativeTime = (dateString: string, t: TFunc): string => {
  const R = 'account.security.common.relative.';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return t(`${R}justNow`);
  if (diffMins < 60) return t(`${R}minutes`, { count: diffMins });
  if (diffHours < 24) return t(`${R}hours`, { count: diffHours });
  if (diffDays < 30) return t(`${R}days`, { count: diffDays });

  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};

export const mapSessionToIData = (session: UserSession, t: TFunc): IData => {
  const device = parseUserAgent(session.user_agent, t);

  return {
    id: session.id,
    device,
    ipAddress: session.ip_address || '—',
    location: t('account.security.common.iran'),
    added: formatRelativeTime(session.created_at, t),
    lastSession: formatDate(session.last_seen_at),
    isCurrent: session.is_current,
  };
};
