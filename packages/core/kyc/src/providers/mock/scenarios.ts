import type { RegistryPerson } from '../../types'

type ShahkarOutcome = 'MATCHED' | 'NOT_MATCHED' | 'SERVICE_UNAVAILABLE' | 'TIMEOUT'

type IdentityOutcome =
  | { kind: 'MATCHED'; person: Omit<RegistryPerson, 'nationalCode'> }
  | { kind: 'NOT_MATCHED' }
  | { kind: 'SERVICE_UNAVAILABLE' }
  | { kind: 'TIMEOUT' }
  | { kind: 'INVALID_INPUT' }
  | { kind: 'NONE' }

export type MockScenario = { shahkar: ShahkarOutcome; identity: IdentityOutcome }

/** سناریوهای ثابت جدول ۴.۶ سند — کدهای ملی همه checksum معتبر دارند. */
export const MOCK_SCENARIOS: Record<string, MockScenario> = {
  '0010000011': { shahkar: 'NOT_MATCHED', identity: { kind: 'NONE' } },
  '0010000021': { shahkar: 'MATCHED', identity: { kind: 'NOT_MATCHED' } },
  '0010000038': {
    shahkar: 'MATCHED',
    identity: { kind: 'MATCHED', person: { firstName: 'کاربر', lastName: 'متوفی', fatherName: null, isAlive: false } },
  },
  '0010000046': {
    shahkar: 'MATCHED',
    identity: { kind: 'MATCHED', person: { firstName: 'آزمون', lastName: 'آزمایشی‌زاده', fatherName: null, isAlive: true } },
  },
  '0010000054': { shahkar: 'SERVICE_UNAVAILABLE', identity: { kind: 'SERVICE_UNAVAILABLE' } },
  '0010000062': { shahkar: 'TIMEOUT', identity: { kind: 'TIMEOUT' } },
  '0010000070': { shahkar: 'MATCHED', identity: { kind: 'INVALID_INPUT' } },
}
