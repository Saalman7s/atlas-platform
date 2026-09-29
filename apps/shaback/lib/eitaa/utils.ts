'use client';

/**
 * Utility functions for Eitaa WebApp SDK
 */

/**
 * باز کردن لینک خارجی در محیط ایتا
 * در محیط عادی از window.open استفاده می‌کند
 * در محیط ایتا از WebApp.openLink استفاده می‌کند
 * 
 * @param url - آدرس URL برای باز کردن
 * @param options - تنظیمات اضافی
 * @returns true اگر لینک باز شد، false در غیر این صورت
 */
export function openExternalLink(
  url: string,
  options?: {
    tryInstantView?: boolean;
  }
): boolean {
  if (typeof window === 'undefined') return false;

  // Check if we're in Eitaa environment
  const isEitaa = !!(window as any).Eitaa?.WebApp;

  if (isEitaa) {
    const webApp = (window as any).Eitaa.WebApp;
    try {
      webApp.openLink(url, options);
      return true;
    } catch (error) {
      console.error('Failed to open link in Eitaa:', error);
      // Fallback to window.open
      window.open(url, '_blank', 'noopener,noreferrer');
      return false;
    }
  } else {
    // Normal browser environment
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  }
}

/**
 * باز کردن لینک ایتا (کانال، پروفایل، پست و...)
 * 
 * @param url - لینک ایتا (مثل: https://eitaa.com/channel_name)
 */
export function openEitaaLink(url: string): boolean {
  if (typeof window === 'undefined') return false;

  const isEitaa = !!(window as any).Eitaa?.WebApp;

  if (isEitaa) {
    const webApp = (window as any).Eitaa.WebApp;
    try {
      webApp.openTelegramLink(url); // SDK uses same method for Eitaa links
      return true;
    } catch (error) {
      console.error('Failed to open Eitaa link:', error);
      window.open(url, '_blank', 'noopener,noreferrer');
      return false;
    }
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  }
}

/**
 * کپی کردن متن در کلیپ‌بورد
 * 
 * @param text - متن برای کپی
 * @returns Promise<boolean>
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textarea);
      return success;
    }
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}
