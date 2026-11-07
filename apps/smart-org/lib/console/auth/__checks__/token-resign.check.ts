// lib/console/auth/__checks__/token-resign.check.ts — قسمتی از کارت SMO-M28.
// بسنج که `resignUnlockTokenFor` یک توکن امضاشده با secret ی A را
// برمی‌گرداند که با secret ی B verify می‌شود — و با A دیگر valid نیست.
// همچنین برای یکسان‌بودن A و B (instance ی saeed) خروجی با ورودی یکسان است.
//
// بدون HTTP، بدون DB، بدون env واقعی — فقط رمزنگاری خالص.
//
//   node_modules/.bin/tsx lib/console/auth/__checks__/token-resign.check.ts
import { createHmac } from 'crypto'
import { resignUnlockTokenFor, issueUnlockToken, verifyUnlockToken } from '../token'

// از آنجا که issueUnlockToken از process.env می‌خواند، آن را پیش از import
// تنظیم می‌کنیم — module evaluation زود اتفاق می‌افتد.
const SECRET_A = 'secret-panel-a1b2c3d4'
const SECRET_B = 'secret-instance-sec01'
process.env.SESSION_CONSOLE_TOKEN = SECRET_A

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

// تابع کمکی: verify با یک secret دلخواه (بدون نیاز به env)
function verifyWithSecret(token: string, secret: string): boolean {
  const dot = token.indexOf('.')
  if (dot === -1) return false
  const payloadB64 = token.slice(0, dot)
  const sig = token.slice(dot + 1)
  const payloadRaw = Buffer.from(payloadB64, 'base64url')
  const expected = createHmac('sha256', secret).update(payloadRaw).digest('base64url')
  return sig === expected
}

// ۱. یک توکن معتبر با SECRET_A بساز
const tokenA = issueUnlockToken('user-42', 'write')
check('توکن اولیه با SECRET_A verify می‌شود', verifyWithSecret(tokenA, SECRET_A))
check('توکن اولیه با SECRET_B verify نمی‌شود', !verifyWithSecret(tokenA, SECRET_B))

// ۲. resign با SECRET_B
const tokenB = resignUnlockTokenFor(tokenA, SECRET_B)
check('resignUnlockTokenFor مقدار null برنمی‌گرداند', tokenB !== null)
if (tokenB !== null) {
  check('توکن resign‌شده با SECRET_B verify می‌شود', verifyWithSecret(tokenB, SECRET_B))
  check('توکن resign‌شده با SECRET_A دیگر valid نیست', !verifyWithSecret(tokenB, SECRET_A))

  // payload یکسان است (userId|verbClass|exp تغییر نکرده)
  const payloadA = tokenA.split('.')[0]
  const payloadB = tokenB.split('.')[0]
  check('payload بعد از resign یکسان است', payloadA === payloadB, `A=${payloadA} B=${payloadB}`)

  // verifyUnlockToken پنل که با env (=SECRET_A) کار می‌کند، توکن resign‌شده را رد می‌کند
  const panelVerified = verifyUnlockToken(tokenB, 'user-42', 'write')
  check('پنل (با SECRET_A) توکن resign‌شده با B را رد می‌کند', panelVerified === null)
}

// ۳. resign با همان SECRET_A ⇒ خروجی با ورودی یکسان است (instance ی saeed)
const tokenSame = resignUnlockTokenFor(tokenA, SECRET_A)
check('resign با همان secret ⇒ توکن یکسان برمی‌گردد', tokenSame === tokenA, `expected=${tokenA} got=${tokenSame}`)

// ۴. ورودی‌های نامعتبر ⇒ null
check('رشته‌ی خالی ⇒ null', resignUnlockTokenFor('', SECRET_B) === null)
check('توکن بدون نقطه ⇒ null', resignUnlockTokenFor('nodotatall', SECRET_B) === null)
check('secret خالی ⇒ null', resignUnlockTokenFor(tokenA, '') === null)

if (failed) {
  console.error(`\ntoken-resign.check.ts: at least one of ${count} cases FAILED`)
  process.exit(1)
}
console.log(`\ntoken-resign.check.ts: all ${count} cases PASS`)
