// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/security/device-management/components/device.tsx
'use client';

import { DeviceEditDialog } from './device-edit-dialog';
import { DeviceRevokeAllDialog } from './device-revoke-all-dialog';
import { DeviceTableCard } from './device-table-card';
import { useDevice } from './use-device';

const Device = () => {
  const {
    table,
    filteredData,
    searchQuery,
    setSearchQuery,
    loading,
    error,
    editName,
    setEditName,
    isEditDialogOpen,
    setIsEditDialogOpen,
    showRevokeAllDialog,
    setShowRevokeAllDialog,
    isRevokingAll,
    handleSaveEdit,
    handleRevokeAll,
  } = useDevice();

  return (
    <>
      <DeviceTableCard
        table={table}
        recordCount={filteredData?.length || 0}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        loading={loading}
        error={error}
        onRevokeAllClick={() => setShowRevokeAllDialog(true)}
      />

      <DeviceEditDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        editName={editName}
        setEditName={setEditName}
        onSave={handleSaveEdit}
      />

      <DeviceRevokeAllDialog
        open={showRevokeAllDialog}
        onOpenChange={setShowRevokeAllDialog}
        isRevokingAll={isRevokingAll}
        onConfirm={handleRevokeAll}
      />
    </>
  );
};

export { Device };
