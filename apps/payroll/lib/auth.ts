import { createAuthOptions } from "@atlas/auth"
import { db } from "@/lib/db"

export const authOptions = createAuthOptions({
  db: db as unknown as Parameters<typeof createAuthOptions>[0]['db'],
})
