import { z } from 'zod'
import { identifier } from '@/lib/activities/contract'
import { activityJson, activityResponse } from '@/lib/activities/http'
import { issueTrophy, joinChallenge, listChallenges } from '@/lib/activities/challenges'

const input = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('join'), challengeId: identifier }),
  z.strictObject({ action: z.literal('award'), challengeId: identifier, userId: identifier, reauthPassword: z.string().optional() }),
])

export function GET() {
  return activityResponse(async id => activityJson({ challenges: await listChallenges(id) }))
}

export function POST(request: Request) {
  return activityResponse(async id => {
    const action = input.parse(await request.json().catch(() => null))
    if (action.action === 'join') await joinChallenge(id, action.challengeId)
    else await issueTrophy(id, action.challengeId, action.userId, action.reauthPassword)
    return activityJson({ ok: true })
  })
}
