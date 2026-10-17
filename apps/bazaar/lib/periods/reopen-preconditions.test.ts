import { describe, expect, it } from 'vitest'
import { checkReopenPreconditions, type CheckReopenPreconditionsInput } from './reopen-preconditions'

/** ورودی پایه‌ای که هر چهار پیش‌شرط را عبور می‌دهد — هر تست فقط یک بخش را خراب می‌کند. */
function validInput(): CheckReopenPreconditionsInput {
  return {
    actorRole: 'SUPER_ADMIN',
    period: { status: 'CLOSED', jalaliYear: 1405, quarter: 2 },
    laterPeriods: [{ jalaliYear: 1405, quarter: 3, status: 'OPEN' }],
    distributions: [
      { stakeholderId: 's1', stakeholderName: 'آقای رضایی', settlement: 'RETAINED', paidAmount: 0 },
    ],
  }
}

describe('checkReopenPreconditions', () => {
  it('وقتی هیچ مشکلی نیست، هر دو فهرست خالی برمی‌گردد', () => {
    expect(checkReopenPreconditions(validInput())).toEqual({ blockers: [], warnings: [] })
  })

  it('رد ۱ — نقش ADMIN (نه SUPER_ADMIN) رد می‌شود', () => {
    const { blockers, warnings } = checkReopenPreconditions({ ...validInput(), actorRole: 'ADMIN' })
    expect(blockers).toHaveLength(1)
    expect(blockers[0]!.code).toBe('NOT_SUPER_ADMIN')
    expect(blockers[0]!.severity).toBe('block')
    expect(blockers[0]!.message).toContain('مدیر ارشد')
    expect(warnings).toEqual([])
  })

  it('رد ۱ — نقش OPERATOR هم رد می‌شود', () => {
    const { blockers } = checkReopenPreconditions({ ...validInput(), actorRole: 'OPERATOR' })
    expect(blockers.map((f) => f.code)).toEqual(['NOT_SUPER_ADMIN'])
  })

  it('رد ۲ — دورهٔ OPEN را نمی‌شود «بازگشایی» کرد', () => {
    const { blockers, warnings } = checkReopenPreconditions({
      ...validInput(),
      period: { status: 'OPEN', jalaliYear: 1405, quarter: 2 },
    })
    expect(blockers).toHaveLength(1)
    expect(blockers[0]!.code).toBe('PERIOD_NOT_CLOSED')
    expect(blockers[0]!.severity).toBe('block')
    expect(blockers[0]!.message).toContain('۱۴۰۵')
    expect(blockers[0]!.message).toContain('فصل ۲')
    expect(warnings).toEqual([])
  })

  it('هشدار ۳ — دورهٔ بعدی همان سازمان CLOSED است و فصل مقصر را نام می‌برد، نه رد می‌شود', () => {
    const { blockers, warnings } = checkReopenPreconditions({
      ...validInput(),
      laterPeriods: [{ jalaliYear: 1405, quarter: 3, status: 'CLOSED' }],
    })
    expect(blockers).toEqual([])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]!.code).toBe('LATER_PERIOD_CLOSED')
    expect(warnings[0]!.severity).toBe('warn')
    expect(warnings[0]!.subjectId).toBe('1405-3')
    expect(warnings[0]!.message).toContain('۱۴۰۵')
    expect(warnings[0]!.message).toContain('فصل ۳')
  })

  it('هشدار ۳ — چند دورهٔ بعدیِ CLOSED یعنی چند هشدار جدا با subjectId جدا، نه یک شمارش', () => {
    const { warnings } = checkReopenPreconditions({
      ...validInput(),
      laterPeriods: [
        { jalaliYear: 1405, quarter: 3, status: 'CLOSED' },
        { jalaliYear: 1405, quarter: 4, status: 'CLOSED' },
      ],
    })
    expect(warnings).toHaveLength(2)
    expect(warnings.every((f) => f.code === 'LATER_PERIOD_CLOSED')).toBe(true)
    expect(warnings.map((f) => f.subjectId)).toEqual(['1405-3', '1405-4'])
    expect(warnings[0]!.message).toContain('فصل ۳')
    expect(warnings[1]!.message).toContain('فصل ۴')
  })

  it('هشدار ۳ — یک دورهٔ CLOSED که رتبه‌اش بعدی نیست (اشتباه فراخوان‌کننده) نادیده گرفته می‌شود', () => {
    const result = checkReopenPreconditions({
      ...validInput(),
      // فصل ۱ از فصل ۲ (دورهٔ هدف) قدیمی‌تر است — نباید به‌عنوان «دورهٔ بعدی» شمرده شود
      laterPeriods: [{ jalaliYear: 1405, quarter: 1, status: 'CLOSED' }],
    })
    expect(result).toEqual({ blockers: [], warnings: [] })
  })

  it('هشدار ۴ — ProfitDistribution با settlement = PAID اسم ذی‌نفع و مبلغ را می‌برد، نه رد می‌شود', () => {
    const { blockers, warnings } = checkReopenPreconditions({
      ...validInput(),
      distributions: [
        { stakeholderId: 's1', stakeholderName: 'آقای رضایی', settlement: 'PAID', paidAmount: 1_250_000 },
      ],
    })
    expect(blockers).toEqual([])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]!.code).toBe('DISTRIBUTION_PAID')
    expect(warnings[0]!.severity).toBe('warn')
    expect(warnings[0]!.subjectId).toBe('s1')
    expect(warnings[0]!.message).toContain('آقای رضایی')
    expect(warnings[0]!.message).toContain('۱٬۲۵۰٬۰۰۰')
    expect(warnings[0]!.message).toContain('تومان')
  })

  it('هشدار ۴ — چند تسویهٔ PAID یعنی چند هشدار جدا، هر کدام با نام و subjectId ذی‌نفع خودش', () => {
    const { warnings } = checkReopenPreconditions({
      ...validInput(),
      distributions: [
        { stakeholderId: 's1', stakeholderName: 'آقای رضایی', settlement: 'PAID', paidAmount: 500_000 },
        { stakeholderId: 's2', stakeholderName: 'خانم احمدی', settlement: 'RETAINED', paidAmount: 0 },
        { stakeholderId: 's3', stakeholderName: 'آقای محمدی', settlement: 'PAID', paidAmount: 700_000 },
      ],
    })
    expect(warnings).toHaveLength(2)
    expect(warnings.map((f) => f.subjectId)).toEqual(['s1', 's3'])
    expect(warnings[0]!.message).toContain('آقای رضایی')
    expect(warnings[1]!.message).toContain('آقای محمدی')
  })

  it('رد و هشدار هم‌زمان: هر دو رد با هم و هر دو هشدار با هم، هرکدام در فهرست خودش', () => {
    const { blockers, warnings } = checkReopenPreconditions({
      actorRole: 'ADMIN',
      period: { status: 'OPEN', jalaliYear: 1405, quarter: 2 },
      laterPeriods: [{ jalaliYear: 1405, quarter: 3, status: 'CLOSED' }],
      distributions: [
        { stakeholderId: 's1', stakeholderName: 'آقای رضایی', settlement: 'PAID', paidAmount: 500_000 },
      ],
    })
    expect(blockers.map((f) => f.code)).toEqual(['NOT_SUPER_ADMIN', 'PERIOD_NOT_CLOSED'])
    expect(warnings.map((f) => f.code)).toEqual(['LATER_PERIOD_CLOSED', 'DISTRIBUTION_PAID'])
  })

  it('هیچ یافته‌ای بر اساس سن دوره ساخته نمی‌شود — دورهٔ خیلی قدیمی هم فقط همین دو هشدار را می‌گیرد', () => {
    const { blockers, warnings } = checkReopenPreconditions({
      actorRole: 'SUPER_ADMIN',
      period: { status: 'CLOSED', jalaliYear: 1390, quarter: 1 },
      laterPeriods: [],
      distributions: [],
    })
    expect(blockers).toEqual([])
    expect(warnings).toEqual([])
  })
})
