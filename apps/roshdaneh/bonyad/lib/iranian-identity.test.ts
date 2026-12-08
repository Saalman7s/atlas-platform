import assert from 'node:assert/strict'
import test from 'node:test'
import { isValidIranianNationalCode, normalizeIranianDigits } from './iranian-identity'

test('normalizes Persian and Arabic numerals', () => {
  assert.equal(normalizeIranianDigits('۱۲۳۴۵۶۷۸۹۱'), '1234567891')
  assert.equal(normalizeIranianDigits('١٢٣٤٥٦٧٨٩١'), '1234567891')
})

test('checks the national code checksum and rejects repeated or altered digits', () => {
  assert.equal(isValidIranianNationalCode('1234567891'), true)
  assert.equal(isValidIranianNationalCode('۱۲۳۴۵۶۷۸۹۱'), true)
  assert.equal(isValidIranianNationalCode('1234567890'), false)
  assert.equal(isValidIranianNationalCode('1111111111'), false)
  assert.equal(isValidIranianNationalCode('123456789'), false)
})
