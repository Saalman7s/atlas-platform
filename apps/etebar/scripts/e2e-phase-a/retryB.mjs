import { check } from './lib.mjs'
import { signIn, sharesMe, purchase } from './flow.mjs'
const c = await signIn('B', '2')
const me = await sharesMe(c)
check('2', 'B: پس از پرداخت ناموفق، خرید دوباره باز (EXACT ۲۰)', me?.purchaseRule?.kind === 'EXACT' && me.purchaseRule.quantity === 20, JSON.stringify(me?.purchaseRule))
const ok = await purchase(c, 20)
check('2', 'B: خرید دوباره ⇒ لینک درگاه', ok.status === 201, `HTTP ${ok.status}`)
console.log('TRACK', ok.json?.data?.paymentUrl?.split('/').pop())
