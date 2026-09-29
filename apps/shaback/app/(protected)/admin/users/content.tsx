// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
'use client';

import { useTranslation } from 'react-i18next';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { RiErrorWarningFill } from '@remixicon/react';
import { useUsers } from './components/use-users';
import { UsersTableCard } from './components/users-table-card';
import { ResetOnboardingDialog } from './components/reset-onboarding-dialog';
import { UserRoleEditDialog } from './user-role-edit-dialog';

export function UsersContent() {
  const { t } = useTranslation();
  const {
    users,
    roles,
    isLoading,
    error,
    selectedUser,
    setSelectedUser,
    selectedRoleIds,
    isSubmitting,
    resetDialogOpen,
    setResetDialogOpen,
    userToReset,
    search,
    setSearch,
    activeFilter,
    setActiveFilter,
    pagination,
    setPagination,
    sorting,
    setSorting,
    canReadUsers,
    canUpdateUsers,
    fetchData,
    handleOpenRoles,
    handleToggleRole,
    handleSaveRoles,
    handleResetOnboarding,
    handleOpenResetDialog,
  } = useUsers();

  if (!canReadUsers) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{t('admin.users.noAccess')}</AlertTitle>
      </Alert>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{error}</AlertTitle>
      </Alert>
    );
  }

  return (
    <>
      <UsersTableCard
        users={users}
        isLoading={isLoading}
        search={search}
        setSearch={setSearch}
        activeFilter={activeFilter}
        setActiveFilter={setActiveFilter}
        fetchData={fetchData}
        canUpdateUsers={canUpdateUsers}
        pagination={pagination}
        setPagination={setPagination}
        sorting={sorting}
        setSorting={setSorting}
        onOpenRoles={handleOpenRoles}
        onOpenResetDialog={handleOpenResetDialog}
      />

      <UserRoleEditDialog
        open={!!selectedUser}
        onOpenChange={(open) => !open && setSelectedUser(null)}
        title={t('admin.users.editRolesTitle')}
        userLabel={selectedUser?.full_name || selectedUser?.phone || ''}
        roles={roles}
        selectedRoleIds={selectedRoleIds}
        onToggleRole={handleToggleRole}
        isSubmitting={isSubmitting}
        onCancel={() => setSelectedUser(null)}
        onSave={handleSaveRoles}
      />

      <ResetOnboardingDialog
        open={resetDialogOpen}
        onOpenChange={(open) => !open && setResetDialogOpen(false)}
        userToReset={userToReset}
        isSubmitting={isSubmitting}
        onConfirm={handleResetOnboarding}
      />
    </>
  );
}
