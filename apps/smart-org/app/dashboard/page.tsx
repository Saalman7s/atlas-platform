// `/dashboard` is the post-login redirect target (`proxy.ts:17` sends every
// signed-in visit to `/login` here) but had no page at all — a 404 on the
// first screen after logging in. This file is that redirect, nothing else.
//
// ⚠️ Deviation from card ۱۰, deliberate and measured: the card says
// `redirect('/dashboard/overview')`. There is no `app/dashboard/overview/`
// page in the repo — `a03e6fcb` (phase-0 card ۵ / chat card ۱۵) committed the
// app skeleton WITHOUT any `app/dashboard/**` route and without a
// `app/dashboard/layout.tsx` shell, so `/dashboard/overview` is a 404 too and
// redirecting there would only move the 404 one hop. `/dashboard/chat` is the
// only dashboard page that exists today, and it is the page Saeed is going to
// use. When an overview page lands, this one line is the only thing to change
// (and `config/menu.ts` already links `/dashboard/overview`).
import { redirect } from 'next/navigation'

export default function DashboardIndexPage() {
  redirect('/dashboard/chat')
}
