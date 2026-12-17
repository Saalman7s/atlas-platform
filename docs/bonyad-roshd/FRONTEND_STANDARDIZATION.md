# Frontend Standardization — bonyad-roshd

Status: initial stage.

## Shared components
Location: `apps/bonyad-roshd/components/common/`

- `page-header.tsx` — PageHeader: title, description, back link, actions.
- `section-card.tsx` — SectionCard: Card wrapper with title, description, action slot.
- `loading-state.tsx` — LoadingState: skeleton lines.
- `empty-state.tsx` — EmptyState: icon, title, description, action.

## Conventions
- Use `@atlas/ui` primitives (Card, Button, etc.) for all new pages.
- Use shared common components for page headers, section cards, loading and empty states.
- Styling: Tailwind v4 + Metronic CSS. RTL-first (`dir="rtl"`).
- Icons: `@remixicon/react` or `lucide-react` consistently within a page.
- All new pages should use PageHeader at top and SectionCard for content blocks.

## Host port
The hosting module is at `/dashboard/hosting`. Shell: `components/hosting/hosting-shell.tsx`.
Shared hosting logic: `packages/features/hosting`.
App-specific adapter: `lib/adapters/hosting-client.ts`.

## Deferred (out of scope)
- ERP connection
- Modularization of app parts into platform/core
- Teenager theme
