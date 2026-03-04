export type AccessType = 'entry' | 'exit';
export type AccessMethod = 'qr' | 'rfid' | 'manual';
export type DenialReason = 'no_subscription' | 'expired' | 'suspended' | 'invalid_token' | 'tenant_inactive';

export class AccessLogEntity {
  constructor(
    public readonly id: string,
    public readonly tenantId: string,
    public readonly memberId: string | null,
    public readonly doorId: string,
    public readonly accessType: AccessType,
    public readonly method: AccessMethod,
    public readonly granted: boolean,
    public readonly denialReason: DenialReason | null,
    public readonly qrTokenJti: string | null,
    public readonly accessedAt: Date,
    public readonly createdAt: Date,
  ) {}
}
