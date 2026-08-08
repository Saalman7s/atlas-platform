# @atlas/sms

SMS Integration Package for Atlas Platform

## Features

- 📱 **Multiple Provider Support** - Unified interface for different SMS providers
- 🔐 **Type-safe** - Full TypeScript support
- 🧪 **Development Mode** - Console logging in development environment
- ✅ **Validation** - Built-in mobile number validation (Iranian format)
- 🔄 **Extensible** - Easy to add new SMS providers

## Supported Providers

- ✅ **SMS.IR** - Full support for Verify API and Bulk SMS
- ✅ **MeliPayamak** - Full support for pattern-based (BaseServiceNumber) and Bulk SMS
- 🚧 **Kavenegar** - Coming soon
- 🚧 **Custom** - Add your own provider

## Installation

```bash
pnpm add @atlas/sms
```

## Usage

### Basic Setup

```typescript
import { createSMSProvider } from '@atlas/sms'

const smsProvider = createSMSProvider('sms-ir', {
  apiKey: process.env.SMS_API_KEY || '',
  lineNumber: process.env.SMS_LINE_NUMBER,
  templateId: process.env.SMS_TEMPLATE_ID,
})
```

### Send OTP

```typescript
const result = await smsProvider.sendOTP({
  mobile: '09123456789',
  code: '123456'
})

if (result.success) {
  console.log('OTP sent successfully')
} else {
  console.error('Failed to send OTP:', result.error)
}
```

### Send Bulk SMS

```typescript
const result = await smsProvider.sendBulk({
  mobiles: ['09123456789', '09987654321'],
  message: 'سلام، این یک پیام تستی است'
})

if (result.success) {
  console.log('Bulk SMS sent successfully')
} else {
  console.error('Failed to send bulk SMS:', result.error)
}
```

### Send with Custom Template (SMS.IR only)

```typescript
import { SMSIRProvider } from '@atlas/sms'

const provider = new SMSIRProvider({
  apiKey: process.env.SMS_API_KEY || '',
  templateId: '100000'
})

const result = await provider.sendVerify({
  mobile: '09123456789',
  templateId: 100000,
  parameters: [
    { name: 'NAME', value: 'علی' },
    { name: 'CODE', value: '123456' }
  ]
})
```

### MeliPayamak Setup

MeliPayamak authenticates with a username/password pair instead of a single API key. Pass them combined as `username:password` in the `apiKey` field, and use the pattern (`bodyId`) as `templateId`:

```typescript
import { createSMSProvider } from '@atlas/sms'

const smsProvider = createSMSProvider('melipayamak', {
  apiKey: `${process.env.MELIPAYAMAK_USERNAME}:${process.env.MELIPAYAMAK_PASSWORD}`,
  lineNumber: process.env.MELIPAYAMAK_LINE_NUMBER,
  templateId: process.env.MELIPAYAMAK_BODY_ID,
})

const result = await smsProvider.sendOTP({
  mobile: '09123456789',
  code: '123456'
})
```

> Note: MeliPayamak's pattern-based send (`BaseServiceNumber`) only supports one recipient per request, and template parameters are matched positionally (joined with `;`) rather than by name.

## Environment Variables

```bash
# Required
SMS_API_KEY=your_api_key_here

# Optional (for bulk SMS)
SMS_LINE_NUMBER=30004505000017

# Optional (for OTP with default template)
SMS_TEMPLATE_ID=100000

# Optional (defaults to development check)
NODE_ENV=development
```

## Development Mode

In development mode (`NODE_ENV=development`), SMS messages are logged to console instead of being sent:

```
[SMS.IR Dev Mode] To: 09123456789
[SMS.IR Dev Mode] OTP Code: 123456
```

## API Reference

### Types

```typescript
interface SMSProvider {
  sendOTP(params: OTPParams): Promise<SMSResponse>
  sendBulk(params: BulkSMSParams): Promise<SMSResponse>
  sendVerify?(params: VerifySMSParams): Promise<SMSResponse>
}

interface OTPParams {
  mobile: string
  code: string
}

interface BulkSMSParams {
  mobiles: string[]
  message: string
  sendDateTime?: number // Unix timestamp for scheduled sending
}

interface SMSResponse {
  success: boolean
  message?: string
  error?: string
  data?: unknown
}
```

### Factory Function

```typescript
createSMSProvider(
  provider: 'sms-ir' | 'melipayamak' | 'kavenegar' | 'custom',
  config: SMSConfig
): SMSProvider
```

## Adding New Providers

To add a new SMS provider:

1. Create a new file in `src/providers/your-provider.ts`
2. Implement the `SMSProvider` interface
3. Add the provider to `src/factory.ts`
4. Update the `SMSProviderType` union type

Example:

```typescript
// src/providers/kavenegar.ts
import type { SMSProvider, SMSConfig } from '../types'

export class KavenegarProvider implements SMSProvider {
  constructor(config: SMSConfig) {
    // Initialize provider
  }

  async sendOTP(params: OTPParams): Promise<SMSResponse> {
    // Implementation
  }

  async sendBulk(params: BulkSMSParams): Promise<SMSResponse> {
    // Implementation
  }
}
```

## Error Handling

All methods return a standardized response:

```typescript
// Success
{
  success: true,
  message: 'SMS sent successfully',
  data: { /* provider-specific data */ }
}

// Error
{
  success: false,
  error: 'Error message here'
}
```

## Mobile Number Validation

The package validates Iranian mobile numbers:
- Must be 11 digits
- Must start with `09`
- Format: `09XXXXXXXXX`

Invalid numbers will return an error before making any API calls.

## SMS.IR Specific Features

### Rate Limits
SMS.IR has the following rate limits:
- Bulk SMS: max 100 recipients per request
- Scheduled SMS: 1 hour to 365 days in advance

### Status Codes
- `1`: Success
- `400`: Logical error
- `401`: Authentication error
- `429`: Too many requests
- `500`: Server error

### IP Whitelisting
If you use IP whitelisting, add these IPs:
- Primary: `185.211.56.44`
- Backup: `78.158.166.99`

## Documentation

For detailed API documentation, see:
- SMS.IR: `docs/core/integrations/sms.ir/SMS.IR.md`
- MeliPayamak: `docs/core/integrations/melipayamak/MELIPAYAMAK.md`

## License

MIT
