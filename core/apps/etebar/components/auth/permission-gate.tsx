"use client"

import { useSession } from "next-auth/react"
import { hasPermission, Permission } from "@/lib/rbac"
import { Role } from "@atlas/database"

interface PermissionGateProps {
  permission: Permission
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function PermissionGate({ permission, children, fallback = null }: PermissionGateProps) {
  const { data: session } = useSession()
  const role = session?.user?.role as Role | undefined

  if (!role || !hasPermission(role, permission)) {
    return <>{fallback}</>
  }

  return <>{children}</>
}
