import React from 'react'
import { View } from 'react-native'
import { Redirect, useRouter } from 'expo-router'
import { AppText, Button, Card, Screen, useI18n, useTheme } from '@atlas/mobile-ui'
import { brand } from '../src/shell/brand'
import { useAuth } from '../src/shell/auth-context'

export default function WelcomeScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { t } = useI18n()
  const { status } = useAuth()

  if (status === 'signedIn') return <Redirect href="/(shell)" />

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center', gap: theme.space.xl }}>
        <Card style={{ alignItems: 'center', gap: theme.space.sm }}>
          <AppText variant="title">{brand.name}</AppText>
          <AppText variant="body" tone="muted" style={{ textAlign: 'center' }}>
            {t('welcome.subtitle', { brand: brand.shortName })}
          </AppText>
        </Card>
        <Button title={t('welcome.login')} loading={status === 'loading'} onPress={() => router.push('/login')} />
      </View>
    </Screen>
  )
}
