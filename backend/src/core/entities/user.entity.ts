export type UserRole = 'SUPER_ADMIN' | 'TENANT_ADMIN' | 'STAFF' | 'MEMBER';

export class UserEntity {
  constructor(
    public readonly id: string,
    public readonly tenantId: string,
    public email: string,
    public passwordHash: string,
    public role: UserRole,
    public firstName: string,
    public lastName: string,
    public phone: string | null,
    public avatarUrl: string | null,
    public isActive: boolean,
    public emailVerified: boolean,
    public lastLoginAt: Date | null,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {}

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  isAdmin(): boolean {
    return this.role === 'TENANT_ADMIN' || this.role === 'SUPER_ADMIN';
  }

  deactivate(): void {
    this.isActive = false;
  }

  recordLogin(): void {
    this.lastLoginAt = new Date();
  }
}
