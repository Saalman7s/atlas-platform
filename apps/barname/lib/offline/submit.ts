// Card 21 (BRB-M1, docs/barbari-demo/tasks/demo-1/cards/21.md) — the shared submit path for the
// three queueable forms (issue / delivery / discrepancy). Centralised here, once, instead of
// duplicated three times in `app/dashboard/issue/_components/waybill-form.tsx` and
// `app/dashboard/distribution/_components/{delivery-sheet,discrepancy-sheet}.tsx`.
//
// Card 27 (BRB-M3) — the actual submit logic moved to `packages/core/offline/src/submit.ts`;
// this file is now a thin re-export off the single `offlineQueue` instance `./constants.ts`
// creates, which supplies the Persian "ارسال ناموفق بود" message core no longer hardcodes (rule
// 13). Exported names are unchanged — three forms import `submitQueueable` from
// `@/lib/offline/submit` directly, and none of them is in this card's paths.
import { offlineQueue } from './constants'
import type { QueueableResult } from '@atlas/offline'

export type { QueueableResult }

export const submitQueueable = offlineQueue.submitQueueable
