'use client';

import { useRoles } from './components/use-roles';
import { CreateRoleCard } from './components/create-role-card';
import { RolesListCard } from './components/roles-list-card';
import { CreatePermissionCard } from './components/create-permission-card';
import { EditRoleDialog } from './components/edit-role-dialog';

export function RolesContent() {
  const {
    canRead,
    canCreate,
    canUpdate,
    canArchive,
    roles,
    systemPermissions,
    isLoading,
    error,
    selectedPermissions,
    setSelectedPermissions,
    editingRole,
    setEditingRole,
    isSubmitting,
    roleForm,
    permissionForm,
    handleCreateRole,
    handleCreatePermission,
    handleArchiveRole,
    handleEditRole,
    handleUpdateRole,
  } = useRoles();

  return (
    <div className="grid gap-6 lg:gap-7.5">
      <CreateRoleCard
        canCreate={canCreate}
        roleForm={roleForm}
        systemPermissions={systemPermissions}
        selectedPermissions={selectedPermissions}
        setSelectedPermissions={setSelectedPermissions}
        isSubmitting={isSubmitting}
        onSubmit={handleCreateRole}
      />

      <RolesListCard
        canRead={canRead}
        canUpdate={canUpdate}
        canArchive={canArchive}
        roles={roles}
        isLoading={isLoading}
        error={error}
        onEditRole={handleEditRole}
        onArchiveRole={handleArchiveRole}
      />

      <CreatePermissionCard
        canCreate={canCreate}
        permissionForm={permissionForm}
        isSubmitting={isSubmitting}
        onSubmit={handleCreatePermission}
      />

      <EditRoleDialog
        editingRole={editingRole}
        onOpenChange={() => setEditingRole(null)}
        roleForm={roleForm}
        systemPermissions={systemPermissions}
        selectedPermissions={selectedPermissions}
        setSelectedPermissions={setSelectedPermissions}
        isSubmitting={isSubmitting}
        onCancel={() => setEditingRole(null)}
        onSubmit={handleUpdateRole}
      />
    </div>
  );
}
