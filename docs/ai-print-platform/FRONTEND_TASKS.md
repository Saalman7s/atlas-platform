# AI Print Frontend — Demo8 Implementation Tasks

> **Context:** Tasks 4 & 5 from ISSUES_SUMMARY.md
> **Goal:** Replace current simple layout with Metronic demo8 layout
> **Reference:** `vendor/metronic/metronic-tailwind-react-demos/app/components/layouts/demo8/`

---

## 📐 Demo8 Layout Characteristics

**Structure:**
- Sidebar: 90px wide, vertical icon-based menu with dropdowns
- Header: 60px height, mobile only (hamburger menu)
- Main content: Rounded container with border, Toolbar at top
- Footer: Inside main content container

**Key Files (vendor/metronic/.../demo8/):**
```
layout.tsx              ← Main layout wrapper
components/
  header.tsx           ← Mobile header with Sheet menu
  sidebar.tsx          ← Desktop fixed sidebar
  sidebar-header.tsx   ← Logo/brand at top
  sidebar-menu.tsx     ← Icon menu with DropdownMenu
  sidebar-footer.tsx   ← User profile at bottom
  toolbar.tsx          ← Page title + actions
  footer.tsx           ← Copyright/links
```

**CSS Variables:**
- `--header-height: 60px`
- `--sidebar-width: 90px`
- Body class: `bg-muted`

---

## 🎯 Tasks (Priority Order)

### Task 4.1: Copy Demo8 Layout Components
**Files to create in `apps/ai-print/components/layout/`:**

1. `demo8-layout.tsx` — Main wrapper (copy from `demo8/layout.tsx`)
   - Remove StoreClientTopbar logic (not needed)
   - Keep Toolbar structure
   - Import all sub-components

2. `header.tsx` — Mobile header with Sheet menu
   - Logo: "AI Print Platform"
   - Menu button → Sheet with sidebar-menu

3. `sidebar.tsx` — Desktop sidebar wrapper
   - Fixed position, 90px width
   - Vertical flex: header → menu → footer

4. `sidebar-header.tsx` — Logo at top
   - Mini logo for ai-print (create or use text)

5. `sidebar-menu.tsx` — Icon-based menu with dropdowns
   - Menu items: Dashboard, Orders, Jobs, Providers, Settings
   - DropdownMenu for sub-items (if any)
   - Active state detection with `usePathname`

6. `sidebar-footer.tsx` — User profile at bottom
   - User avatar/name
   - Dropdown: Profile, Sign out

7. `toolbar.tsx` — Page title bar
   - Dynamic title based on route
   - Actions slot (e.g., "سفارش جدید" button)

8. `footer.tsx` — Simple footer
   - Copyright text
   - Optional links

**Rules:**
- Source comment at top: `// Source: vendor/metronic/.../demo8/components/...`
- Use `@/components/ui/` imports only
- RTL classes: `ps-`, `me-`, `start-`, `end-`
- No inline styles or hardcoded colors

---

### Task 4.2: Menu Configuration
**Create `apps/ai-print/config/menu.config.ts`:**

```typescript
export const MENU_ITEMS = [
  { title: 'داشبورد', icon: LayoutDashboard, path: '/dashboard' },
  { title: 'سفارشات', icon: FileText, path: '/dashboard/orders' },
  { title: 'جاب‌ها', icon: Layers, path: '/dashboard/jobs' },
  { 
    title: 'مدیریت', 
    icon: Settings,
    children: [
      { title: 'Providerها', path: '/dashboard/providers' },
      { title: 'Tenantها', path: '/dashboard/tenants' },
    ]
  },
];
```

**Icons:** Import from `lucide-react`

---

### Task 4.3: Integrate Layout into App
**Modify `apps/ai-print/app/dashboard/layout.tsx`:**

```typescript
import { Demo8Layout } from '@/components/layout/demo8-layout'

export default function DashboardLayout({ children }) {
  return <Demo8Layout>{children}</Demo8Layout>
}
```

**Remove old:** `apps/ai-print/components/layouts/app-shell.tsx` (after verification)

---

### Task 4.4: Update Page Structures
**All dashboard pages must use Toolbar pattern:**

**Example: `apps/ai-print/app/dashboard/page.tsx`**
```typescript
import { Container } from '@/components/common/container'

export default function DashboardPage() {
  return (
    <Container>
      {/* Content here — Toolbar is in layout */}
      <div className="grid gap-5">
        {/* KPI cards, charts, etc. */}
      </div>
    </Container>
  )
}
```

