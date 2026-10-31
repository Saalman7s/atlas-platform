// lib/console/auth/__checks__/console-scope.check.ts — کارت ۶۲'s own
// acceptance check (۱): `scopeFor`/`assertInstanceInScope` تابع‌های
// خالص‌اند — بی DB، بی HTTP واقعی (هیچ‌کدام هرگز `fetch` نمی‌زند؛ فقط
// `listConsoleInstances`/`getConsoleInstance` را می‌خوانند که خودشان فقط
// env را parse می‌کنند). پورت‌های ۱۴۰۶۴/۱۴۰۶۵ (کارت's own scratch-port
// rule) این‌جا فقط رشته‌ی `baseUrl` اند — هیچ listenerی باز نمی‌شود چون
// چیزی قرار نیست واقعاً به آن‌ها وصل شود.
//
//   node_modules/.bin/tsx lib/console/auth/__checks__/console-scope.check.ts
import { scopeFor, assertInstanceInScope } from '../gate'

let failed = false
let count = 0

function check(label: string, condition: boolean, detail?: string) {
  count += 1
  if (condition) {
    console.log(`PASS — ${label}`)
  } else {
    failed = true
    console.log(`FAIL — ${label}${detail ? ` (${detail})` : ''}`)
  }
}

// نمونه‌های ساختگی: `tech01` و `saeed` هر دو واقعاً پیکربندی‌شده‌اند
// (توکن دارند)؛ `ghost` عمداً در هیچ‌کدام نیست.
process.env.SMART_ORG_CONSOLE_INSTANCES = 'tech01=http://127.0.0.1:14064,saeed=http://127.0.0.1:14065'
process.env.SMART_ORG_CONSOLE_INSTANCE_TOKENS = 'tech01=tok-tech01,saeed=tok-saeed'

// OWNER ⇒ همه‌چیز، بی‌نیاز به linuxUser.
const ownerScope = scopeFor({ role: 'OWNER', isPlatformAdmin: false, linuxUser: null })
check('OWNER ⇒ { kind: "all" }', ownerScope?.kind === 'all', JSON.stringify(ownerScope))

// PlatformAdmin غیر-OWNER ⇒ همه‌چیز.
const adminScope = scopeFor({ role: 'MEMBER', isPlatformAdmin: true, linuxUser: null })
check('PlatformAdmin غیر-OWNER ⇒ { kind: "all" }', adminScope?.kind === 'all', JSON.stringify(adminScope))

// عضوِ معمولی با linuxUser='tech01' و نمونه‌اش در env ⇒ own/tech01.
const tech01Scope = scopeFor({ role: 'MEMBER', isPlatformAdmin: false, linuxUser: 'tech01' })
check(
  "عضو linuxUser='tech01' ⇒ { kind: 'own', instance: 'tech01' }",
  tech01Scope?.kind === 'own' && tech01Scope.instance === 'tech01',
  JSON.stringify(tech01Scope),
)

if (tech01Scope) {
  // نمونه‌ی 'saeed' خودش در env پیکربندی‌شده، فقط مال این کاربر نیست ⇒ رد.
  check(
    "assertInstanceInScope(own/tech01, 'saeed') ⇒ رد",
    assertInstanceInScope({ scope: tech01Scope }, 'saeed') === false,
  )
  // «ایستگاه ≠ نمونه»: خودِ تابع ایستگاه نمی‌گیرد، فقط کلیدِ نمونه — نمونه‌ی
  // tech01 دو ایستگاه دارد (tech01 و tech01-redman، تصمیم ۲۰-ت) و هر دو از
  // همین یک فراخوانی قبول می‌شوند، چون کلیدِ نمونه برای هر دو یکسان است.
  check(
    "assertInstanceInScope(own/tech01, 'tech01') ⇒ قبول (ایستگاه tech01)",
    assertInstanceInScope({ scope: tech01Scope }, 'tech01') === true,
  )
  check(
    "assertInstanceInScope(own/tech01, 'tech01') ⇒ قبول (همین نمونه، ایستگاه tech01-redman)",
    assertInstanceInScope({ scope: tech01Scope }, 'tech01') === true,
  )
}

// عضوی با linuxUser=null ⇒ null (در getConsoleGate یعنی رد، دلیل
// 'no-linux-user' — نگاشتِ یک‌خطی و بی‌شاخه، همان‌جا).
const noLinuxScope = scopeFor({ role: 'MEMBER', isPlatformAdmin: false, linuxUser: null })
check("عضو linuxUser=null ⇒ null (رد، دلیل 'no-linux-user')", noLinuxScope === null)

// عضوی با linuxUser='ghost' که نمونه‌اش در env نیست ⇒ null (رد).
const ghostScope = scopeFor({ role: 'MEMBER', isPlatformAdmin: false, linuxUser: 'ghost' })
check("عضو linuxUser='ghost' (بی نمونه در env) ⇒ null (رد)", ghostScope === null)

if (failed) {
  console.error(`\nconsole-scope.check.ts: at least one of ${count} cases FAILED`)
  process.exit(1)
}
console.log(`\nconsole-scope.check.ts: all ${count} cases PASS`)
