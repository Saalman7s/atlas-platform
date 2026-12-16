import AsyncStorage from '@react-native-async-storage/async-storage'

export async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ذخیره‌سازی محلی نباید جریان اصلی برنامه را متوقف کند.
  }
}

export async function removeKey(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key)
  } catch {
    // نادیده گرفتن خطای پاک‌سازی کلید محلی.
  }
}
