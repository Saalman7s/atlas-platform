import { describe, expect, it, vi } from 'vitest'
import { createZohalProvider } from './zohal-provider'

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers })
}

describe('createZohalProvider', () => {
  it('توکن خالی → throw (خطای برنامه‌نویس، نه نتیجهٔ کسب‌وکاری)', () => {
    expect(() => createZohalProvider({ token: '' })).toThrow()
  })

  it('checkMobileOwnership: URL، متد، Bearer و بدنهٔ snake_case درست ارسال می‌شود', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { response_body: { data: { matched: true }, error_code: null, message: 'موفق' }, result: 1 }, { 'x-request-id': 'req-1' }))
    const provider = createZohalProvider({ token: 'secret-token', baseUrl: 'https://zohal.test/api/v0', fetch: fetchMock })

    const result = await provider.checkMobileOwnership({ nationalCode: '0499370899', mobile: '09121234567' })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://zohal.test/api/v0/services/inquiry/shahkar')
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret-token')
    expect(JSON.parse(init.body as string)).toEqual({ national_code: '0499370899', mobile: '09121234567' })
    expect(result).toEqual({ outcome: 'MATCHED', meta: { provider: 'zohal', requestId: 'req-1', httpStatus: 200, durationMs: expect.any(Number) } })
  })

  it('inquireNationalIdentity: Date به birth_date جلالی تبدیل می‌شود', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(200, {
        response_body: { data: { matched: true, first_name: 'نام', last_name: 'خانوادگی', father_name: null, alive: true }, error_code: null, message: 'موفق' },
        result: 1,
      })
    )
    const provider = createZohalProvider({ token: 'secret-token', fetch: fetchMock })

    await provider.inquireNationalIdentity({ nationalCode: '0499370899', birthDate: new Date('1991-03-21T00:00:00Z') })

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(JSON.parse(init.body as string)).toEqual({ national_code: '0499370899', birth_date: '1370/01/01' })
  })

  it('کد ملی نامعتبر → INVALID_INPUT بدون هیچ فراخوانی fetch', async () => {
    const fetchMock = vi.fn()
    const provider = createZohalProvider({ token: 'secret-token', fetch: fetchMock })

    const result = await provider.checkMobileOwnership({ nationalCode: '123', mobile: '09121234567' })

    expect(result).toMatchObject({ outcome: 'INVALID_INPUT', field: 'nationalCode' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('موبایل نامعتبر → INVALID_INPUT بدون فراخوانی fetch', async () => {
    const fetchMock = vi.fn()
    const provider = createZohalProvider({ token: 'secret-token', fetch: fetchMock })

    const result = await provider.checkMobileOwnership({ nationalCode: '0499370899', mobile: '0912' })

    expect(result).toMatchObject({ outcome: 'INVALID_INPUT', field: 'mobile' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('تاریخ تولد نامعتبر → INVALID_INPUT بدون فراخوانی fetch', async () => {
    const fetchMock = vi.fn()
    const provider = createZohalProvider({ token: 'secret-token', fetch: fetchMock })

    const result = await provider.inquireNationalIdentity({ nationalCode: '0499370899', birthDate: '1404/12/30' })

    expect(result).toMatchObject({ outcome: 'INVALID_INPUT', field: 'birthDate' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('خطای شبکه fetch → PROVIDER_ERROR/NETWORK', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('fetch failed'))
    const provider = createZohalProvider({ token: 'secret-token', fetch: fetchMock })

    const result = await provider.checkMobileOwnership({ nationalCode: '0499370899', mobile: '09121234567' })

    expect(result).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'NETWORK' })
  })

  it('timeout → PROVIDER_ERROR/TIMEOUT', async () => {
    const timeoutError = new DOMException('The operation was aborted due to timeout', 'TimeoutError')
    const fetchMock = vi.fn().mockRejectedValue(timeoutError)
    const provider = createZohalProvider({ token: 'secret-token', timeoutMs: 10, fetch: fetchMock })

    const result = await provider.checkMobileOwnership({ nationalCode: '0499370899', mobile: '09121234567' })

    expect(result).toMatchObject({ outcome: 'PROVIDER_ERROR', code: 'TIMEOUT' })
  })
})
