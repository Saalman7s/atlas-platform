'use client';

import { useTranslation } from 'react-i18next';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LoaderCircleIcon, Activity, CreditCard, User } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import { useUserDetail } from './components/use-user-detail';
import { UserHeroCard } from './components/user-hero-card';
import { UserProfileTab } from './components/user-profile-tab';
import { UserActivityTab } from './components/user-activity-tab';
import { UserPaymentsTab } from './components/user-payments-tab';
import { UserRoleEditDialog } from '../user-role-edit-dialog';

export function UserDetailContent({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const {
    user,
    logs,
    payments,
    roles,
    isLoading,
    error,
    isStatusLoading,
    isResetLoading,
    isRoleDialogOpen,
    setIsRoleDialogOpen,
    selectedRoleIds,
    isRoleSubmitting,
    canRead,
    canUpdate,
    canReadPlans,
    handleToggleStatus,
    handleResetPassword,
    handleOpenRoleDialog,
    handleToggleRole,
    handleSaveRoles,
  } = useUserDetail(userId);

  if (!canRead) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{t('admin.users.noAccess')}</AlertTitle>
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoaderCircleIcon className="size-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !user) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{error || t('admin.userDetail.userNotFound')}</AlertTitle>
      </Alert>
    );
  }

  return (
    <div className="grid gap-6">
      <UserHeroCard
        user={user}
        canUpdate={canUpdate}
        isStatusLoading={isStatusLoading}
        isResetLoading={isResetLoading}
        onToggleStatus={handleToggleStatus}
        onOpenRoleDialog={handleOpenRoleDialog}
        onResetPassword={handleResetPassword}
      />

      <Tabs defaultValue="profile" dir="rtl">
        <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 gap-0">
          <TabsTrigger
            value="profile"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none pb-3"
          >
            <User className="size-4 me-1.5" />
            {t('admin.userDetail.tabs.profile')}
          </TabsTrigger>
          <TabsTrigger
            value="activity"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none pb-3"
          >
            <Activity className="size-4 me-1.5" />
            {t('admin.userDetail.tabs.activityLog')}
          </TabsTrigger>
          {canReadPlans && (
            <TabsTrigger
              value="payments"
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:shadow-none pb-3"
            >
              <CreditCard className="size-4 me-1.5" />
              {t('admin.userDetail.tabs.payments')}
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <UserProfileTab user={user} />
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          <UserActivityTab logs={logs} />
        </TabsContent>

        {canReadPlans && (
          <TabsContent value="payments" className="mt-4">
            <UserPaymentsTab payments={payments} />
          </TabsContent>
        )}
      </Tabs>

      <UserRoleEditDialog
        open={isRoleDialogOpen}
        onOpenChange={setIsRoleDialogOpen}
        title={t('admin.userDetail.editSystemRoles')}
        userLabel={user.full_name || user.phone}
        roles={roles}
        selectedRoleIds={selectedRoleIds}
        onToggleRole={handleToggleRole}
        isSubmitting={isRoleSubmitting}
        onCancel={() => setIsRoleDialogOpen(false)}
        onSave={handleSaveRoles}
        containerClassName="grid gap-3 max-h-64 overflow-y-auto"
      />
    </div>
  );
}
