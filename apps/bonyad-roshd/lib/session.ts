import { cache } from 'react'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// Reuse the same verified JWT within a single server render (layout + page).
export const getBonyadSession = cache(() => getServerSession(authOptions))
