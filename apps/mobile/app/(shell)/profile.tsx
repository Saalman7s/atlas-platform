import React, { useCallback, useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useRouter } from 'expo-router'
import { AppText, Button, Card, Input, Screen, useI18n, useTheme } from '@atlas/mobile-ui'
import { createRoshdanehClient, type MobileProfile } from '@atlas/api-roshdaneh'
import { apiBaseUrl } from '../../src/shell/api'
import { useAuth } from '../../src/shell/auth-context'
import { useOffline } from '../../src/offline/offline-context'
import { useCachedResource } from '../../src/offline/use-cached-resource'

export default function ProfileScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { t } = useI18n()
  const { status, activeTenantId, withFreshToken, signOut } = useAuth()
  const { online } = useOffline()
  const client = useMemo(() => createRoshdanehClient({ baseUrl: apiBaseUrl }), [])
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const fetcher = useCallback(
    () => withFreshToken((token) => client.getProfile({ accessToken: token, tenantId: activeTenantId })),
    [client, activeTenantId, withFreshToken],
  )
  const profile = useCachedResource<{ profile: MobileProfile }>(
    `profile.${activeTenantId ?? 'none'}`,
    fetcher,
    status === 'signedIn' && online,
  )
  const data = profile.data?.profile

  function startEdit() {
    setName(data?.displayName ?? data?.name ?? '')
    setBio(data?.bio ?? '')
    setMessage(null)
    setEditing(true)
  }

  async function save() {
    setSaving(true)
    setMessage(null)
    try {
      await withFreshToken((token) =>
        client.updateProfile(
          { accessToken: token, tenantId: activeTenantId },
          { displayName: name.trim(), bio: bio.trim() },
        ),
      )
      await profile.refresh()
      setEditing(false)
      setMessage(t('profile.saved'))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('profile.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function logout() {
    await signOut()
    router.replace('/')
  }

  return (
    <Screen title={t('profile.title')} subtitle={online ? undefined : t('profile.offlineHint')}>
      <ScrollView contentContainerStyle={{ gap: theme.space.md, paddingBottom: theme.space.xl }}>
        {!data && profile.loading ? (
          <AppText variant="body" tone="muted">{t('loading')}</AppText>
        ) : null}
        {data ? (
          <Card style={{ gap: theme.space.sm }}>
            {editing ? (
              <View style={{ gap: theme.space.md }}>
                <Input label={t('profile.name')} value={name} onChangeText={setName} />
                <Input label={t('profile.bio')} value={bio} onChangeText={setBio} multiline numberOfLines={3} />
                <View style={{ flexDirection: 'row', gap: theme.space.sm }}>
                  <Button title={t('profile.save')} onPress={() => void save()} loading={saving} />
                  <Button title={t('profile.cancel')} variant="ghost" onPress={() => setEditing(false)} />
                </View>
              </View>
            ) : (
              <>
                <AppText variant="label" tone="muted">{t('profile.name')}</AppText>
                <AppText variant="body">{data.name || '—'}</AppText>
                {data.bio ? (
                  <>
                    <AppText variant="label" tone="muted">{t('profile.bio')}</AppText>
                    <AppText variant="body">{data.bio}</AppText>
                  </>
                ) : null}
                <AppText variant="label" tone="muted">{t('profile.phone')}</AppText>
                <AppText variant="body">{data.phone ?? '—'}</AppText>
                <AppText variant="label" tone="muted">{t('profile.username')}</AppText>
                <AppText variant="body">{data.username || '—'}</AppText>
                <AppText variant="label" tone="muted">{t('profile.role')}</AppText>
                <AppText variant="body">{data.role || '—'}</AppText>
                <Button title={t('profile.edit')} variant="secondary" onPress={startEdit} />
              </>
            )}
          </Card>
        ) : null}
        {message ? (
          <AppText variant="caption" tone={message === t('profile.saved') ? 'primary' : 'danger'}>{message}</AppText>
        ) : null}
        {profile.error ? <AppText variant="caption" tone="danger">{profile.error}</AppText> : null}
        {profile.updatedAt ? (
          <AppText variant="caption" tone="muted">
            {t('profile.updated', { time: new Date(profile.updatedAt).toLocaleString('fa-IR') })}
          </AppText>
        ) : null}
        {online ? (
          <Button title={t('profile.refresh')} variant="secondary" onPress={() => void profile.refresh()} loading={profile.loading} />
        ) : null}
        <Button title={t('profile.logout')} variant="ghost" onPress={() => void logout()} />
      </ScrollView>
    </Screen>
  )
}
