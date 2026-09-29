// فاز ۲۴ گام ۳ / کارت ۲۶ — کاتالوگ گزارش‌های سیستمی (ت۳۴).
// spec: docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۳۴، بند «build» ۳)
import { TRIAL_BALANCE_DEFINITION } from './trial-balance'
import { JOURNAL_BOOK_DEFINITION, GENERAL_LEDGER_DEFINITION, SUBSIDIARY_LEDGER_DEFINITION } from './ledgers'

// 🔴 یک ردیف به ازای هر گزارش، یک خط. کارت ۳۲ (دفاتر) خط خودش را همین‌جا اضافه می‌کند.
export const SYSTEM_REPORTS = [
  TRIAL_BALANCE_DEFINITION,
  JOURNAL_BOOK_DEFINITION,
  GENERAL_LEDGER_DEFINITION,
  SUBSIDIARY_LEDGER_DEFINITION,
]
