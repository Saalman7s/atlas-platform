import 'react-native-gesture-handler'
import '../src/shell/rtl'
import React, { useEffect } from 'react'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { I18nProvider, ThemeProvider } from '@atlas/mobile-ui'
import { brand } from '../src/shell/brand'
import { AuthProvider } from '../src/shell/auth-context'
import { OfflineProvider } from '../src/offline/offline-context'
import fa from '../src/i18n/messages/fa.json'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Vazirmatn_400Regular: require('../assets/fonts/Vazirmatn-Regular.ttf'),
    Vazirmatn_500Medium: require('../assets/fonts/Vazirmatn-Medium.ttf'),
    Vazirmatn_600SemiBold: require('../assets/fonts/Vazirmatn-SemiBold.ttf'),
    Vazirmatn_700Bold: require('../assets/fonts/Vazirmatn-Bold.ttf'),
  })

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync()
    }
  }, [fontsLoaded, fontError])

  if (!fontsLoaded && !fontError) return null

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider colors={brand.colors}>
          <I18nProvider locale="fa" dir="rtl" messages={fa}>
            <AuthProvider>
              <OfflineProvider>
                <StatusBar style="light" />
                <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: brand.colors.background } }} />
              </OfflineProvider>
            </AuthProvider>
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
