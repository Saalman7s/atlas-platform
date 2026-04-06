"use client"

import { useSession } from "next-auth/react"
import { hasPermission as checkPerm, getUserPermissions, Permission } from "@/lib/rbac"
import type { AtlasRole as Role } from "@atlas/auth"

export function usePermission() {
  const { data: session } = useSession()
  const role = session?.user?.role as Role | undefined

  return {
    hasPermission: (permission: Permission): boolean => {
      if (!role) return false
      return checkPerm(role, permission)
    },
    permissions: role ? getUserPermissions(role) : [],
  }
}
