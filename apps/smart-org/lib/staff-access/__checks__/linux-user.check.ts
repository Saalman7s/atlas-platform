// lib/staff-access/__checks__/linux-user.check.ts — card ۶۸'s acceptance
// check: `normalizeLinuxUser` function tests
//
//   npx tsx apps/smart-org/lib/staff-access/__checks__/linux-user.check.ts

import { normalizeLinuxUser, INVALID_LINUX_USER } from '../linux-user'

let failed = false
function check(label: string, condition: boolean, detail?: string) {
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}${detail ? ` (${detail})` : ''}`)
  }
}

function main() {
  let totalTests = 0

  // ── قبول: معتبر ──────────────────────────────────────────────────────
  totalTests++
  check('tech01 ⇒ "tech01"', normalizeLinuxUser('tech01') === 'tech01')

  totalTests++
  check('"  saeed  " ⇒ "saeed"', normalizeLinuxUser('  saeed  ') === 'saeed')

  totalTests++
  check('_svc ⇒ "_svc"', normalizeLinuxUser('_svc') === '_svc')

  totalTests++
  check('a-b_1 ⇒ "a-b_1"', normalizeLinuxUser('a-b_1') === 'a-b_1')

  totalTests++
  check('۳۲ نویسه‌ی مجاز (a + 31 more) ⇒ قبول',
    normalizeLinuxUser('a' + 'a'.repeat(31)) === 'a' + 'a'.repeat(31))

  totalTests++
  check('"tech01\\n" (trailing newline trimmed) ⇒ "tech01"',
    normalizeLinuxUser('tech01\n') === 'tech01')

  // ── null: خالی/فاصله یا null/undefined ──────────────────────────────
  totalTests++
  check('"" ⇒ null', normalizeLinuxUser('') === null)

  totalTests++
  check('"   " ⇒ null', normalizeLinuxUser('   ') === null)

  totalTests++
  check('null ⇒ null', normalizeLinuxUser(null) === null)

  totalTests++
  check('undefined ⇒ null', normalizeLinuxUser(undefined) === null)

  // ── INVALID_LINUX_USER: نامعتبر ───────────────────────────────────────
  totalTests++
  check('Tech01 (حروف بزرگ) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser('Tech01') === INVALID_LINUX_USER)

  totalTests++
  check('a b (فاصله) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser('a b') === INVALID_LINUX_USER)

  totalTests++
  check('../x (slash) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser('../x') === INVALID_LINUX_USER)

  totalTests++
  check('1abc (شروع با رقم) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser('1abc') === INVALID_LINUX_USER)

  totalTests++
  check('-x (شروع با dash) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser('-x') === INVALID_LINUX_USER)

  totalTests++
  check('۳۳ نویسه (بیش از حد) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser('a' + 'a'.repeat(32)) === INVALID_LINUX_USER)

  totalTests++
  check('۴۰ نویسه ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser('a' + 'a'.repeat(39)) === INVALID_LINUX_USER)

  totalTests++
  check('"tech\\n01" (embedded newline) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser('tech\n01') === INVALID_LINUX_USER)

  totalTests++
  check('42 (عدد) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser(42) === INVALID_LINUX_USER)

  totalTests++
  check('{} (object) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser({}) === INVALID_LINUX_USER)

  totalTests++
  check('"root;id" (semicolon) ⇒ INVALID_LINUX_USER',
    normalizeLinuxUser('root;id') === INVALID_LINUX_USER)

  console.log(`\nTotal: ${totalTests} tests`)

  if (failed) {
    console.error('linux-user.check.ts: at least one case FAILED')
    process.exit(1)
  }
  console.log('linux-user.check.ts: all cases PASS')
}

main()
