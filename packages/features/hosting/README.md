# `@atlas/hosting`

Backend-neutral tenant and membership contracts with a small tenant-switcher UI. Apps provide a `HostingAdapter` that maps their own session and persistence models to the feature API. The adapter/server must authorize every read and write; UI filtering is not an authorization boundary.

This package must not import `apps/*`, Prisma, Next.js, or API clients. Role names from app schemas are normalized by the adapter. See [the Bonyad extraction plan](../../../docs/bonyad-roshd/features/hosting-port.md).

```tsx
<HostingProvider adapter={hostingAdapter}>
  <TenantSwitcher />
  <Dashboard />
</HostingProvider>
```

The provider exposes the accessible tenant list and current tenant through `useHosting()`. `selectTenant` rejects IDs outside the adapter-provided list before calling the adapter. The adapter must independently verify access on the server.
