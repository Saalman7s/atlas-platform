// `/dashboard` is the post-login redirect target (`proxy.ts:17` sends every
// signed-in visit to `/login` here) but has no page of its own — this file is
// that redirect, nothing else.
//
// It deliberately does NOT go to `/dashboard/overview`, even though that page
// now exists (card ۲۲). Saeed's own use of this app is the chat, every day;
// the overview is the page he opens occasionally, and it is one click away in
// the sidebar. Landing him on it instead would cost him a click every single
// login. Card ۲۲ kept this line and is the reason the comment changed.
import { redirect } from 'next/navigation'

export default function DashboardIndexPage() {
  redirect('/dashboard/chat')
}
