'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { RiErrorWarningFill } from '@remixicon/react';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';
import { useAuthStore } from '@/store/authStore';
import { setSessionCookie } from '@/lib/session-cookie';
import { ScreenLoader } from '@/components/common/screen-loader';
import { useEitaa } from '@/providers/eitaa-provider';
import { appToast } from '@/components/common/app-toast';

export default function EitaaLandingPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { webApp, isEitaaEnvironment, isReady } = useEitaa();
  const [status, setStatus] = useState<'loading' | 'no-sdk' | 'error' | 'requesting-phone' | 'logging-in'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [showPhoneDialog, setShowPhoneDialog] = useState(false);
  const [phoneParseError, setPhoneParseError] = useState(false);
  const [currentInitData, setCurrentInitData] = useState<string>('');

  useEffect(() => {
    if (!isReady) return;

    if (!isEitaaEnvironment || !webApp) {
      setStatus('no-sdk');
      return;
    }

    const initData = webApp.initData;
    if (!initData) {
      setStatus('error');
      setErrorMessage(t('auth.eitaa.initDataNotReceived'));
      return;
    }

    setCurrentInitData(initData);

    // ابتدا چک می‌کنیم آیا کاربر قبلاً ثبت‌نام کرده
    checkUserExists(initData);
  }, [isReady, isEitaaEnvironment, webApp]);

  const checkUserExists = async (initData: string) => {
    try {
      setStatus('logging-in');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const eitaaApi = axios.create({ baseURL: apiUrl });

      // ابتدا بدون شماره تلاش می‌کنیم
      const { data } = await eitaaApi.post('/api/v1/auth/eitaa', {
        init_data: initData,
        phone_number: undefined
      });

      // اگر موفق شد، یعنی کاربر قبلاً ثبت‌نام کرده
      handleLoginSuccess(data);
    } catch (error: any) {
      // اگر خطا خورد، ممکن است کاربر جدید باشد یا خطای دیگری باشد
      const errorDetail = error.response?.data?.detail;
      if (errorDetail === 'phone_required' || error.response?.status === 400) {
        // کاربر جدید است - دایالوگ شماره را نشان بده
        setStatus('requesting-phone');
        setShowPhoneDialog(true);
      } else {
        // خطای دیگری رخ داده
        setStatus('error');
        setErrorMessage(error.response?.data?.detail || t('auth.eitaa.loginError'));
      }
    }
  };

  const handleEitaaLogin = async (initData: string, phoneNumber?: string, allowNoPhone: boolean = false) => {
    try {
      setStatus('logging-in');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const eitaaApi = axios.create({ baseURL: apiUrl });

      const { data } = await eitaaApi.post('/api/v1/auth/eitaa', {
        init_data: initData,
        phone_number: phoneNumber,
        allow_no_phone: allowNoPhone
      });

      handleLoginSuccess(data);
    } catch (error: any) {
      setStatus('error');
      setErrorMessage(error.response?.data?.detail || t('auth.eitaa.loginError'));
    }
  };

  const handleLoginSuccess = (data: any) => {
    try {
      if (data.token) {
        setStatus('logging-in');
        localStorage.setItem('access_token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        void setSessionCookie(data.token);
        useAuthStore.setState({
          token: data.token,
          user: data.user,
          isNewUser: data.is_new_user ?? false,
        });

        // اگر بدون شماره لاگین شد، اخطار نشون بده
        if (data.needs_phone) {
          appToast.warning(
            t('auth.eitaa.noPhoneTitle'),
            t('auth.eitaa.noPhoneDescription'),
            6000
          );
        }

        // replace (نه push) تا صفحه لاگین ایتا در تاریخچه نماند
        router.replace(data.is_new_user ? '/welcome' : '/dashboard');
      } else {
        setStatus('error');
        setErrorMessage(t('auth.eitaa.invalidResponse'));
      }
    } catch {
      setStatus('error');
      setErrorMessage(t('auth.eitaa.loginProcessError'));
    }
  };

  // ساختار پاسخ requestContact بین نسخه‌های ایتا می‌تواند فرق کند — هم
  // data.response (query string با contact=...) و هم data.contact.phone_number
  // پشتیبانی می‌شوند. اگر isOk=true ولی هیچ‌کدام قابل تشخیص نبود، این یک خطای
  // parse واقعی است (نه انصراف کاربر) — به‌جای ادامه بی‌صدا بدون شماره، خطا و
  // دکمه تلاش مجدد نشان داده می‌شود.
  const extractPhoneFromContact = (data: any): string | null => {
    if (data?.contact?.phone_number) {
      return data.contact.phone_number;
    }
    if (data?.response && data.response.length) {
      try {
        const params = new URLSearchParams(data.response);
        const contactJson = params.get('contact');
        if (contactJson) {
          const contactData = JSON.parse(contactJson);
          return contactData.phone || null;
        }
      } catch {
        return null;
      }
    }
    return null;
  };

  const handlePhoneRequest = () => {
    if (!webApp) return;
    setPhoneParseError(false);

    webApp.requestContact((isOk: boolean, data: any) => {
      setShowPhoneDialog(false);

      if (!isOk) {
        // کاربر آگاهانه لغو کرد — بدون شماره ادامه بده
        handleEitaaLogin(currentInitData, undefined, true);
        return;
      }

      const extractedPhone = extractPhoneFromContact(data);
      if (extractedPhone) {
        handleEitaaLogin(currentInitData, extractedPhone);
        return;
      }

      // isOk=true ولی شماره قابل استخراج نبود — خطای parse واقعی
      setPhoneParseError(true);
      setShowPhoneDialog(true);
    });
  };

  const handleCancelPhone = () => {
    setShowPhoneDialog(false);
    // کاربر دکمه انصراف را زد - بدون شماره ادامه بده (با allow_no_phone=true)
    handleEitaaLogin(currentInitData, undefined, true);
  };

  if (status === 'loading' || status === 'logging-in') {
    return <ScreenLoader />;
  }

  if (status === 'no-sdk') {
    return (
      <div className="flex flex-col items-center space-y-5 py-10">
        <div className="mb-5">
          <div className="size-20 rounded-full bg-primary/10 flex items-center justify-center">
            <RiErrorWarningFill className="size-10 text-primary" />
          </div>
        </div>

        <h3 className="text-lg font-medium text-center mb-3">
          {t('auth.eitaa.accessOnlyViaEitaa')}
        </h3>

        <div className="text-sm text-center text-muted-foreground mb-7">
          {t('auth.eitaa.accessViaApp')}
        </div>

        <Link href="et://resolve?domain=shaback_app" className="w-full">
          <Button variant="primary" className="w-full">
            {t('auth.eitaa.openApp')}
          </Button>
        </Link>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex flex-col items-center space-y-5 py-10">
        <div className="mb-5">
          <div className="size-20 rounded-full bg-destructive/10 flex items-center justify-center">
            <RiErrorWarningFill className="size-10 text-destructive" />
          </div>
        </div>

        <h3 className="text-lg font-medium text-center mb-3">
          {t('auth.eitaa.errorTitle')}
        </h3>

        <Alert variant="destructive" className="w-full">
          <AlertIcon>
            <RiErrorWarningFill />
          </AlertIcon>
          <AlertTitle>{errorMessage}</AlertTitle>
        </Alert>

        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            setStatus('loading');
            if (webApp?.initData) {
              handleEitaaLogin(webApp.initData);
            }
          }}
        >
          {t('auth.eitaa.retryButton')}
        </Button>
      </div>
    );
  }

  return (
    <>
      <Dialog open={showPhoneDialog} onOpenChange={setShowPhoneDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('auth.eitaa.phoneAccessTitle')}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p className="text-sm text-muted-foreground mb-3">
              {t('auth.eitaa.phoneAccessDescription')}
            </p>
            {phoneParseError && (
              <Alert variant="destructive" className="mb-3">
                <AlertIcon>
                  <RiErrorWarningFill />
                </AlertIcon>
                <AlertTitle className="text-xs">
                  {t('auth.eitaa.phoneParseError')}
                </AlertTitle>
              </Alert>
            )}
            <Alert variant="warning" className="mt-3">
              <AlertIcon>
                <RiErrorWarningFill />
              </AlertIcon>
              <AlertTitle className="text-xs">
                {t('auth.eitaa.phoneWarning')}
              </AlertTitle>
            </Alert>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancelPhone}>
              {t('auth.eitaa.continueWithoutPhone')}
            </Button>
            <Button variant="primary" onClick={handlePhoneRequest}>
              {t('auth.eitaa.sharePhone')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
