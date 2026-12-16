import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { useRouter } from 'expo-router'
import { AppText, Button, Card, Screen, useI18n, useTheme } from '@atlas/mobile-ui'
import {
  createRoshdanehClient,
  type NotificationChannel,
  type NotificationEventType,
  type NotificationPreferences,
} from '@atlas/api-roshdaneh'
import { apiBaseUrl } from '../../src/shell/api'
import { useAuth } from '../../src/shell/auth-context'

const EVENT_TYPES: NotificationEventType[] = ['attendance', 'itekaf', 'message', 'payment']
const CHANNELS: NotificationChannel[] = ['inapp', 'sms', 'bale', 'ita', 'rubika']

export default function NotificationPreferencesScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { t } = useI18n()
  const { activeTenantId, withFreshToken } = useAuth()
  const client = useMemo(() => createRoshdanehClient({ baseUrl: apiBaseUrl }), [])
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await withFreshToken((token) =>
        client.getNotificationPreferences({ accessToken: token, tenantId: activeTenantId }),
      )
      setPrefs(res.preferences)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('notifications.saveFailed'))
    } finally {
      setLoading(false)
    }
  }, [client, activeTenantId, withFreshToken, t])

  useEffect(() => {
    void load()
  }, [load])

  function toggle(eventType: NotificationEventType, channel: NotificationChannel) {
    setPrefs((current) => {
      if (!current) return current
      const list = current[eventType]
      const next = list.includes(channel) ? list.filter((c) => c !== channel) : [...list, channel]
      return { ...current, [eventType]: next }
    })
  }

  async function save() {
    if (!prefs) return
    setSaving(true)
    setMessage(null)
    try {
      const res = await withFreshToken((token) =>
        client.updateNotificationPreferences({ accessToken: token, tenantId: activeTenantId }, prefs),
      )
      setPrefs(res.preferences)
      setMessage(t('notifications.saved'))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('notifications.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Screen title={t('notifications.preferencesTitle')} subtitle={t('notifications.preferencesHint')}>
      <ScrollView contentContainerStyle={{ gap: theme.space.md, paddingBottom: theme.space.xl }}>
        {loading && !prefs ? <AppText variant="body" tone="muted">{t('loading')}</AppText> : null}
        {prefs
          ? EVENT_TYPES.map((eventType) => (
              <Card key={eventType} style={{ gap: theme.space.sm }}>
                <AppText variant="subtitle">{t(`notify.event.${eventType}`)}</AppText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space.sm }}>
                  {CHANNELS.map((channel) => {
                    const active = prefs[eventType].includes(channel)
                    return (
                      <Pressable
                        key={channel}
                        onPress={() => toggle(eventType, channel)}
                        style={{
                          borderWidth: 1,
                          borderRadius: theme.radius.md,
                          borderColor: active ? theme.color.primary : theme.color.border,
                          backgroundColor: active ? theme.color.surfaceAlt : 'transparent',
                          paddingHorizontal: theme.space.md,
                          paddingVertical: theme.space.sm,
                        }}
                      >
                        <AppText variant="caption" tone={active ? 'primary' : 'muted'}>
                          {t(`notify.channel.${channel}`)}
                        </AppText>
                      </Pressable>
                    )
                  })}
                </View>
              </Card>
            ))
          : null}
        {message ? (
          <AppText variant="caption" tone={message === t('notifications.saved') ? 'primary' : 'danger'}>{message}</AppText>
        ) : null}
        {prefs ? <Button title={t('notifications.save')} onPress={() => void save()} loading={saving} /> : null}
        <Button title={t('clubs.back')} variant="secondary" onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  )
}
