import assert from 'node:assert/strict'
import test from 'node:test'
import { readFormDataWithLimit, RequestBodyTooLargeError } from './form-data'

test('rejects request bodies over the cap even without a content-length header', async () => {
  const request = new Request('https://example.test/registration', { method: 'POST', body: new Uint8Array(33) })
  await assert.rejects(readFormDataWithLimit(request, 32), RequestBodyTooLargeError)
})

test('parses multipart forms under the cap', async () => {
  const boundary = 'roshdaneh-test-boundary'
  const payload = `--${boundary}\r\nContent-Disposition: form-data; name="consent"\r\n\r\non\r\n--${boundary}--\r\n`
  const request = new Request('https://example.test/registration', {
    method: 'POST',
    headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
    body: payload,
  })
  const form = await readFormDataWithLimit(request, 1024)
  assert.equal(form.get('consent'), 'on')
})
