'use client';

import type { Permission } from '@/types';
import { Checkbox } from '@/components/ui/checkbox';

export interface PermissionCheckboxListProps {
  systemPermissions: Permission[];
  selectedPermissions: string[];
  setSelectedPermissions: React.Dispatch<React.SetStateAction<string[]>>;
}

export function PermissionCheckboxList({
  systemPermissions,
  selectedPermissions,
  setSelectedPermissions,
}: PermissionCheckboxListProps) {
  return (
    <div className="grid gap-2 lg:grid-cols-2">
      {systemPermissions.map((permission) => (
        <label key={permission.id} className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={selectedPermissions.includes(permission.id)}
            onCheckedChange={(checked) => {
              setSelectedPermissions((prev) =>
                checked
                  ? [...prev, permission.id]
                  : prev.filter((id) => id !== permission.id),
              );
            }}
          />
          <span>{permission.name}</span>
          <span className="text-xs text-muted-foreground">{permission.slug}</span>
        </label>
      ))}
    </div>
  );
}