**Pages to update:**
- `dashboard/page.tsx` — Dashboard KPI
- `dashboard/orders/page.tsx` — Orders list
- `dashboard/orders/[id]/page.tsx` — Order detail
- `dashboard/jobs/page.tsx` — Jobs list
- `dashboard/providers/page.tsx` — Providers health
- `dashboard/tenants/page.tsx` — Tenants list

---

### Task 4.5: Copy Required UI Components
**Check `vendor/metronic/.../components/ui/` for missing components:**

If not exist in `apps/ai-print/components/ui/`, copy:
- `dropdown-menu.tsx`
- `sheet.tsx`
- `button.tsx` (verify variant support)
- `badge.tsx`
- `avatar.tsx`

**Also check `vendor/metronic/.../components/common/`:**
- `container.tsx`
- `toolbar.tsx` (if not using demo8 toolbar directly)

---

### Task 5.1: Redesign Dashboard Page
**Reference:** `vendor/metronic/.../app/(protected)/store-admin/`

**Structure:**
- Stats cards (4 columns): Total Orders, Pending, Completed, Failed
- Charts: Orders over time, Provider usage
- Recent orders table (DataGrid)

**Components needed:**
- Card with CardHeader, CardTitle, CardContent
- Simple bar/line chart (recharts or similar)
- DataGrid or Table for recent items

---

### Task 5.2: Redesign Orders List Page
**Reference:** `vendor/metronic/.../app/(protected)/network/user-table/`

**Features:**
- Search input (by order ID, customer name)
- Filter by status (Badge colors)
- DataGrid with pagination
- Actions: View, Cancel (if pending)
- "سفارش جدید" button in Toolbar

**Columns:**
- Order ID
- Customer
- Status (Badge)
- Created Date (Jalali)
- Actions (DropdownMenu)

---

### Task 5.3: Redesign Order Detail Page
**Reference:** `vendor/metronic/.../app/(protected)/user-management/users/[id]/`

**Structure:**
- Toolbar with back button + order ID
- Tabs: Overview, Jobs, History
- Overview tab: Order info cards + job list
- Jobs tab: Job details with status
- History tab: Timeline of status changes

**Components:**
- Tabs, TabsList, TabsTrigger, TabsContent
- Card for each section
- Badge for status
- Button for actions (Cancel, Retry)

---

## 🔍 Verification Steps

After each task:
1. `cd apps/ai-print && npx tsc --noEmit` — Zero errors
2. `pnpm dev:ai-print` — Visual check
3. Test mobile responsive (toggle Chrome DevTools)
4. Check RTL layout (all spacing correct)

---

## 📦 Dependencies Check

Verify in `apps/ai-print/package.json`:
- `lucide-react` — Icons
- `@tanstack/react-table` — DataGrid (if using)
- `recharts` — Charts (if using)
- `@atlas/persian-date` — Jalali dates

---

## ⚠️ Common Pitfalls

1. **Button variants:** No `success`/`warning` — use `secondary`/`outline`
2. **Badge variants:** `success`/`warning` OK in Badge
3. **RTL:** Always `ps-4` not `pl-4`, `me-2` not `mr-2`
4. **Dates:** Use `toJalali()` from `@atlas/persian-date`, never `toLocaleDateString`
5. **Source comment:** Add `// Source: vendor/metronic/...` at top of copied files
6. **No inline styles:** Use Tailwind classes or design tokens only

---

## 🚀 Execution Order

1. Task 4.1 (all 8 component files) — Core layout
2. Task 4.2 (menu config) — Menu data
3. Task 4.3 (integrate layout) — Connect to app
4. Task 4.4 (update pages) — Remove old Toolbar, use Container
5. Task 4.5 (copy UI components) — Fill missing pieces
6. Task 5.1 (dashboard) — Main page
7. Task 5.2 (orders list) — List page
8. Task 5.3 (order detail) — Detail page

**Estimated:** 2-3 sessions (with verification between tasks)

---

## 📄 Reference Docs

- **Metronic Rules:** `docs/core/AGENT_TEMPLATE.md` (277 lines)
- **Full Guide:** `docs/core/TEMPLATE.md` (1765 lines)
- **Etebar Example:** `apps/etebar/` — Similar implementation
