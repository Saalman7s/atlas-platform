import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { AppText, Button, Card, EmptyState, Input, Screen, useI18n, useTheme } from '@atlas/mobile-ui'
import { useAuth } from '../../src/shell/auth-context'
import { useOffline } from '../../src/offline/offline-context'
import { useCachedResource } from '../../src/offline/use-cached-resource'
import { createRoshdanehClient, type AttendanceClub, type AttendanceSession } from '@atlas/api-roshdaneh'
import { apiBaseUrl } from '../../src/shell/api'

const client = createRoshdanehClient({ baseUrl: apiBaseUrl })
const STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as const
type Status = (typeof STATUSES)[number]

export default function AttendanceScreen() {
  const theme = useTheme()
  const { t } = useI18n()
  const { activeTenantId, withFreshToken } = useAuth()
  const { submitAttendance, online, pendingCount } = useOffline()

  const fetcher = useCallback(
    () => withFreshToken((token) => client.getAttendance({ accessToken: token, tenantId: activeTenantId })),
    [activeTenantId, withFreshToken],
  )
  const { data, loading, error, refresh } = useCachedResource('attendance', fetcher, true)

  const [selectedClubId, setSelectedClubId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10))
  const [statuses, setStatuses] = useState<Record<string, Status>>({})
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const clubs: AttendanceClub[] = data?.clubs ?? []
  const sessions: AttendanceSession[] = data?.sessions ?? []

  useEffect(() => {
    if (!selectedClubId && clubs.length > 0) setSelectedClubId(clubs[0].id)
  }, [clubs, selectedClubId])

  const selectedClub = useMemo(() => clubs.find((c) => c.id === selectedClubId) ?? null, [clubs, selectedClubId])

  useEffect(() => {
    if (selectedClub) {
      const init: Record<string, Status> = {}
      selectedClub.members.forEach((m) => { init[m.id] = 'PRESENT' })
      setStatuses(init)
    }
  }, [selectedClub])

  async function handleSubmit() {
    if (!selectedClub) return
    if (!title.trim()) { setMessage(t('attendance.titleRequired')); return }
    setSubmitting(true)
    setMessage(null)
    try {
      const records = selectedClub.members.map((m) => ({ membershipId: m.id, status: statuses[m.id] ?? 'PRESENT' }))
      const item = await submitAttendance({ clubId: selectedClub.id, title: title.trim(), sessionDate, records })
      setMessage(t('attendance.queued', { id: item.id.slice(0, 8) }))
      setTitle('')
      await refresh()
    } catch (e) {
      setMessage((e as { message?: string })?.message ?? t('attendance.failed'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Screen title={t('attendance.title')} subtitle={online ? t('attendance.online') : t('attendance.offline')}>
      <ScrollView contentContainerStyle={{ gap: theme.space.md, paddingBottom: theme.space.xl }}>
        {clubs.length === 0 ? (
          <EmptyState title={t('attendance.noClubs')} />
        ) : (
          <>
            <Card style={{ gap: theme.space.sm }}>
              <AppText variant="subtitle">{t('attendance.selectClub')}</AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: theme.space.sm }}>
                {clubs.map((c) => {
                  const active = c.id === selectedClubId
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => setSelectedClubId(c.id)}
                      style={{
                        borderWidth: 1,
                        borderRadius: theme.radius.md,
                        borderColor: active ? theme.color.primary : theme.color.border,
                        backgroundColor: active ? theme.color.surfaceAlt : 'transparent',
                        padding: theme.space.sm,
                        minWidth: 120,
                      }}
                    >
                      <AppText variant="body">{c.name}</AppText>
                      <AppText variant="caption" tone="muted">{c.members.length} {t('attendance.members')}</AppText>
                    </Pressable>
                  )
                })}
              </ScrollView>
            </Card>

            {selectedClub ? (
              <Card style={{ gap: theme.space.md }}>
                <AppText variant="subtitle">{t('attendance.newSession')}</AppText>
                <Input label={t('attendance.sessionTitle')} value={title} onChangeText={setTitle} placeholder={t('attendance.sessionTitle')} />
                <Input label={t('attendance.sessionDate')} value={sessionDate} onChangeText={setSessionDate} placeholder="YYYY-MM-DD" />
                <View style={{ gap: theme.space.sm }}>
                  <AppText variant="caption" tone="muted">{t('attendance.members')}</AppText>
                  {selectedClub.members.map((m) => (
                    <View key={m.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: theme.color.border, borderRadius: theme.radius.md, padding: theme.space.sm, gap: theme.space.sm }}>
                      <AppText variant="body" style={{ flex: 1 }}>{m.user.name}</AppText>
                      <View style={{ flexDirection: 'row', gap: theme.space.xs, flexWrap: 'wrap' }}>
                        {STATUSES.map((opt) => {
                          const active = statuses[m.id] === opt
                          return (
                            <Pressable key={opt} onPress={() => setStatuses((prev) => ({ ...prev, [m.id]: opt }))} style={{ paddingHorizontal: theme.space.sm, paddingVertical: theme.space.xs, borderRadius: theme.radius.sm, backgroundColor: active ? theme.color.primary : theme.color.surfaceAlt }}>
                              <AppText variant="caption" tone={active ? 'onPrimary' : 'muted'}>{t(`attendance.status.${opt}`)}</AppText>
                            </Pressable>
                          )
                        })}
                      </View>
                    </View>
                  ))}
                </View>
                <Button title={t('attendance.submit')} onPress={() => void handleSubmit()} loading={submitting} />
                {message ? <AppText variant="caption" tone="primary">{message}</AppText> : null}
                <AppText variant="caption" tone="muted">{t('attendance.pending', { count: pendingCount })}</AppText>
              </Card>
            ) : null}

            <Card style={{ gap: theme.space.sm }}>
              <AppText variant="subtitle">{t('attendance.recentSessions')}</AppText>
              {sessions.length === 0 ? (
                <EmptyState title={t('attendance.noSessions')} />
              ) : (
                sessions.slice(0, 10).map((s) => (
                  <View key={s.id} style={{ borderWidth: 1, borderColor: theme.color.border, borderRadius: theme.radius.md, padding: theme.space.sm, gap: theme.space.xs }}>
                    <AppText variant="body">{s.title}</AppText>
                    <AppText variant="caption" tone="muted">{s.club.name} · {s.sessionDate} · {s.records.length} {t('attendance.records')}</AppText>
                  </View>
                ))
              )}
            </Card>
          </>
        )}
        {error ? <AppText variant="caption" tone="danger">{error}</AppText> : null}
        {loading ? <AppText variant="caption" tone="muted">{t('common.loading')}</AppText> : null}
      </ScrollView>
    </Screen>
  )
}
