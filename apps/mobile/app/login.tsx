import React, { useState } from 'react'
import { View } from 'react-native'
import { useRouter } from 'expo-router'
import { AppText, Button, Input, Screen, useI18n, useTheme } from '@atlas/mobile-ui'
import { useAuth } from '../src/shell/auth-context'
import { isApiError } from '../src/shell/api'

export default function LoginScreen() {
  const router = useRouter()
  const theme = useTheme()
  const { t } = useI18n()
  const { requestOtp, signInWithOtp } = useAuth()
  const [step, setStep] = useState<'phone' | 'code'>('phone')
  const [mobile, setMobile] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submitPhone() {
    setError('')
    setLoading(true)
    try {
      await requestOtp(mobile)
      setStep('code')
    } catch (e) {
      setError(isApiError(e) ? e.message : 'ارسال کد تأیید انجام نشد.')
    } finally {
      setLoading(false)
    }
  }

  async function submitCode() {
    setError('')
    setLoading(true)
    try {
      await signInWithOtp(mobile, code)
      router.replace('/(shell)')
    } catch (e) {
      setError(isApiError(e) ? e.message : 'ورود انجام نشد.')
    } finally {
      setLoading(false)
    }
  }

  if (step === 'code') {
    return (
      <Screen title={t('login.codeTitle')} subtitle={t('login.codeSubtitle', { mobile })}>
        <View style={{ gap: theme.space.lg }}>
          <Input
            label={t('login.codeLabel')}
            value={code}
            onChangeText={setCode}
            placeholder="------"
            keyboardType="number-pad"
            maxLength={6}
            textContentType="oneTimeCode"
          />
          {error ? (
            <AppText variant="label" tone="danger">
              {error}
            </AppText>
          ) : null}
          <Button title={loading ? t('login.verifying') : t('login.verify')} loading={loading} onPress={submitCode} />
          <Button
            title={t('login.resend')}
            variant="ghost"
            onPress={() => {
              setCode('')
              setError('')
              setStep('phone')
            }}
          />
        </View>
      </Screen>
    )
  }

  return (
    <Screen title={t('login.title')} subtitle={t('login.subtitle')}>
      <View style={{ gap: theme.space.lg }}>
        <Input
          label={t('login.phone')}
          value={mobile}
          onChangeText={setMobile}
          placeholder="09xxxxxxxxx"
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
        />
        {error ? (
          <AppText variant="label" tone="danger">
            {error}
          </AppText>
        ) : null}
        <Button
          title={loading ? t('login.sending') : t('login.submit')}
          loading={loading}
          disabled={mobile.trim().length < 11}
          onPress={submitPhone}
        />
      </View>
    </Screen>
  )
}
