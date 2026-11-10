// Moved to `@atlas/ui` (`packages/core/ui/components/common/detail-list.tsx`) — rule ۰: the
// Metronic label-value `<dl>` has no barname logic in it, so it belongs in core, not here.
// This file stays as a one-line re-export only so the four tabs of this page keep importing
// `./detail-list`; it holds no markup of its own. New consumers import from `@atlas/ui` directly.
export { DetailList, DetailRow } from '@atlas/ui'
