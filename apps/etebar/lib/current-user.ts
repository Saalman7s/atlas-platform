import { currentUser as _currentUser, requireAuth as _requireAuth, requireRole as _requireRole } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import type { AtlasRole } from '@atlas/auth'

export const currentUser = () => _currentUser(authOptions)
export const requireAuth = () => _requireAuth(authOptions)
export const requireRole = (roles: AtlasRole[]) => _requireRole(authOptions, roles)
