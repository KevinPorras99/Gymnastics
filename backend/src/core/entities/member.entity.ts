export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
}

export class MemberEntity {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly tenantId: string,
    public memberNumber: string | null,
    public dateOfBirth: Date | null,
    public emergencyContact: EmergencyContact | null,
    public healthNotes: string | null,
    public rfidTag: string | null,
    public readonly qrIdentifier: string,
    public photoUrl: string | null,
    public joinedAt: Date,
    public notes: string | null,
    public readonly createdAt: Date,
    public updatedAt: Date,
  ) {}
}
