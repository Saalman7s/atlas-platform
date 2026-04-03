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
