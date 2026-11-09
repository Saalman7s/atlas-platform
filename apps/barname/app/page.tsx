// Source: apps/payroll/app/page.tsx
//
// Deviation from a literal copy: payroll's version imports `authOptions` from
// `@/lib/auth`. That file is card 5's (`lib/auth.ts`, full NextAuth config with
// providers/callbacks) and does not exist yet while card 1 runs — importing it
// here would be a forward dependency on a path this card does not own, and
// would break `tsc --noEmit` right now. This page only needs to know whether a
// session cookie decodes, so it carries its own minimal `NextAuthOptions` with
// the same `session` block (`strategy: 'jwt'`, `maxAge`) as
// `@atlas/auth`'s `createAuthOptions` — the two decode the same cookie
// identically. Card 5 is free to point this page at the real authOptions later;
// this file is not touched again per the ownership table.
import { redirect } from "next/navigation"
import { getServerSession } from "next-auth/next"
import type { NextAuthOptions } from "next-auth"

const sessionOptions: NextAuthOptions = {
  providers: [],
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  secret: process.env.NEXTAUTH_SECRET,
}

export default async function Home() {
  const session = await getServerSession(sessionOptions)
  if (session?.user) {
    redirect("/dashboard")
  }
  redirect("/login")
}
