'use client';

import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useCheckDomain, useRegisterDomain } from '@/hooks/useAPI';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
} from '@/layouts/main/components/toolbar';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { Search, CheckCircle2, XCircle, Loader2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

const SUGGESTED_TLDS = ['.com', '.net', '.org', '.co', '.io'];
const DOMAIN_REGEX = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z]{2,})+$/;

export default function NewDomainPage() {
  const { t } = useTranslation();
  const router = useRouter();

  const [input, setInput] = useState('');
  const [searchedDomain, setSearchedDomain] = useState<string | null>(null);

  const { data: checkResult, isLoading: isChecking } = useCheckDomain(searchedDomain);
  const registerDomain = useRegisterDomain();

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();

    let domain = input.trim().toLowerCase();
    if (!domain) return;

    if (!domain.includes('.')) {
      domain = domain + '.ir';
    }

    if (!DOMAIN_REGEX.test(domain)) {
      toast.error(t('pages.domains.domainFormatError'));
      return;
    }

    setSearchedDomain(domain);
  }

  async function handleRegister() {
    if (!searchedDomain || !checkResult?.available) return;

    try {
      await registerDomain.mutateAsync({ domain: searchedDomain, years: 1 });
      toast.success(t('pages.domains.registerSuccess'));
      router.push('/dashboard/domains');
    } catch (err: any) {
      toast.error(err.message || t('pages.domains.registerError'));
    }
  }

  const baseName = searchedDomain ? searchedDomain.split('.').slice(0, -1).join('.') : '';

  return (
    <Fragment>
      <Toaster />
      <Container>
        <Toolbar>
          <ToolbarHeading
            title={t('pages.domains.registerTitle')}
            description={t('pages.domains.description')}
          />
          <ToolbarActions>
            <Button variant="outline" asChild>
              <Link href="/dashboard/domains" className="gap-2 flex items-center">
                <ArrowRight className="w-4 h-4" />
                {t('common.buttons.back')}
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="max-w-2xl space-y-6">
          {/* Search box */}
          <Card>
            <CardHeader>
              <CardTitle>{t('pages.domains.checkAvailability')}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSearch} className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t('pages.domains.searchPlaceholder')}
                  dir="ltr"
                  className="flex-1"
                />
                <Button type="submit" disabled={isChecking} className="gap-2 shrink-0">
                  {isChecking ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  {isChecking
                    ? t('pages.domains.checking')
                    : t('pages.domains.checkAvailability')}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Check result */}
          {searchedDomain && !isChecking && checkResult && (
            <Card>
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {checkResult.available ? (
                      <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-500 shrink-0" />
                    )}
                    <div>
                      <p className="font-semibold text-lg" dir="ltr">{searchedDomain}</p>
                      <p className={`text-sm ${checkResult.available ? 'text-green-600' : 'text-red-500'}`}>
                        {checkResult.available
                          ? t('pages.domains.available')
                          : t('pages.domains.unavailable')}
                      </p>
                    </div>
                  </div>
                  {checkResult.available && (
                    <Badge className="bg-green-50 text-green-700 border-green-200 text-sm px-3 py-1">
                      {(checkResult.price / 10).toLocaleString('fa-IR')} {t('pages.domains.toman')}
                    </Badge>
                  )}
                </div>

                {checkResult.available && (
                  <Button
                    onClick={handleRegister}
                    disabled={registerDomain.isPending}
                    className="w-full"
                  >
                    {registerDomain.isPending
                      ? t('pages.domains.registering')
                      : t('pages.domains.registerBtn')}
                  </Button>
                )}

                {/* Suggest other TLDs when unavailable */}
                {!checkResult.available && baseName && (
                  <div className="pt-2 border-t">
                    <p className="text-sm text-muted-foreground mb-3">
                      {t('pages.domains.domainName')} را با پسوند دیگری امتحان کنید:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SUGGESTED_TLDS.map((tld) => {
                        const suggested = `${baseName}${tld}`;
                        if (suggested === searchedDomain) return null;
                        return (
                          <Button
                            key={tld}
                            variant="outline"
                            size="sm"
                            dir="ltr"
                            onClick={() => {
                              setInput(suggested);
                              setSearchedDomain(suggested);
                            }}
                          >
                            {suggested}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </Container>
    </Fragment>
  );
}
