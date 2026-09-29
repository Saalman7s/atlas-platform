import { ReactElement } from 'react';
import {
  KeyRound,
  Laptop,
  Lock,
  Monitor,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
} from 'lucide-react';

export interface EventType {
  icon: ReactElement;
  label: string;
}

export interface Severity {
  label: string;
  variant:
    | 'secondary'
    | 'primary'
    | 'destructive'
    | 'success'
    | 'info'
    | 'warning'
    | null
    | undefined;
}

export interface DeviceInfo {
  icon: ReactElement;
  name: string;
  browser: string;
}

export interface AuditLog {
  id: string;
  auth_method: string;
  success: boolean;
  failure_reason?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}

export interface IData {
  id: string;
  timestamp: string;
  eventType: EventType;
  actionTaken: string;
  sourceIp: string;
  device: DeviceInfo;
  severity: Severity;
}

// These helpers live outside any component, so `t` is threaded through as an
// argument; calling t() at module scope would freeze the strings at import time.
export type TFunc = (key: string, options?: Record<string, unknown>) => string;

export const getMethodLabels = (t: TFunc): Record<string, string> => ({
  sms_otp: t('account.security.log.methods.sms_otp'),
  bale_otp: t('account.security.log.methods.bale_otp'),
  password: t('account.security.log.methods.password'),
  gap_oauth: t('account.security.log.methods.gap_oauth'),
  email: t('account.security.log.methods.email'),
});

export const parseUserAgent = (
  userAgent: string | null,
  t: TFunc,
): DeviceInfo => {
  const unknown = t('account.security.common.unknown');
  if (!userAgent) {
    return {
      icon: <Monitor className="text-lg text-muted-foreground" />,
      name: unknown,
      browser: unknown,
    };
  }

  const ua = userAgent.toLowerCase();

  // Detect device type
  let icon: ReactElement;
  let deviceName = t('account.security.common.desktop');

  if (ua.includes('iphone')) {
    icon = <Smartphone className="text-lg text-muted-foreground" />;
    deviceName = 'iPhone';
  } else if (ua.includes('ipad')) {
    icon = <Tablet className="text-lg text-muted-foreground" />;
    deviceName = 'iPad';
  } else if (ua.includes('android') && ua.includes('mobile')) {
    icon = <Smartphone className="text-lg text-muted-foreground" />;
    deviceName = 'Android';
  } else if (ua.includes('android')) {
    icon = <Tablet className="text-lg text-muted-foreground" />;
    deviceName = 'Android Tablet';
  } else if (ua.includes('macintosh') || ua.includes('mac os')) {
    icon = <Monitor className="text-lg text-muted-foreground" />;
    deviceName = 'Mac';
  } else if (ua.includes('windows')) {
    icon = <Laptop className="text-lg text-muted-foreground" />;
    deviceName = 'Windows';
  } else if (ua.includes('linux')) {
    icon = <Laptop className="text-lg text-muted-foreground" />;
    deviceName = 'Linux';
  } else {
    icon = <Monitor className="text-lg text-muted-foreground" />;
  }

  // Detect browser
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

  // Detect OS for browser string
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

export const getEventTypeFromMethod = (
  method: string,
  success: boolean,
  t: TFunc,
): EventType => {
  if (!success) {
    return {
      icon: <ShieldAlert size={16} className="text-destructive" />,
      label: t('account.security.log.events.loginFailed'),
    };
  }

  const methodLabels = getMethodLabels(t);

  switch (method) {
    case 'sms_otp':
      return {
        icon: <KeyRound size={16} className="text-yellow-400" />,
        label: methodLabels[method],
      };
    case 'bale_otp':
      return {
        icon: <KeyRound size={16} className="text-primary" />,
        label: methodLabels[method],
      };
    case 'password':
      return {
        icon: <Lock size={16} className="text-green-500" />,
        label: t('account.security.log.events.loginPassword'),
      };
    case 'gap_oauth':
      return {
        icon: <ShieldCheck size={16} className="text-green-500" />,
        label: t('account.security.log.events.loginGap'),
      };
    default:
      return {
        icon: <ShieldCheck size={16} className="text-green-500" />,
        label: t('account.security.log.events.loginSuccess'),
      };
  }
};

export const getSeverity = (success: boolean, t: TFunc): Severity => {
  if (!success) {
    return {
      label: t('account.security.log.severity.high'),
      variant: 'warning',
    };
  }
  return {
    label: t('account.security.log.severity.low'),
    variant: 'success',
  };
};

export const formatDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
};

export const mapAuditLogToIData = (log: AuditLog, t: TFunc): IData => {
  const eventType = getEventTypeFromMethod(log.auth_method, log.success, t);
  const severity = getSeverity(log.success, t);
  const device = parseUserAgent(log.user_agent || null, t);

  let actionTaken = log.success
    ? t('account.security.log.actions.loggedIn')
    : t('account.security.log.actions.blocked');
  if (!log.success && log.failure_reason) {
    actionTaken = log.failure_reason;
  }

  return {
    id: log.id,
    timestamp: formatDateTime(log.created_at),
    eventType,
    actionTaken,
    sourceIp: log.ip_address || '—',
    device,
    severity,
  };
};
