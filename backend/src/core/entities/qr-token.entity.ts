export class QrTokenEntity {
  constructor(
    public readonly id: string,
    public readonly tenantId: string,
    public readonly memberId: string,
    public readonly jti: string,
    public used: boolean,
    public usedAt: Date | null,
    public readonly expiresAt: Date,
    public readonly createdAt: Date,
  ) {}

  get isExpired(): boolean {
    return new Date() > this.expiresAt;
  }

  get isValid(): boolean {
    return !this.used && !this.isExpired;
  }

  markUsed(): void {
    this.used = true;
    this.usedAt = new Date();
  }
}
