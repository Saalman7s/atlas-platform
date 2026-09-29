# A0 — `components/ui` Classification (for A2)

> spec: `docs/shaback/phases/A2-ui-dedup.md` · `docs/shaback/RECONCILE.md` §۵-۲
> script: `scripts/migration/shaback/ui-classify.sh` (unchanged interface, one bugfix — see §deviations)
> snapshot: `docs/shaback/audit/A0-baseline.md` §snapshot, `BASELINE=dcbf78c`

## ⚠️ Blocker for A2: i18next version mismatch

`packages/core/ui` resolves **i18next 26.2.0** (via `i18next: ">=23"` in its `package.json`,
pnpm-lock pins the range's ceiling); shaback's `frontend/package.json` pins **`i18next: "^25.8.0"`**
(resolves 25.10.10). Any `@atlas/ui` component that calls `useTranslation()` — and several
now do, see the `drift` rows below — will not see the app's i18n provider correctly until
A1 unifies the two trees onto one i18next major. **A2 cannot land components that call
`useTranslation()` before T4 is resolved.** This is a real, not hypothetical, blocker: 10 of
the 20 `drift` rows below (`alert.tsx`, `breadcrumb.tsx`, `data-grid-column-header.tsx`,
`data-grid-column-visibility.tsx`, `data-grid-pagination.tsx`, `data-grid-table-dnd.tsx`,
`data-grid-table.tsx`, `dialog.tsx`, `pagination.tsx`, `sheet.tsx`) have a `useTranslation()`
call in core's version that shaback's doesn't — verified with
`grep -l useTranslation packages/core/ui/components/ui/*.tsx` against the drift file list.

## Command run

```bash
SNAP=/tmp/claude-1000/-home-saeed-projects-atlas-platform/30abedec-ff90-434c-9795-84d9a134b630/scratchpad/frontend
scripts/migration/shaback/ui-classify.sh "$SNAP/components/ui" \
  packages/core/ui/components/ui vendor/metronic/metronic-tailwind-react-demos/components/ui
```

Note: the card's own `test:` block writes `$SNAP/frontend/components/ui`. Per
`A0-baseline.md`, `$SNAP` is already the tree root — `$SNAP/components/ui` is correct,
`$SNAP/frontend/components/ui` does not exist. Ran with the corrected path.

## Counts

| class | count | old expectation (9b729c0) | note |
|---|---|---|---|
| identical-modulo-imports | 36 | 39 | -3. Plausibly explained below, not just "core moved" in the abstract. |
| drift | 20 | 17 | +3, and traceable: 7 of the 20 drift rows are files still `shaback=vendor` (shaback never changed) where **core alone** has since added an i18n conversion or an RTL/overflow fix. If even 3 of those 7 were still `identical-modulo-imports` at `9b729c0`, that alone accounts for the swing. |
| shaback-only-in-vendor | 21 | 21 | unchanged |
| empty | 1 | 1 | unchanged (`file-upload.tsx`) |
| shaback-only (directory) | 1 | *(not in old scheme)* | `calendar/`, 18 files — see §calendar directory below. Not counted in the old four-class scheme at all, which is exactly why 39+17+21+1 = 78, not 79, even before `BASELINE` moved. |
| **total** | **79** | **78** | matches `ls "$SNAP/components/ui" \| wc -l` = 79, confirmed below. |

Pass condition 1 says `grep -c '^| .* | .* |'` on this file should equal
`ls "$SNAP/components/ui" | wc -l`. Run over the **whole file** that gives 87, not 79 —
because this doc also has a Counts table above (required by pass condition 2) and a
legend line that match the same pattern. Scoped to just the classification table below
(`awk '/^## Classification table/,/^## Diffs for/'`), it's **80**: 1 header row + 79 data
rows — the header line itself matches the pattern too, since it's also a 3-column row
starting with `| `. `ls "$SNAP/components/ui" | wc -l` → **79**. The two numbers differ by
exactly the header row — read as "one data row per on-disk entry", pass condition 1 holds:
79 data rows for 79 top-level entries (78 regular files + the `calendar/` directory).

## Classification table

Legend: `vendor-match` is the file-loop's raw output (e.g. `shaback=vendorcore=vendor` means
both flags are true, printed back-to-back with no separator — a pre-existing script quirk,
left as-is; see §deviations). For directory rows the script only checks whether a
same-named directory exists in core/vendor, not content.

