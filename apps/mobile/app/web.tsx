import React, { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'
import { AppText, Button, useI18n, useTheme } from '@atlas/mobile-ui'
import { useAuth } from '../src/shell/auth-context'
import { absoluteUrl, isApiError } from '../src/shell/api'

export default function WebPanelScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { t } = useI18n()
  const params = useLocalSearchParams<{ next?: string }>()
  const next = typeof params.next === 'string' && params.next.startsWith('/') ? params.next : '/dashboard'
  const { webHandoffUrl } = useAuth()
  const [uri, setUri] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    setUri(null)
    try {
      const relative = await webHandoffUrl(next)
      setUri(absoluteUrl(relative))
    } catch (e) {
      setError(isApiError(e) ? e.message : t('web.error'))
    }
  }, [next, t, webHandoffUrl])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.color.background }} edges={['top', 'bottom']}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: theme.space.lg,
          paddingVertical: theme.space.sm,
          borderBottomWidth: 1,
          borderBottomColor: theme.color.border,
        }}
      >
        <AppText variant="subtitle">{t('web.title')}</AppText>
        <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={12}>
          <AppText variant="label" tone="primary">
            {t('web.back')}
          </AppText>
        </Pressable>
      </View>
      {uri ? (
        <WebView
          source={{ uri }}
          style={{ flex: 1, backgroundColor: theme.color.background }}
          sharedCookiesEnabled
          domStorageEnabled
          javaScriptEnabled
          startInLoadingState
          renderLoading={() => (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.color.background }}>
              <ActivityIndicator color={theme.color.primary} />
            </View>
          )}
        />
      ) : error ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: theme.space.xl, gap: theme.space.md }}>
          <AppText variant="body" tone="danger" style={{ textAlign: 'center' }}>
            {error}
          </AppText>
          <Button title={t('web.retry')} onPress={() => void load()} fullWidth={false} />
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.space.md }}>
          <ActivityIndicator color={theme.color.primary} />
          <AppText variant="caption" tone="muted">
            {t('web.loading')}
          </AppText>
        </View>
      )}
    </SafeAreaView>
  )
}
