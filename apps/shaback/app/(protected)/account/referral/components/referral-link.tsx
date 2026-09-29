// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/team-members/components/invite-with-link.tsx
'use client';

import { useEffect, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input, InputWrapper } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/axios';
import { toast } from 'sonner';

interface ReferralCodeData {
  code: string;
  referral_link: string;
  created_at: string;
}

export function ReferralLink() {
  const { t } = useTranslation();
  const [referralData, setReferralData] = useState<ReferralCodeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchReferralCode = async () => {
      try {
        const response = await api.get('/api/v1/referrals/my-code');
        setReferralData(response.data);
      } catch (error) {
        console.error('Failed to fetch referral code:', error);
        toast.error(t('account.referral.link.fetchError'));
      } finally {
        setLoading(false);
      }
    };

    fetchReferralCode();
  }, []);

  const handleCopy = async () => {
    if (!referralData) return;

    const fullLink = `${window.location.origin}${referralData.referral_link}`;

    try {
      await navigator.clipboard.writeText(fullLink);
      setCopied(true);
      toast.success(t('account.referral.link.copySuccess'));
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error(t('account.referral.link.copyError'));
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('account.referral.link.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-muted-foreground">
            {t('common.messages.loading')}
          </div>
        </CardContent>
      </Card>
    );
  }

  const fullLink = referralData
    ? `${window.location.origin}${referralData.referral_link}`
    : '';

  return (
    <Card>
      <CardHeader id="invite_with_link">
        <CardTitle>{t('account.referral.link.title')}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="flex items-baseline flex-wrap lg:flex-nowrap gap-2.5">
          <Label className="flex w-full max-w-32">{t('account.referral.link.linkLabel')}</Label>
          <div className="flex flex-col items-start grow gap-5">
            <InputWrapper>
              <Input type="text" value={fullLink} readOnly />
              <Button
                variant="dim"
                mode="icon"
                className="-me-2"
                onClick={handleCopy}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </Button>
            </InputWrapper>
            <div className="bg-light p-4 rounded-lg border border-gray-200">
              <div className="text-sm font-medium text-gray-700 mb-1">
                {t('account.referral.link.codeLabel')}
              </div>
              <div className="text-xl font-semibold text-primary">
                {referralData?.code}
              </div>
            </div>
          </div>
        </div>
        <p className="text-foreground text-sm">
          {t('account.referral.link.shareHint')}
        </p>
      </CardContent>
    </Card>
  );
}
