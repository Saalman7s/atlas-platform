'use client';

import { useHosting } from '../provider';

export function TenantSwitcher({ label = 'مجموعهٔ فعال' }: { label?: string }) {
  const { tenants, currentTenant, loading, error, selectTenant } = useHosting();

  if (tenants.length < 2) {
    return error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null;
  }

  return (
    <label className="flex min-w-40 flex-col gap-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <select
        aria-label={label}
        className="h-9 rounded-md border bg-background px-3"
        disabled={loading}
        value={currentTenant?.id ?? ''}
        onChange={(event) => void selectTenant(event.target.value).catch(() => undefined)}
      >
        <option value="" disabled>
          انتخاب مجموعه
        </option>
        {tenants.map((tenant) => (
          <option key={tenant.id} value={tenant.id}>
            {tenant.name}
          </option>
        ))}
      </select>
      {error ? <span role="alert" className="text-xs text-destructive">{error}</span> : null}
    </label>
  );
}
