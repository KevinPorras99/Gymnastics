export interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
}

export interface Member {
  id: string;
  userId: string;
  tenantId: string;
  memberNumber?: string;
  dateOfBirth?: Date;
  emergencyContact?: EmergencyContact;
  healthNotes?: string;
  rfidTag?: string;
  qrIdentifier: string;
  photoUrl?: string;
  joinedAt: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemberWithUser extends Member {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  isActive: boolean;
}
