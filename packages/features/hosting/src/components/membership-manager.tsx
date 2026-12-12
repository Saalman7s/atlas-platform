'use client';

import { useState, type FormEvent } from 'react';
import { useHosting } from '../provider';
import type { TenantMembershipRole } from '../core';

const roles: Array<{ value: TenantMembershipRole; label: string }> = [
  { value: 'tenant-admin', label: 'مدیر مجموعه' },
  { value: 'operator', label: 'اپراتور' },
  { value: 'personnel', label: 'پرسنل' },
];

export function MembershipManager() {
  const {
    currentTenant,
    memberships,
    canManageMemberships,
    loading,
    error,
    upsertMembership,
    updateMembershipRole,
    setMembershipActive,
  } = useHosting();
  const [identifier, setIdentifier] = useState('');
  const [role, setRole] = useState<TenantMembershipRole>('operator');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (loading && !currentTenant) return <p role="status" className="rounded-xl border bg-background p-5 text-sm text-muted-foreground">در حال بارگذاری مجموعهٔ فعال…</p>;
  if (!currentTenant) return <p role="status" className="rounded-xl border bg-background p-5 text-sm text-muted-foreground">{error || 'به هیچ مجموعهٔ فعالی دسترسی ندارید.'}</p>;
  if (!canManageMemberships) {
    return (
      <p className="rounded-xl border bg-background p-5 text-sm text-muted-foreground" role="status">
        برای مدیریت اعضای این سازمان دسترسی مدیر لازم است.
      </p>
    );
  }

  async function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentTenant) return;
    setBusy(true);
    setMessage(null);
    try {
      await upsertMembership({ tenantId: currentTenant.id, identifier: identifier.trim(), role });
      setIdentifier('');
      setMessage('عضویت ذخیره شد');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'ذخیرهٔ عضویت ناموفق بود');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="hosting-members-title" className="rounded-xl border bg-background p-5">
      <h2 id="hosting-members-title" className="text-lg font-semibold">مدیریت اعضای {currentTenant.name}</h2>
      <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={addMember}>
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
          <span>شمارهٔ موبایل یا ایمیل حساب موجود</span>
          <input
            className="h-9 rounded-md border bg-background px-3"
            type="text"
            inputMode="text"
            dir="ltr"
            required
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="09… یا name@example.com"
          />
        </label>
        <label className="flex min-w-40 flex-col gap-1 text-sm">
          <span>نقش</span>
          <select className="h-9 rounded-md border bg-background px-3" value={role} onChange={(event) => setRole(event.target.value as TenantMembershipRole)}>
            {roles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <button className="h-9 rounded-md bg-primary px-4 text-primary-foreground disabled:opacity-50" disabled={busy} type="submit">
          افزودن عضو
        </button>
      </form>
      {message || error ? <p className="mt-3 text-sm" role="status">{message ?? error}</p> : null}
      <ul className="mt-4 divide-y">
        {memberships.map((membership) => (
          <li key={membership.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
            <span>{membership.displayName || membership.phone || membership.email || membership.userId}{membership.displayName && (membership.phone || membership.email) ? <span className="ms-2 text-muted-foreground" dir="ltr">{membership.phone || membership.email}</span> : null}</span>
            <select
              aria-label={`نقش ${membership.displayName || membership.phone || membership.email || membership.userId}`}
              className="h-8 rounded-md border bg-background px-2"
              disabled={busy || !membership.active}
              value={membership.role === 'platform-admin' ? 'tenant-admin' : membership.role}
              onChange={async (event) => {
                setBusy(true);
                setMessage(null);
                try {
                  await updateMembershipRole(membership.id, event.target.value as TenantMembershipRole);
                  setMessage('نقش عضو تغییر کرد');
                } catch (cause) {
                  setMessage(cause instanceof Error ? cause.message : 'تغییر نقش ناموفق بود');
                } finally {
                  setBusy(false);
                }
              }}
            >
              {roles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
            <button
              className="text-destructive disabled:opacity-50"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setMessage(null);
                try {
                  await setMembershipActive(membership.id, !membership.active);
                  setMessage(membership.active ? 'عضویت غیرفعال شد' : 'عضویت دوباره فعال شد');
                } catch (cause) {
                  setMessage(cause instanceof Error ? cause.message : 'تغییر عضویت ناموفق بود');
                } finally {
                  setBusy(false);
                }
              }}
              type="button"
            >
              {membership.active ? 'غیرفعال‌کردن' : 'فعال‌کردن'}
            </button>
          </li>
        ))}
        {!loading && memberships.length === 0 ? <li className="py-3 text-muted-foreground">عضوی ثبت نشده است.</li> : null}
      </ul>
      {loading ? <p className="mt-3 text-xs text-muted-foreground" role="status">در حال همگام‌سازی عضویت‌ها…</p> : null}
    </section>
  );
}
