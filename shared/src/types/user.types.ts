export type UserRole = 'SUPER_ADMIN' | 'TENANT_ADMIN' | 'STAFF' | 'MEMBER';

export interface User {
  id: string;
  tenantId: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthUser extends User {
  fullName: string;
}

export interface JwtPayload {
  sub: string;        // userId
  tenantId: string;
  role: UserRole;
  jti?: string;       // for refresh token rotation
  iat?: number;
  exp?: number;
}
