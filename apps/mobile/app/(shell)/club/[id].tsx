import React, { useCallback, useMemo } from 'react'
import { ScrollView, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { AppText, Button, Card, EmptyState, Screen, useI18n, useTheme } from '@atlas/mobile-ui'
import { createRoshdanehClient, type MobileClubResponse } from '@atlas/api-roshdaneh'
import { apiBaseUrl } from '../../../src/shell/api'
import { useAuth } from '../../../src/shell/auth-context'
import { useOffline } from '../../../src/offline/offline-context'
import { useCachedResource } from '../../../src/offline/use-cached-resource'

function statusLabel(t: (key: string) => string, status: string): string {
  if (status === 'approved') return t('clubs.status.approved')
  if (status === 'pending') return t('clubs.status.pending')
  if (status === 'rejected') return t('clubs.status.rejected')
  return status
}

export default function ClubDetailScreen() {
  const theme = useTheme()
  const router = useRouter()
  const { t } = useI18n()
  const params = useLocalSearchParams<{ id: string }>()
  const clubId = typeof params.id === 'string' ? params.id : ''
  const { status, activeTenantId, withFreshToken } = useAuth()
  const { online } = useOffline()
  const client = useMemo(() => createRoshdanehClient({ baseUrl: apiBaseUrl }), [])
  const fetcher = useCallback(
    () => withFreshToken((token) => client.getClub({ accessToken: token, tenantId: activeTenantId }, clubId)),
    [client, activeTenantId, clubId, withFreshToken],
  )
  const resource = useCachedResource<MobileClubResponse>(
    `club.${clubId}.${activeTenantId ?? 'none'}`,
    fetcher,
    status === 'signedIn' && online && Boolean(clubId),
  )
  const club = resource.data?.club

  return (
    <Screen title={club?.name ?? t('clubs.detailTitle')}>
      <ScrollView contentContainerStyle={{ gap: theme.space.md, paddingBottom: theme.space.xl }}>
        {!club && resource.loading ? (
          <AppText variant="body" tone="muted">{t('loading')}</AppText>
        ) : null}
        {!club && !resource.loading ? (
          <EmptyState title={t('clubs.loadFailed')} description={resource.error ?? undefined} />
        ) : null}
        {club ? (
          <>
            {club.about ? (
              <Card style={{ gap: theme.space.xs }}>
                <AppText variant="label" tone="muted">{t('clubs.about')}</AppText>
                <AppText variant="body">{club.about}</AppText>
              </Card>
            ) : null}
            <Card style={{ gap: theme.space.xs }}>
              {club.managerName ? (
                <AppText variant="caption" tone="muted">
                  {t('clubs.manager')}: {club.managerName}
                </AppText>
              ) : null}
              {club.city ? (
                <AppText variant="caption" tone="muted">
                  {t('clubs.city')}: {club.city}
                </AppText>
              ) : null}
              <AppText variant="caption" tone="muted">{t('clubs.members', { count: club.memberCount })}</AppText>
              {club.myStatus ? (
                <AppText variant="caption" tone="primary">{statusLabel(t, club.myStatus)}</AppText>
              ) : null}
            </Card>
            <Card style={{ gap: theme.space.sm }}>
              <AppText variant="subtitle">{t('clubs.membersTitle')}</AppText>
              {club.members.length === 0 ? (
                <AppText variant="caption" tone="muted">{t('clubs.noMembers')}</AppText>
              ) : (
                <View style={{ gap: theme.space.sm }}>
                  {club.members.map((member) => (
                    <View key={member.userId} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <AppText variant="body">{member.displayName || member.username}</AppText>
                      <AppText variant="caption" tone="muted">{statusLabel(t, member.status)}</AppText>
                    </View>
                  ))}
                </View>
              )}
            </Card>
            {club.units.length > 0 ? (
              <Card style={{ gap: theme.space.sm }}>
                <AppText variant="subtitle">{t('clubs.units')}</AppText>
                {club.units.map((unit) => (
                  <View key={unit.id} style={{ gap: theme.space.xs }}>
                    <AppText variant="body">{unit.title}</AppText>
                    {unit.about ? (
                      <AppText variant="caption" tone="muted">{unit.about}</AppText>
                    ) : null}
                  </View>
                ))}
              </Card>
            ) : null}
            {club.challenges.length > 0 ? (
              <Card style={{ gap: theme.space.sm }}>
                <AppText variant="subtitle">{t('clubs.challenges')}</AppText>
                {club.challenges.map((challenge) => (
                  <View key={challenge.id} style={{ gap: theme.space.xs }}>
                    <AppText variant="body">{challenge.title}</AppText>
                    {challenge.description ? (
                      <AppText variant="caption" tone="muted">{challenge.description}</AppText>
                    ) : null}
                  </View>
                ))}
              </Card>
            ) : null}
            {resource.error ? (
              <AppText variant="caption" tone="danger">{resource.error}</AppText>
            ) : null}
          </>
        ) : null}
        <Button title={t('clubs.back')} variant="secondary" onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  )
}
