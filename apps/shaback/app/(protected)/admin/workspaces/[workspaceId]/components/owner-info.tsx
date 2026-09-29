'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/common/user-avatar';

interface OwnerInfoProps {
  owner: {
    id: string;
    phone: string;
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
  };
}

export function OwnerInfo({ owner }: OwnerInfoProps) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('admin.workspaceDetail.ownerInfo.title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <UserAvatar
            src={owner.avatar_url || undefined}
            name={owner.full_name || owner.phone}
            phone={owner.phone}
            size="md"
          />
          <div>
            <p className="font-medium">{owner.full_name || t('admin.users.table.noName')}</p>
            <p className="text-sm text-muted-foreground font-mono">{owner.phone}</p>
          </div>
        </div>
        {owner.email && (
          <div>
            <span className="text-sm text-muted-foreground">{t('admin.userDetail.profileTab.email')}:</span>
            <p className="mt-1 text-sm">{owner.email}</p>
          </div>
        )}
        <Button asChild variant="outline" size="sm" className="w-full">
          <Link href={`/admin/users/${owner.id}`}>{t('admin.workspaceDetail.ownerInfo.viewProfile')}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
