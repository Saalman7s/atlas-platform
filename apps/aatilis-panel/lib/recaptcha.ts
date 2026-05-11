// ArCaptcha (Arvan Cloud) verification — replaces Google reCAPTCHA
interface ArCaptchaVerifyResponse {
  success: boolean;
  challenge_id?: string;
  errors?: string[];
}

export async function verifyRecaptchaToken(token: string): Promise<boolean> {
  try {
    const siteKey = process.env.ARCAPTCHA_SITE_KEY;

    if (!siteKey) {
      console.error('ARCAPTCHA_SITE_KEY is not set');
      return false;
    }

    const response = await fetch('https://api.arcaptcha.ir/arcaptcha/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ site_key: siteKey, challenge_id: token }),
    });

    const data: ArCaptchaVerifyResponse = await response.json();

    if (!data.success) {
      console.error('ArCaptcha verification failed:', data.errors);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error verifying ArCaptcha token:', error);
    return false;
  }
}
