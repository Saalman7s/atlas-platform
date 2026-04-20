// SMS Service for Payroll App
// Uses SMS.ir API for sending OTP and notifications

interface SMSResponse {
  success: boolean
  message?: string
  error?: string
}

/**
 * Send OTP using SMS.ir Verify API (template-based)
 * @param mobile - Mobile number (09xxxxxxxxx format)
 * @param code - 6-digit OTP code
 * @returns Promise<SMSResponse>
 */
export async function sendOTPSMS(mobile: string, code: string): Promise<SMSResponse> {
  const apiKey = process.env.SMS_API_KEY
  const templateId = process.env.SMS_TEMPLATE_ID || '100000' // Default template ID

  // Development mode: log to console
  if (process.env.NODE_ENV === 'development' || !apiKey) {
    console.log(`[SMS Dev Mode] To: ${mobile}`)
    console.log(`[SMS Dev Mode] OTP Code: ${code}`)
    return { success: true, message: 'SMS logged (dev mode)' }
  }

  try {
    // SMS.ir Verify API endpoint
    const url = 'https://api.sms.ir/v1/send/verify'
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Accept': 'text/plain',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        mobile,
        templateId: parseInt(templateId),
        parameters: [
          { name: 'CODE', value: code }
        ]
      }),
    })

    const data = await response.json()

    if (response.ok && data.status === 1) {
      return { success: true, message: 'OTP sent successfully' }
    } else {
      console.error('[SMS.ir Error]', data)
      return { 
        success: false, 
        error: data.message || 'Failed to send OTP' 
      }
    }
  } catch (error) {
    console.error('[SMS Exception]', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}

/**
 * Send bulk SMS using SMS.ir Bulk API
 * @param mobiles - Array of mobile numbers
 * @param message - SMS text content
 * @returns Promise<SMSResponse>
 */
export async function sendBulkSMS(mobiles: string[], message: string): Promise<SMSResponse> {
  const apiKey = process.env.SMS_API_KEY
  const lineNumber = process.env.SMS_LINE_NUMBER

  // Development mode: log to console
  if (process.env.NODE_ENV === 'development' || !apiKey) {
    console.log(`[SMS Dev Mode] To: ${mobiles.join(', ')}`)
    console.log(`[SMS Dev Mode] Message: ${message}`)
    return { success: true, message: 'SMS logged (dev mode)' }
  }

  if (!lineNumber) {
    console.error('[SMS Error] SMS_LINE_NUMBER is not configured')
    return { success: false, error: 'SMS line number not configured' }
  }

  try {
    // SMS.ir Bulk API endpoint
    const url = 'https://api.sms.ir/v1/send/bulk'
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Accept': 'text/plain',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        lineNumber,
        messageText: message,
        mobiles,
      }),
    })

    const data = await response.json()

    if (response.ok && data.status === 1) {
      return { success: true, message: 'Bulk SMS sent successfully' }
    } else {
      console.error('[SMS.ir Error]', data)
      return { 
        success: false, 
        error: data.message || 'Failed to send bulk SMS' 
      }
    }
  } catch (error) {
    console.error('[SMS Exception]', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}