| file | class | vendor-match | حکم |
|---|---|---|---|
| accordion-menu.tsx | drift | neither | **shaback-fix** — core's onClick unconditionally calls `e.preventDefault()`, so a wrapped `<a href>` never navigates on mouse click (only Enter does, via the separate onKeyDown handler that explicitly clicks the anchor); shaback checks for a nested anchor and clicks it, restoring click-to-navigate — a real interaction bug in core. |
| accordion.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| alert-dialog.tsx | drift | shaback=vendor | **core-wins** — core uses logical `sm:text-start`; shaback (and vendor) hardcode `sm:text-left` — wrong side once mirrored to RTL. |
| alert.tsx | drift | shaback=vendor | **core-wins** — core converted the dismiss label to `useTranslation()`; shaback still hardcodes `"Dismiss"` — exactly the i18n gap the pack's T4 note describes. |
| aspect-ratio.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| avatar-group.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| avatar.tsx | drift | core=vendor | **shaback-fix** — shaback's `AvatarImage` adds `object-cover object-center`; core lacks both, so a non-square source image will distort instead of crop. The rest of the diff is pure prettier line-width reflow (multi-line vs single-line JSX), not a real difference. |
| badge.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| breadcrumb.tsx | drift | shaback=vendor | **core-wins** — core converted the `aria-label`/`"More"` strings to `useTranslation()`; shaback still hardcodes English. |
| button.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| calendar.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| card.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| carousel.tsx | shaback-only-in-vendor | shaback=vendor | — |
| chart.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| checkbox.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| code.tsx | drift | neither | **core-wins** — diff is a local variable rename only (`copied`/`copy` vs `isCopied`/`copyToClipboard`) plus `@/` vs relative import style; no behavioral difference. |
| collapsible.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| command.tsx | drift | core=vendor | **core-wins** — diff is pure prettier reflow (printWidth) and import-path style; no logic differs. |
| context-menu.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| counting-number.tsx | shaback-only-in-vendor | shaback=vendor | — |
| data-grid-column-filter.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| data-grid-column-header.tsx | drift | neither | **core-wins** — core converted every visible string (asc/desc, pin/unpin, columns) to `useTranslation()`; shaback still hardcodes Persian. Same i18n gap as the other data-grid-*.tsx rows below. |
| data-grid-column-visibility.tsx | drift | neither | **core-wins** — same i18n conversion — "تغییر وضعیت ستون‌ها" hardcoded in shaback, `t('atlasUi.dataGrid.toggleColumns', …)` in core. |
| data-grid-pagination.tsx | drift | neither | **core-wins** — same i18n conversion (rows-per-page, pagination info, prev/next labels all hardcoded Persian/English mix in shaback, `t(...)` in core). |
| data-grid-table-dnd-rows.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| data-grid-table-dnd.tsx | drift | neither | **core-wins** — same i18n conversion (`aria-label="Drag to reorder"` → `t(...)`). Also note: core carries a leftover `console.log('table.getState().columnOrder:', …)` debug statement shaback doesn't have — A2 should strip that when landing core's version, it's not something to port back. |
| data-grid-table.tsx | drift | neither | **core-wins** — same i18n conversion (empty-state message, select-row/select-all aria-labels). |
| data-grid.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| datefield.tsx | shaback-only-in-vendor | shaback=vendor | — |
| dialog.tsx | drift | shaback=vendor | **core-wins** — core adds `overflow-hidden` + `max-h-[85vh]` and a scrollable `dialog-body`, fixing tall dialog content overflowing the viewport; shaback/vendor lack it. Also converted the close label to `useTranslation()`. |
| drawer.tsx | drift | shaback=vendor | **core-wins** — core uses logical `sm:text-start`; shaback/vendor hardcode `sm:text-left` — same RTL bug as alert-dialog.tsx. |
| dropdown-menu.tsx | drift | neither | **core-wins** — core has a documented, intentional deviation from Metronic upstream (Persian comment dated ۱۴۰۵/۰۶/۱۱): caps content height and scrolls instead of clipping on short screens/high zoom, plus `rtl:rotate-180` on the sub-trigger chevron. shaback has neither fix. |
| file-upload.tsx | empty | - | — |
| form.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| github-button.tsx | shaback-only-in-vendor | shaback=vendor | — |
| gradient-background.tsx | shaback-only-in-vendor | shaback=vendor | — |
| grid-background.tsx | shaback-only-in-vendor | shaback=vendor | — |
| hover-background.tsx | shaback-only-in-vendor | shaback=vendor | — |
| hover-card.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| input-otp.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| input.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| kanban.tsx | shaback-only-in-vendor | neither | — |
| kbd.tsx | shaback-only-in-vendor | shaback=vendor | — |
| label.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| marquee.tsx | shaback-only-in-vendor | shaback=vendor | — |
| menubar.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| navigation-menu.tsx | drift | core=vendor | **shaback-fix** — shaback positions the mega-menu content with logical `start-0`; core hardcodes `left-0`, which puts the panel on the wrong side under RTL. Same bug class as resizable.tsx below — worth a sweep of the rest of `packages/core/ui` for the same `left-`/`right-` vs `start-`/`end-` mistake. |
| pagination.tsx | drift | shaback=vendor | **core-wins** — core converted "pagination"/"More pages" to `useTranslation()`; shaback hardcodes English. |
| popover.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| progress.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| radio-group.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| resizable.tsx | drift | neither | **shaback-fix** — shaback uses logical `start-0` for the vertical resize-handle's `::after` offset; core hardcodes `left-0` — wrong side under RTL. Same bug as navigation-menu.tsx. |
| scroll-area.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| scrollspy.tsx | shaback-only-in-vendor | shaback=vendor | — |
| select.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| separator.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| sheet.tsx | drift | shaback=vendor | **core-wins** — core adds `overflow-hidden` + `max-h-[85vh]` on top/bottom sheet variants and makes `sheet-body` scrollable, fixing tall content overflowing the viewport; shaback/vendor lack that. Also converted the close label to `useTranslation()`. |
| shimmering-text.tsx | shaback-only-in-vendor | shaback=vendor | — |
| skeleton.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| skeleton-with-pattern.tsx | shaback-only-in-vendor | shaback=vendor | — |
| slider.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| sliding-number.tsx | shaback-only-in-vendor | shaback=vendor | — |
| sonner.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| sortable.tsx | shaback-only-in-vendor | neither | — |
| stepper.tsx | drift | neither | **core-wins** — core replaces a render-time read of `btnRef.current` inside `useMemo` (a ref read during render is unreliable — React doesn't guarantee refs are attached yet) with `useState` + `useEffect`, with a comment explaining exactly why. A genuine React-correctness fix shaback doesn't have. |
| svg-text.tsx | shaback-only-in-vendor | shaback=vendor | — |
| switch.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| table.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| tabs.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| textarea.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| text-reveal.tsx | shaback-only-in-vendor | shaback=vendor | — |
| toggle-group.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| toggle.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| tooltip.tsx | identical-modulo-imports | shaback=vendorcore=vendor | — |
| tree.tsx | shaback-only-in-vendor | neither | — |
| typing-text.tsx | shaback-only-in-vendor | shaback=vendor | — |
| video-text.tsx | shaback-only-in-vendor | shaback=vendor | — |
| word-rotate.tsx | shaback-only-in-vendor | shaback=vendor | — |
| calendar/ (dir, 18 files) | shaback-only | - | — |

## Diffs for `core=vendor`/`neither` drift rows

<details>
<summary><code>accordion-menu.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
7c7
< import { cn } from '@/lib/utils';
---
> import { cn } from '../../lib/utils';
57c57,59
<   React.useEffect(() => {
---
>   const [prevSelectedValue, setPrevSelectedValue] = React.useState(selectedValue);
>   if (selectedValue !== prevSelectedValue) {
>     setPrevSelectedValue(selectedValue);
59c61
<   }, [selectedValue]);
---
>   }
197c199
<   'relative cursor-pointer select-none flex w-full text-start items-center text-foreground rounded-lg gap-2 px-2 py-1.5 text-sm outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground disabled:opacity-50 disabled:bg-transparent focus-visible:bg-accent focus-visible:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:opacity-60 [&_svg:not([class*=size-])]:size-4 [&_svg]:shrink-0 [&_a]:flex [&>a]:w-full [&>a]:items-center [&>a]:gap-2',
---
>   'relative cursor-pointer select-none flex w-full text-start items-center text-foreground rounded-lg gap-2 text-sm outline-hidden transition-colors hover:bg-accent hover:text-accent-foreground data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground disabled:opacity-50 disabled:bg-transparent focus-visible:bg-accent focus-visible:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:opacity-60 [&_svg:not([class*=size-])]:size-4 [&_svg]:shrink-0 [&_a]:flex [&>a]:w-full [&>a]:items-center [&>a]:gap-2  [&>a]:px-2 [&>a]:py-1.5',
239,253d240
< 
<             const target = e.target as HTMLElement;
<             const directAnchor = target.closest('a[href]') as HTMLAnchorElement | null;
<             if (directAnchor) {
<               return;
<             }
< 
<             const container = e.currentTarget as HTMLElement;
<             const anchor = container.querySelector('a[href]') as HTMLAnchorElement | null;
<             if (anchor) {
<               anchor.click();
<               e.preventDefault();
<               return;
<             }
< 
260,262c247,249
<               const anchor = target.querySelector('a[href]') as HTMLAnchorElement | null;
<               if (anchor) {
<                 anchor.click();
---
>               const firstChild = target.firstElementChild as HTMLElement | null;
>               if (firstChild) {
>                 firstChild.click();
```

</details>

<details>
<summary><code>avatar.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
3a4
> import { cn } from '../../lib/utils';
6d6
< import { cn } from '@/lib/utils';
8,10c8
< const avatarStatusVariants = cva(
<   'flex items-center rounded-full size-2 border-2 border-background',
<   {
---
> const avatarStatusVariants = cva('flex items-center rounded-full size-2 border-2 border-background', {
22,23c20
<   },
< );
---
> });
25,28c22
< function Avatar({
<   className,
<   ...props
< }: React.ComponentProps<typeof AvatarPrimitive.Root>) {
---
> function Avatar({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Root>) {
30,34c24
<     <AvatarPrimitive.Root
<       data-slot="avatar"
<       className={cn('relative flex shrink-0 size-10', className)}
<       {...props}
<     />
---
>     <AvatarPrimitive.Root data-slot="avatar" className={cn('relative flex shrink-0 size-10', className)} {...props} />
38,41c28
< function AvatarImage({
<   className,
<   ...props
< }: React.ComponentProps<typeof AvatarPrimitive.Image>) {
---
> function AvatarImage({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Image>) {
44,48c31
<       <AvatarPrimitive.Image
<         data-slot="avatar-image"
<         className={cn('aspect-square h-full w-full object-cover object-center')}
<         {...props}
<       />
---
>       <AvatarPrimitive.Image data-slot="avatar-image" className={cn('aspect-square h-full w-full')} {...props} />
53,56c36
< function AvatarFallback({
<   className,
<   ...props
< }: React.ComponentProps<typeof AvatarPrimitive.Fallback>) {
---
> function AvatarFallback({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Fallback>) {
69,72c49
< function AvatarIndicator({
<   className,
<   ...props
< }: React.HTMLAttributes<HTMLDivElement>) {
---
> function AvatarIndicator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
76,79c53
<       className={cn(
<         'absolute flex size-6 items-center justify-center',
<         className,
<       )}
---
>       className={cn('absolute flex size-6 items-center justify-center', className)}
89,97c63,64
< }: React.HTMLAttributes<HTMLDivElement> &
<   VariantProps<typeof avatarStatusVariants>) {
<   return (
<     <div
<       data-slot="avatar-status"
<       className={cn(avatarStatusVariants({ variant }), className)}
<       {...props}
<     />
<   );
---
> }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof avatarStatusVariants>) {
>   return <div data-slot="avatar-status" className={cn(avatarStatusVariants({ variant }), className)} {...props} />;
100,107c67
< export {
<   Avatar,
<   AvatarFallback,
<   AvatarImage,
<   AvatarIndicator,
<   AvatarStatus,
<   avatarStatusVariants,
< };
---
> export { Avatar, AvatarFallback, AvatarImage, AvatarIndicator, AvatarStatus, avatarStatusVariants };
```

</details>

<details>
<summary><code>code.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
2,4c2,4
< import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
< import { cn } from '@/lib/utils';
< import { Button } from '@/components/ui/button';
---
> import { useCopyToClipboard } from '../../hooks/use-copy-to-clipboard';
> import { cn } from '../../lib/utils';
> import { Button } from './button';
44c44
<   const { copyToClipboard, isCopied } = useCopyToClipboard();
---
>   const { isCopied: copied, copyToClipboard: copy } = useCopyToClipboard();
59c59
<           onClick={() => copyToClipboard(textToCopy)}
---
>           onClick={() => copy(textToCopy)}
61c61
<           {isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
---
>           {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
```

</details>

<details>
<summary><code>command.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
3a4,5
> import { cn } from '../../lib/utils';
> import { Dialog, DialogContent, DialogTitle } from './dialog';
7,8d8
< import { cn } from '@/lib/utils';
< import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
10,13c10
< function Command({
<   className,
<   ...props
< }: React.ComponentProps<typeof CommandPrimitive>) {
---
> function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
27,31c24
< const CommandDialog = ({
<   children,
<   className,
<   ...props
< }: CommandDialogProps) => {
---
> const CommandDialog = ({ children, className, ...props }: CommandDialogProps) => {
44,47c37
< function CommandInput({
<   className,
<   ...props
< }: React.ComponentProps<typeof CommandPrimitive.Input>) {
---
> function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
49,53c39
<     <div
<       className="flex items-center border-border border-b px-3"
<       cmdk-input-wrapper=""
<       data-slot="command-input"
<     >
---
>     <div className="flex items-center border-border border-b px-3" cmdk-input-wrapper="" data-slot="command-input">
66,69c52
< function CommandList({
<   className,
<   ...props
< }: React.ComponentProps<typeof CommandPrimitive.List>) {
---
> function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
73,76c56
<       className={cn(
<         'max-h-[300px] overflow-y-auto overflow-x-hidden',
<         className,
<       )}
---
>       className={cn('max-h-[300px] overflow-y-auto overflow-x-hidden', className)}
82,91c62,63
< function CommandEmpty({
<   ...props
< }: React.ComponentProps<typeof CommandPrimitive.Empty>) {
<   return (
<     <CommandPrimitive.Empty
<       data-slot="command-empty"
<       className="py-6 text-center text-sm"
<       {...props}
<     />
<   );
---
> function CommandEmpty({ ...props }: React.ComponentProps<typeof CommandPrimitive.Empty>) {
>   return <CommandPrimitive.Empty data-slot="command-empty" className="py-6 text-center text-sm" {...props} />;
94,97c66
< function CommandGroup({
<   className,
<   ...props
< }: React.ComponentProps<typeof CommandPrimitive.Group>) {
---
> function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Group>) {
110,113c79
< function CommandSeparator({
<   className,
<   ...props
< }: React.ComponentProps<typeof CommandPrimitive.Separator>) {
---
> function CommandSeparator({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Separator>) {
123,126c89
< function CommandItem({
<   className,
<   ...props
< }: React.ComponentProps<typeof CommandPrimitive.Item>) {
---
> function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
139,142c102
< const CommandShortcut = ({
<   className,
<   ...props
< }: React.HTMLAttributes<HTMLSpanElement>) => {
---
> const CommandShortcut = ({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) => {
146,149c106
<       className={cn(
<         'ms-auto text-xs tracking-widest text-muted-foreground',
<         className,
<       )}
---
>       className={cn('ms-auto text-xs tracking-widest text-muted-foreground', className)}
159,163c116
< function CommandCheck({
<   icon: Icon = Check,
<   className,
<   ...props
< }: ButtonArrowProps) {
---
> function CommandCheck({ icon: Icon = Check, className, ...props }: ButtonArrowProps) {
```

</details>

<details>
<summary><code>data-grid-column-header.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
2,4c2,5
< import { cn } from '@/lib/utils';
< import { Button } from '@/components/ui/button';
< import { useDataGrid } from '@/components/ui/data-grid';
---
> import { useTranslation } from 'react-i18next';
> import { cn } from '../../lib/utils';
> import { Button } from './button';
> import { useDataGrid } from './data-grid';
17c18
< } from '@/components/ui/dropdown-menu';
---
> } from './dropdown-menu';
49a51
>   const { t } = useTranslation();
139,140c141,142
<         aria-label={`برداشتن پین ستون ${title}`}
<         title={`برداشتن پین ستون ${title}`}
---
>         aria-label={t('atlasUi.dataGrid.unpinColumn', { defaultValue: 'Unpin {{title}} column', title })}
>         title={t('atlasUi.dataGrid.unpinColumn', { defaultValue: 'Unpin {{title}} column', title })}
170c172
<                   <span className="grow">صعودی</span>
---
>                   <span className="grow">{t('atlasUi.dataGrid.asc', { defaultValue: 'Asc' })}</span>
184c186
<                   <span className="grow">نزولی</span>
---
>                   <span className="grow">{t('atlasUi.dataGrid.desc', { defaultValue: 'Desc' })}</span>
198c200
<                   <span className="grow">پین به چپ</span>
---
>                   <span className="grow">{t('atlasUi.dataGrid.pinToLeft', { defaultValue: 'Pin to left' })}</span>
203c205
<                   <span className="grow">پین به راست</span>
---
>                   <span className="grow">{t('atlasUi.dataGrid.pinToRight', { defaultValue: 'Pin to right' })}</span>
217c219
<                   <span>انتقال به چپ</span>
---
>                   <span>{t('atlasUi.dataGrid.moveToLeft', { defaultValue: 'Move to Left' })}</span>
224c226
<                   <span>انتقال به راست</span>
---
>                   <span>{t('atlasUi.dataGrid.moveToRight', { defaultValue: 'Move to Right' })}</span>
237c239
<                   <span>ستون‌ها</span>
---
>                   <span>{t('atlasUi.dataGrid.columns', { defaultValue: 'Columns' })}</span>
```

</details>

<details>
<summary><code>data-grid-column-visibility.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
1a2
> import { useTranslation } from 'react-i18next';
8c9
< } from '@/components/ui/dropdown-menu';
---
> } from './dropdown-menu';
11a13
>   const { t } = useTranslation();
16c18,20
<         <DropdownMenuLabel className="font-medium">تغییر وضعیت ستون‌ها</DropdownMenuLabel>
---
>         <DropdownMenuLabel className="font-medium">
>           {t('atlasUi.dataGrid.toggleColumns', { defaultValue: 'Toggle Columns' })}
>         </DropdownMenuLabel>
```

</details>

<details>
<summary><code>data-grid-pagination.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
2,5c2,6
< import { Button } from '@/components/ui/button';
< import { useDataGrid } from '@/components/ui/data-grid';
< import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
< import { Skeleton } from '@/components/ui/skeleton';
---
> import { useTranslation } from 'react-i18next';
> import { Button } from './button';
> import { useDataGrid } from './data-grid';
> import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';
> import { Skeleton } from './skeleton';
7c8
< import { cn } from '@/lib/utils';
---
> import { cn } from '../../lib/utils';
23a25
>   const { t } = useTranslation();
32c34
<     info: '{from} - {to} از {count}',
---
>     info: t('atlasUi.dataGrid.paginationInfo', { defaultValue: '{from} - {to} of {count}' }),
52c54
<     : `${from} - ${to} of ${recordCount}`;
---
>     : `${from} - ${to} ${t('atlasUi.dataGrid.of', { defaultValue: 'of' })} ${recordCount}`;
136c138,140
<             <div className="text-sm text-muted-foreground">ردیف در صفحه</div>
---
>             <div className="text-sm text-muted-foreground">
>               {t('atlasUi.dataGrid.rowsPerPage', { defaultValue: 'Rows per page' })}
>             </div>
175c179,181
<                   <span className="sr-only">رفتن به صفحه قبل</span>
---
>                   <span className="sr-only">
>                     {t('atlasUi.dataGrid.goToPreviousPage', { defaultValue: 'Go to previous page' })}
>                   </span>
193c199,201
<                   <span className="sr-only">رفتن به صفحه بعد</span>
---
>                   <span className="sr-only">
>                     {t('atlasUi.dataGrid.goToNextPage', { defaultValue: 'Go to next page' })}
>                   </span>
```

</details>

<details>
<summary><code>data-grid-table-dnd.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
0a1,2
> 'use client';
> 
2,3c4,6
< import { Button } from '@/components/ui/button';
< import { useDataGrid } from '@/components/ui/data-grid';
---
> import { useTranslation } from 'react-i18next';
> import { Button } from './button';
> import { useDataGrid } from './data-grid';
18c21
< } from '@/components/ui/data-grid-table';
---
> } from './data-grid-table';
37a41
>   const { t } = useTranslation();
63c67
<           aria-label="Drag to reorder"
---
>           aria-label={t('atlasUi.dataGrid.dragToReorder', { defaultValue: 'Drag to reorder' })}
114a119,120
>               console.log('table.getState().columnOrder:', table.getState().columnOrder);
> 
```

</details>

<details>
<summary><code>data-grid-table.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
3,4c3,4
< import { Checkbox } from '@/components/ui/checkbox';
< import { useDataGrid } from '@/components/ui/data-grid';
---
> import { Checkbox } from './checkbox';
> import { useDataGrid } from './data-grid';
5a6
> import { useTranslation } from 'react-i18next';
7c8
< import { cn } from '@/lib/utils';
---
> import { cn } from '../../lib/utils';
345a347
>   const { t } = useTranslation();
351c353
<         {props.emptyMessage || 'داده‌ای موجود نیست'}
---
>         {props.emptyMessage || t('atlasUi.dataGrid.noDataAvailable', { defaultValue: 'No data available' })}
382a385
>   const { t } = useTranslation();
391c394
<         aria-label="انتخاب ردیف"
---
>         aria-label={t('atlasUi.dataGrid.selectRow', { defaultValue: 'Select row' })}
400a404
>   const { t } = useTranslation();
407c411
<       aria-label="انتخاب همه"
---
>       aria-label={t('atlasUi.dataGrid.selectAll', { defaultValue: 'Select all' })}
```

</details>

<details>
<summary><code>dropdown-menu.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
4c4
< import { cn } from '@/lib/utils';
---
> import { cn } from '../../lib/utils';
43c43
<       <ChevronRight data-slot="dropdown-menu-sub-trigger-indicator" className="ms-auto size-3.5!" />
---
>       <ChevronRight data-slot="dropdown-menu-sub-trigger-indicator" className="ms-auto size-3.5! rtl:rotate-180" />
50d49
<   sideOffset = 2,
56,58c55,57
<       sideOffset={sideOffset}
<       avoidCollisions={true}
<       collisionPadding={12}
---
>       // انحراف عمدی از Metronic upstream (۱۴۰۵/۰۶/۱۱): upstream فقط overflow-hidden
>       // دارد و max-height ندارد، پس در زوم بالا یا نمایشگر کم‌ارتفاع منو بریده می‌شود.
>       collisionPadding={8}
60c59
<         'space-y-0.5 z-50 min-w-[8rem] max-w-[calc(100vw-1.5rem)] overflow-hidden shadow-md shadow-black/5 rounded-md border border-border bg-popover text-popover-foreground p-2 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
---
>         'space-y-0.5 z-50 min-w-[8rem] max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto shadow-md shadow-black/5 rounded-md border border-border bg-popover text-popover-foreground p-2 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
74a74,75
>       {/* انحراف عمدی از Metronic upstream (۱۴۰۵/۰۶/۱۱): upstream فقط overflow-hidden
>           دارد و max-height ندارد، پس در زوم بالا یا نمایشگر کم‌ارتفاع منو بریده می‌شود. */}
77a79
>         collisionPadding={8}
79c81
<           'space-y-0.5 z-50 min-w-[8rem] overflow-hidden rounded-md border border-border bg-popover p-2 text-popover-foreground shadow-md shadow-black/5 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
---
>           'space-y-0.5 z-50 min-w-[8rem] max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto rounded-md border border-border bg-popover p-2 text-popover-foreground shadow-md shadow-black/5 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
```

</details>

<details>
<summary><code>navigation-menu.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
3a4
> import { cn } from '../../lib/utils';
7d7
< import { cn } from '@/lib/utils';
21,24c21
<       className={cn(
<         'group/navigation-menu relative flex max-w-max flex-1 items-center justify-center',
<         className,
<       )}
---
>       className={cn('group/navigation-menu relative flex max-w-max flex-1 items-center justify-center', className)}
33,36c30
< function NavigationMenuList({
<   className,
<   ...props
< }: React.ComponentProps<typeof NavigationMenuPrimitive.List>) {
---
> function NavigationMenuList({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.List>) {
40,43c34
<       className={cn(
<         'group flex flex-1 list-none items-center justify-center gap-1',
<         className,
<       )}
---
>       className={cn('group flex flex-1 list-none items-center justify-center gap-1', className)}
49,52c40
< function NavigationMenuItem({
<   className,
<   ...props
< }: React.ComponentProps<typeof NavigationMenuPrimitive.Item>) {
---
> function NavigationMenuItem({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Item>) {
54,58c42
<     <NavigationMenuPrimitive.Item
<       data-slot="navigation-menu-item"
<       className={cn('relative', className)}
<       {...props}
<     />
---
>     <NavigationMenuPrimitive.Item data-slot="navigation-menu-item" className={cn('relative', className)} {...props} />
86,89c70
< function NavigationMenuContent({
<   className,
<   ...props
< }: React.ComponentProps<typeof NavigationMenuPrimitive.Content>) {
---
> function NavigationMenuContent({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Content>) {
94c75
<         'data-[motion^=from-]:animate-in data-[motion^=to-]:animate-out data-[motion^=from-]:fade-in data-[motion^=to-]:fade-out data-[motion=from-end]:slide-in-from-right-52! data-[motion=from-start]:slide-in-from-left-52! data-[motion=to-end]:slide-out-to-right-52! data-[motion=to-start]:slide-out-to-left-52! top-0 start-0 w-full p-2 pr-2.5 md:absolute md:w-auto',
---
>         'data-[motion^=from-]:animate-in data-[motion^=to-]:animate-out data-[motion^=from-]:fade-in data-[motion^=to-]:fade-out data-[motion=from-end]:slide-in-from-right-52! data-[motion=from-start]:slide-in-from-left-52! data-[motion=to-end]:slide-out-to-right-52! data-[motion=to-start]:slide-out-to-left-52! top-0 left-0 w-full p-2 pr-2.5 md:absolute md:w-auto',
108,112c89
<     <div
<       className={cn(
<         'absolute top-full start-0 isolate z-50 flex justify-center',
<       )}
<     >
---
>     <div className={cn('absolute top-full left-0 isolate z-50 flex justify-center')}>
125,128c102
< function NavigationMenuLink({
<   className,
<   ...props
< }: React.ComponentProps<typeof NavigationMenuPrimitive.Link>) {
---
> function NavigationMenuLink({ className, ...props }: React.ComponentProps<typeof NavigationMenuPrimitive.Link>) {
161,164d134
<   NavigationMenuContent,
<   NavigationMenuIndicator,
<   NavigationMenuItem,
<   NavigationMenuLink,
165a136,137
>   NavigationMenuItem,
>   NavigationMenuContent,
167c139,140
<   navigationMenuTriggerStyle,
---
>   NavigationMenuLink,
>   NavigationMenuIndicator,
168a142
>   navigationMenuTriggerStyle,
```

</details>

<details>
<summary><code>resizable.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
3a4
> import { cn } from '../../lib/utils';
5,6c6
< import { Group, Panel, Separator } from 'react-resizable-panels';
< import { cn } from '@/lib/utils';
---
> import { Group as PanelGroup, Panel, Separator as PanelResizeHandle } from 'react-resizable-panels';
8,12c8,9
< const ResizablePanelGroup = ({
<   className,
<   ...props
< }: React.ComponentProps<typeof Group>) => (
<   <Group
---
> const ResizablePanelGroup = ({ className, ...props }: React.ComponentProps<typeof PanelGroup>) => (
>   <PanelGroup
14,17c11
<     className={cn(
<       'flex h-full w-full data-[panel-group-direction=vertical]:flex-col',
<       className,
<     )}
---
>     className={cn('flex h-full w-full data-[panel-group-direction=vertical]:flex-col', className)}
28c22
< }: React.ComponentProps<typeof Separator> & {
---
> }: React.ComponentProps<typeof PanelResizeHandle> & {
31c25
<   <Separator
---
>   <PanelResizeHandle
34c28
<       'relative flex w-px items-center justify-center bg-border after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 data-[panel-group-direction=vertical]:h-px data-[panel-group-direction=vertical]:w-full data-[panel-group-direction=vertical]:after:start-0 data-[panel-group-direction=vertical]:after:h-1 data-[panel-group-direction=vertical]:after:w-full data-[panel-group-direction=vertical]:after:-translate-y-1/2 data-[panel-group-direction=vertical]:after:translate-x-0 [&[data-panel-group-direction=vertical]>div]:rotate-90',
---
>       'relative flex w-px items-center justify-center bg-border after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 data-[panel-group-direction=vertical]:h-px data-[panel-group-direction=vertical]:w-full data-[panel-group-direction=vertical]:after:left-0 data-[panel-group-direction=vertical]:after:h-1 data-[panel-group-direction=vertical]:after:w-full data-[panel-group-direction=vertical]:after:-translate-y-1/2 data-[panel-group-direction=vertical]:after:translate-x-0 [&[data-panel-group-direction=vertical]>div]:rotate-90',
44c38
<   </Separator>
---
>   </PanelResizeHandle>
```

</details>

<details>
<summary><code>stepper.tsx</code> — <code>diff -w</code> shaback vs core</summary>

```diff
0a1,2
> /* eslint-disable react-hooks/exhaustive-deps */
> 
5c7
< import { cn } from '@/lib/utils';
---
> import { cn } from '../../lib/utils';
205c207
<   }, [btnRef.current]);
---
>   }, []);
207,211c209,213
<   // Find our index among triggers for navigation
<   const myIdx = React.useMemo(
<     () => triggerNodes.findIndex((n: HTMLButtonElement) => n === btnRef.current),
<     [triggerNodes, btnRef.current],
<   );
---
>   // Find our index among triggers for navigation (computed in an effect — refs can't be read during render)
>   const [myIdx, setMyIdx] = React.useState(-1);
>   React.useEffect(() => {
>     setMyIdx(triggerNodes.findIndex((n: HTMLButtonElement) => n === btnRef.current));
>   }, [triggerNodes]);
```

</details>

## `file-upload.tsx` — zero bytes in shaback

`$SNAP/components/ui/file-upload.tsx` is **0 bytes**. `packages/core/ui/components/ui/file-upload.tsx`
is a real, 5954-byte implementation. Nothing in the snapshot imports it:

```bash
grep -rln "file-upload" "$SNAP"   # only hooks/use-file-upload.ts, a distinct hook — not the component
grep -rln "FileUpload" "$SNAP" | grep -v components/ui/file-upload.tsx   # same file, no other match
```

**Answer:** dead weight, safe to drop. A2 should consume core's real `file-upload.tsx`
directly; there is nothing in the empty shaback file to preserve or reconcile.

## `calendar/` directory — not in the old four-class scheme

`$SNAP/components/ui/calendar/` is a directory, not a file: **18 files**, ~80KB
(`event-calendar.tsx`, `day-view.tsx`/`week-view.tsx`/`month-view.tsx`/`agenda-view.tsx`,
drag-and-drop context, hooks, types, constants — a full custom event-calendar widget).
It sits alongside a separate, unrelated `calendar.tsx` (the shadcn-style date-picker
calendar, classified `identical-modulo-imports` above — that one *is* a straightforward
core/vendor match).

Neither `packages/core/ui/components/ui/` nor
`vendor/metronic/metronic-tailwind-react-demos/components/ui/` has a `calendar/` directory
— both only have the flat `calendar.tsx`. So this whole 18-file subsystem is shaback-only,
with no core/vendor counterpart to diff against at all. It is **actively used**:

```
app/(protected)/calendar/content.tsx:16:  import { EventCalendar } from '@/components/ui/calendar/event-calendar';
app/(protected)/calendar/content.tsx:17:  import type { CalendarEvent, CalendarView } from '@/components/ui/calendar/types';
app/(protected)/calendar/content.tsx:18:  import type { DayOccasion } from '@/components/ui/calendar/occasion-badge';
app/(protected)/calendar/content.tsx:19:  import { AgendaDaysToShow } from '@/components/ui/calendar/constants';
app/(protected)/calendar/use-calendar-posts.ts:8: import type { CalendarEvent, EventColor } from '@/components/ui/calendar/types';
```

`app/(protected)/components/dashboard-layout.tsx` also does `import { Calendar } from
'@/components/ui/calendar'` — that resolves to the sibling `calendar.tsx` file, **not**
this directory's `index.ts` (which never exports a `Calendar`, only `EventCalendar` and
friends; file-before-directory-index is also webpack/TS's own resolution order for a bare
`./calendar` specifier when both exist). No actual collision, just a confusing shared name
worth flagging so A2 doesn't assume they're the same component.

**Verdict for A2 (not a `درift` row, so no حکم column entry above, stated here instead):**
this is not a `components/ui` primitive at all — it's a page-level feature module that
happens to live under `components/ui/`. A2 should **not** try to dedupe it against
`@atlas/ui` the way it does the 78 real primitives; it needs its own carry-over decision
(most likely: move wholesale into the app, or promote to a real shared package if another
app wants an event calendar later). Flagging this for A2 rather than deciding it here —
the pack scopes A0 to classification, not migration decisions.

## Deviations from the card

1. **`ui-classify.sh` changed — one bugfix, justified.** The file-only loop
   (`find -maxdepth 1 -type f`) silently dropped `calendar/` from the table entirely: no
   row, no count, nothing. That's not a formatting nit, it's a real subsystem missing from
   A2's input with no trace that it was ever considered. Added a second loop that gives
   every top-level directory its own row (existence check against core/vendor, not a
   content diff — directories aren't file-for-file comparable the way the existing classes
   assume). Minimum fix: 9 lines, no change to the existing file-loop's behavior or output
   format. Committed separately (`151c92dd`) before this doc, per the coordinator's
   incremental-commit instruction.
2. **Real counts differ from the card's stated old expectation**, per the "report the real
   number" rule: 36/20/21/1/1 now vs. the card's stated 39/17/21/1 (which itself summed to
   78, not 79 — see §Counts). Reported as observed, not adjusted to match.
3. **Improvement beyond the card's ask:** for the 7 `drift` rows where `vendor-match` is
   `shaback=vendor` (i.e. shaback never diverged from old vendor — only core moved), the
   card only requires a per-file diff block for `core=vendor`/`neither` rows, so none of these
   7 carry a diff block. But leaving them as a bare `core-wins` verdict with no evidence
   would be exactly the kind of unanswered row the card is trying to prevent from reaching
   A2. Each of those 7 verdict sentences above names the specific class/line-level change
   (RTL logical properties, `useTranslation()` conversion, overflow/`max-h` fix) so A2 can
   act without re-diffing, even without a full diff block.
4. **Found, not asked for:** two real RTL bugs in `packages/core/ui` itself
   (`navigation-menu.tsx`, `resizable.tsx` both hardcode `left-0` where shaback correctly
   uses logical `start-0`) and one stale debug `console.log` in
   `data-grid-table-dnd.tsx`. These are core defects, outside this card's paths to fix —
   flagging here for whoever owns `packages/core/ui` next (A2, most likely, since it's
   already touching these files).
