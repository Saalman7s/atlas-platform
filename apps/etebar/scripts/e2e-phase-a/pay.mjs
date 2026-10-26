// Zibal sandbox over HTTP: start page → redirect link (success or ?cancel=1) → our callback (followed manually)
// usage: node pay.mjs <trackId> success|fail
const [trackId, mode] = process.argv.slice(2)
const html = await (await fetch(`https://gateway.zibal.ir/start/${trackId}`)).text()
let m = html.match(/https:\/\/gateway\.zibal\.ir\/redirect\/[0-9a-f]+/)
if (!m) {
  // buttons can live in an iframe — follow it
  const src = html.match(/<iframe[^>]+src="([^"]+)"/)?.[1]
  if (src) {
    const inner = await (await fetch(new URL(src, 'https://gateway.zibal.ir').href)).text()
    m = inner.match(/https:\/\/gateway\.zibal\.ir\/redirect\/[0-9a-f]+/)
  }
}
if (!m) { console.log('no redirect link found'); process.exit(1) }
const url = mode === 'fail' ? `${m[0]}?cancel=1` : m[0]
let res = await fetch(url, { redirect: 'manual' })
let loc = res.headers.get('location')
for (let i = 0; i < 5 && loc && !loc.includes('/api/shares/payment-callback'); i++) {
  res = await fetch(new URL(loc, url).href, { redirect: 'manual' })
  loc = res.headers.get('location')
}
if (!loc) {
  const body = await res.text()
  loc = body.match(/http:\/\/localhost:4100\/api\/shares\/payment-callback[^"'<\s]*/)?.[0]?.replace(/&amp;/g, '&')
}
console.log('callback:', loc?.replace(/trackId=\d+/, 'trackId=…'))
const cb = await fetch(loc, { redirect: 'manual' })
console.log('our redirect:', cb.status, cb.headers.get('location'))
