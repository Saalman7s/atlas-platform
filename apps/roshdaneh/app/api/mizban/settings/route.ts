import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { mizbanDb } from '@/lib/mizban-db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const tenant = await mizbanDb.tenant.findFirst({ include: { settings: true } })
    if (!tenant) return NextResponse.json({ tenant: null, settings: null })

    return NextResponse.json({
      tenant: { id: tenant.id, name: tenant.name, city: tenant.city, venueType: tenant.venueType, active: tenant.active },
      settings: tenant.settings,
    })
  } catch (e) {
    console.error('Settings fetch error:', e)
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const tenant = await mizbanDb.tenant.findFirst()
    if (!tenant) return NextResponse.json({ error: 'tenant not found' }, { status: 400 })

    const { venueName, enableDeposits, enableSurvey, enableCameraScan, maleCapacity, femaleCapacity } = body

    const settings = await mizbanDb.tenantSettings.upsert({
      where: { tenantId: tenant.id },
      create: {
        tenantId: tenant.id,
        venueName: venueName ?? tenant.name,
        enableDeposits: enableDeposits ?? true,
        enableSurvey: enableSurvey ?? true,
        enableCameraScan: enableCameraScan ?? false,
        maleCapacity: maleCapacity ?? null,
        femaleCapacity: femaleCapacity ?? null,
      },
      update: {
        ...(venueName !== undefined && { venueName }),
        ...(enableDeposits !== undefined && { enableDeposits }),
        ...(enableSurvey !== undefined && { enableSurvey }),
        ...(enableCameraScan !== undefined && { enableCameraScan }),
        ...(maleCapacity !== undefined && { maleCapacity }),
        ...(femaleCapacity !== undefined && { femaleCapacity }),
      },
    })

    return NextResponse.json({ settings })
  } catch (e) {
    console.error('Settings update error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
