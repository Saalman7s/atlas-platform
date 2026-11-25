// sms/new/page.tsx — ETB-M28 کارت ۰۷
// server wrapper: metadata اینجاست، منطق client در _components/new-campaign-form.tsx

import type { Metadata } from 'next'
import { NewCampaignForm } from './_components/new-campaign-form'

export const metadata: Metadata = { title: 'کمپین جدید | اعتبار' }

export default function NewSmsCampaignPage() {
  return <NewCampaignForm />
}
