// UserStatus — maps Metronic status concept to Aatilis isActive boolean
export const UserStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  BLOCKED: 'BLOCKED',
} as const;

export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

// UserRole as an object — used by frontend components (matches API response shape)
export interface UserRole {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  isDefault: boolean;
  isProtected: boolean;
  permissions?: UserRolePermission[];
}

export interface UserPermission {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  createdAt?: Date;
  roles?: UserRolePermission[];
}

export interface UserRolePermission {
  id?: string;
  roleId: string;
  permissionId: string;
  assignedAt?: Date;
  role?: UserRole;
  permission?: UserPermission;
}

// User — maps Metronic user shape for frontend components
export interface User {
  id: string;
  email: string;
  password?: string | null;
  name: string;
  phone?: string | null;
  wooOrderId?: number | null;
  avatar?: string | null;
  emailVerified: boolean;
  emailVerifiedAt?: Date | null;
  isActive: boolean;
  role: UserRole;              // UserRole object (for component use)
  roleId?: string;             // legacy alias
  status?: UserStatus;         // legacy alias — derived from isActive
  isProtected?: boolean;       // legacy field
  isTrashed?: boolean;         // legacy field
  lastSignInAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Account {
  id: string;
  userId: string;
  type: string;
  provider: string;
  providerAccountId: string;
  refresh_token?: string | null;
  access_token?: string | null;
  expires_at?: number | null;
  token_type?: string | null;
  scope?: string | null;
  id_token?: string | null;
  session_state?: string | null;
  user?: User;
}

export interface Session {
  id: string;
  sessionToken: string;
  userId: string;
  expires: Date;
  user?: User;
}

export interface VerificationToken {
  identifier: string;
  token: string;
  expires: Date;
}
