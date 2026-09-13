export type AtlasRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'OPERATOR'
  | 'SUPPLIER'
  | 'ORGANIZATION_ADMIN'
  | 'PERSONNEL';

export type AtlasUserShape = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: AtlasRole;
  organizationId?: string;
  lastLoginAt?: string;
  isActive?: boolean;
};

export type AuthDbUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  password: string | null;
  role: string;
  organizationId: string | null;
  isActive: boolean;
};

export type AuthDb = {
  user: {
    findFirst(args: { where: Record<string, unknown> }): Promise<AuthDbUser | null>;
    update(args: { where: { id: string }; data: { lastLoginAt: Date } }): Promise<unknown>;
  };
  oTP?: {
    findFirst(args: { where: Record<string, unknown> }): Promise<{ id: string; code: string; expiresAt: Date; isUsed: boolean; attempts: number } | null>;
    update(args: { where: { id: string }; data: Record<string, unknown> }): Promise<unknown>;
    create(args: { data: Record<string, unknown> }): Promise<unknown>;
    deleteMany(args: { where: Record<string, unknown> }): Promise<unknown>;
  };
};

export type SignInDecision = { ok: true } | { ok: false; code: 403 | 423; message: string };

export type AtlasAuthConfig = {
  db: AuthDb;
  loginPage?: string;
  secret?: string;
  /** سیاست ورود مخصوص اپ — بعد از چک isActive در هر دو provider (otp و password) صدا زده می‌شود */
  canSignIn?: (user: AuthDbUser) => Promise<SignInDecision>;
};
