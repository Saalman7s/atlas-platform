import { describe, expect, it } from 'vitest'
import { checkReopenPreconditions, type CheckReopenPreconditionsInput } from './reopen-preconditions'

/** ورودی پایه‌ای که هر چهار پیش‌شرط را عبور می‌دهد — هر تست فقط یک بخش را خراب می‌کند. */
function validInput(): CheckReopenPreconditionsInput {
  return {
    actorRole: 'SUPER_ADMIN',
    period: { status: 'CLOSED', jalaliYear: 1405, quarter: 2 },
    laterPeriods: [{ jalaliYear: 1405, quarter: 3, status: 'OPEN' }],
    distributions: [{ stakeholderId: 's1', stakeholderName: 'آقای رضایی', settlement: 'RETAINED' }],
  }
}

describe('checkReopenPreconditions', () => {
  it('وقتی هر چهار پیش‌شرط برقرار است، [] برمی‌گرداند', () => {
    expect(checkReopenPreconditions(validInput())).toEqual([])
  })

  it('یافتهٔ ۱ — نقش ADMIN (نه SUPER_ADMIN) رد می‌شود', () => {
    const findings = checkReopenPreconditions({ ...validInput(), actorRole: 'ADMIN' })
    expect(findings).toHaveLength(1)
    expect(findings[0]!.code).toBe('NOT_SUPER_ADMIN')
    expect(findings[0]!.message).toContain('مدیر ارشد')
  })

  it('یافتهٔ ۱ — نقش OPERATOR هم رد می‌شود', () => {
    const findings = checkReopenPreconditions({ ...validInput(), actorRole: 'OPERATOR' })
    expect(findings.map((f) => f.code)).toEqual(['NOT_SUPER_ADMIN'])
  })

  it('یافتهٔ ۲ — دورهٔ OPEN را نمی‌شود «بازگشایی» کرد', () => {
    const findings = checkReopenPreconditions({
      ...validInput(),
      period: { status: 'OPEN', jalaliYear: 1405, quarter: 2 },
    })
    expect(findings).toHaveLength(1)
    expect(findings[0]!.code).toBe('PERIOD_NOT_CLOSED')
    expect(findings[0]!.message).toContain('۱۴۰۵')
    expect(findings[0]!.message).toContain('فصل ۲')
  })

  it('یافتهٔ ۳ — دورهٔ بعدی همان سازمان CLOSED است و فصل مقصر را نام می‌برد', () => {
    const findings = checkReopenPreconditions({
      ...validInput(),
      laterPeriods: [{ jalaliYear: 1405, quarter: 3, status: 'CLOSED' }],
    })
    expect(findings).toHaveLength(1)
    expect(findings[0]!.code).toBe('LATER_PERIOD_CLOSED')
    expect(findings[0]!.message).toContain('۱۴۰۵')
    expect(findings[0]!.message).toContain('فصل ۳')
  })

  it('یافتهٔ ۳ — چند دورهٔ بعدیِ CLOSED یعنی چند یافتهٔ جدا، نه یک شمارش', () => {
    const findings = checkReopenPreconditions({
      ...validInput(),
      laterPeriods: [
        { jalaliYear: 1405, quarter: 3, status: 'CLOSED' },
        { jalaliYear: 1405, quarter: 4, status: 'CLOSED' },
      ],
    })
    expect(findings).toHaveLength(2)
    expect(findings.every((f) => f.code === 'LATER_PERIOD_CLOSED')).toBe(true)
    expect(findings[0]!.message).toContain('فصل ۳')
    expect(findings[1]!.message).toContain('فصل ۴')
  })

  it('یافتهٔ ۳ — یک دورهٔ CLOSED که رتبه‌اش بعدی نیست (اشتباه فراخوان‌کننده) نادیده گرفته می‌شود', () => {
    const findings = checkReopenPreconditions({
      ...validInput(),
      // فصل ۱ از فصل ۲ (دورهٔ هدف) قدیمی‌تر است — نباید به‌عنوان «دورهٔ بعدی» شمرده شود
      laterPeriods: [{ jalaliYear: 1405, quarter: 1, status: 'CLOSED' }],
    })
    expect(findings).toEqual([])
  })

  it('یافتهٔ ۴ — ProfitDistribution با settlement = PAID اسم ذی‌نفع را می‌برد، نه شمارش', () => {
    const findings = checkReopenPreconditions({
      ...validInput(),
      distributions: [{ stakeholderId: 's1', stakeholderName: 'آقای رضایی', settlement: 'PAID' }],
    })
    expect(findings).toHaveLength(1)
    expect(findings[0]!.code).toBe('DISTRIBUTION_PAID')
    expect(findings[0]!.message).toContain('آقای رضایی')
  })

  it('یافتهٔ ۴ — چند تسویهٔ PAID یعنی چند یافتهٔ جدا، هر کدام با نام ذی‌نفع خودش', () => {
    const findings = checkReopenPreconditions({
      ...validInput(),
      distributions: [
        { stakeholderId: 's1', stakeholderName: 'آقای رضایی', settlement: 'PAID' },
        { stakeholderId: 's2', stakeholderName: 'خانم احمدی', settlement: 'RETAINED' },
        { stakeholderId: 's3', stakeholderName: 'آقای محمدی', settlement: 'PAID' },
      ],
    })
    expect(findings).toHaveLength(2)
    expect(findings[0]!.message).toContain('آقای رضایی')
    expect(findings[1]!.message).toContain('آقای محمدی')
  })

  it('چند مشکل هم‌زمان: هر چهار یافته با هم و به همان ترتیب برمی‌گردد', () => {
    const findings = checkReopenPreconditions({
      actorRole: 'ADMIN',
      period: { status: 'OPEN', jalaliYear: 1405, quarter: 2 },
      laterPeriods: [{ jalaliYear: 1405, quarter: 3, status: 'CLOSED' }],
      distributions: [{ stakeholderId: 's1', stakeholderName: 'آقای رضایی', settlement: 'PAID' }],
    })
    expect(findings.map((f) => f.code)).toEqual([
      'NOT_SUPER_ADMIN',
      'PERIOD_NOT_CLOSED',
      'LATER_PERIOD_CLOSED',
      'DISTRIBUTION_PAID',
    ])
  })
})
