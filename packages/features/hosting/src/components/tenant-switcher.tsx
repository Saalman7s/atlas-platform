'use client';

import { useHosting } from '../provider';

export function TenantSwitcher({ label = 'مجموعهٔ فعال' }: { label?: string }) {
  const { tenants, currentTenant, loading, error, selectTenant } = useHosting();

  if (loading && !currentTenant) return <p role="status" className="text-sm text-muted-foreground">در حال دریافت مجموعه…</p>;
  if (error) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!currentTenant && tenants.length === 0) return <p role="status" className="text-sm text-muted-foreground">مجموعهٔ فعالی در دسترس نیست.</p>;
  if (!currentTenant) {
    return (
      <label className="flex min-w-40 flex-col gap-1 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <select
          aria-label={label}
          className="h-9 rounded-md border bg-background px-3"
          value=""
          onChange={(event) => void selectTenant(event.target.value).catch(() => undefined)}
        >
          <option value="" disabled>انتخاب مجموعه</option>
          {tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name}</option>)}
        </select>
      </label>
    );
  }
  if (tenants.length < 2) {
    return (
      <div className="flex min-w-40 flex-col gap-1 text-sm" aria-label={label}>
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{currentTenant.name}</span>
      </div>
    );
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
