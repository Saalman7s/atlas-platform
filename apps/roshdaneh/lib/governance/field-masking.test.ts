import { describe, expect, it } from 'vitest'
import { financialProjection, maskCardNumber, maskPhone } from './field-masking'

describe('financial field masking', () => {
  it('keeps only the last four card digits and hides names', () => {
    expect(maskCardNumber('6037997512345678')).toBe('•••• •••• •••• 5678')
    expect(maskPhone('09121234567')).toBe('091***67')
    expect(financialProjection({ destinationCardNumber: '6037997512345678', payerName: 'علی رضایی', amountRial: 100 } as never)).toMatchObject({ destinationCardNumber: '•••• •••• •••• 5678', payerName: 'ع***', amountRial: 100 })
  })
})
