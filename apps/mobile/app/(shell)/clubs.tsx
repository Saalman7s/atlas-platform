import React, { useCallback, useMemo } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { useRouter } from 'expo-router'
import { AppText, Button, Card, EmptyState, Screen, useI18n, useTheme } from '@atlas/mobile-ui'
import { createRoshdanehClient, type MobileClubsResponse } from '@atlas/api-roshdaneh'
import { apiBaseUrl } from '../../src/shell/api'
import { useAuth } from '../../src/shell/auth-context'
import { useOffline } from '../../src/offline/offline-context'
import { useCachedResource } from '../../src/offline/use-cached-resource'

function statusLabel(t: (key: string) => string, status: string | null): string | null {
  if (!status) return null
  if (status === 'approved') return t('clubs.status.approved')
  if (status === 'pending') return t('clubs.status.pending')
  if (status === 'rejected') return t('clubs.status.rejected')
  return status
}

export default function ClubsScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { t } = useI18n()
  const { status, activeTenantId, withFreshToken } = useAuth()
  const { online } = useOffline()
  const client = useMemo(() => createRoshdanehClient({ baseUrl: apiBaseUrl }), [])
  const fetcher = useCallback(
    () => withFreshToken((token) => client.getClubs({ accessToken: token, tenantId: activeTenantId })),
    [client, activeTenantId, withFreshToken],
  )
  const clubs = useCachedResource<MobileClubsResponse>(
    `clubs.${activeTenantId ?? 'none'}`,
    fetcher,
    status === 'signedIn' && online,
  )
  const data = clubs.data

  return (
    <Screen title={t('clubs.title')} subtitle={online ? t('clubs.onlineHint') : t('clubs.offlineHint')}>
      <ScrollView contentContainerStyle={{ gap: theme.space.md, paddingBottom: theme.space.xl }}>
        {!data && clubs.loading ? (
          <AppText variant="body" tone="muted">{t('loading')}</AppText>
        ) : null}
        {!data && !clubs.loading ? (
          <EmptyState title={t('clubs.emptyTitle')} description={clubs.error ?? t('clubs.emptyBody')} />
        ) : null}
        {data ? (
          <>
            {clubs.updatedAt ? (
              <AppText variant="caption" tone="muted">
                {t('clubs.updated', { time: new Date(clubs.updatedAt).toLocaleString('fa-IR') })}
              </AppText>
            ) : null}
            {clubs.error ? (
              <AppText variant="caption" tone="danger">{clubs.error}</AppText>
            ) : null}
            {data.clubs.length === 0 ? (
              <EmptyState title={t('clubs.emptyTitle')} description={t('clubs.emptyBody')} />
            ) : (
              data.clubs.map((club) => {
                const label = statusLabel(t, club.membershipStatus)
                return (
                  <Pressable key={club.id} onPress={() => router.push(`/club/${club.id}`)}>
                    <Card style={{ gap: theme.space.xs }}>
                      <AppText variant="subtitle">{club.name}</AppText>
                      {club.about ? (
                        <AppText variant="caption" tone="muted" numberOfLines={2}>{club.about}</AppText>
                      ) : null}
                      <AppText variant="caption" tone="muted">
                        {t('clubs.members', { count: club.memberCount })}
                        {club.city ? ` · ${club.city}` : ''}
                      </AppText>
                      {label ? <AppText variant="caption" tone="primary">{label}</AppText> : null}
                    </Card>
                  </Pressable>
                )
              })
            )}
            <Button title={t('clubs.refresh')} variant="secondary" onPress={() => void clubs.refresh()} loading={clubs.loading} />
          </>
        ) : null}
      </ScrollView>
    </Screen>
  )
}
