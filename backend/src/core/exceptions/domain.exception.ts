/**
 * Base class for all domain-level exceptions.
 * Controllers map these to HTTP status codes.
 */
export class DomainException extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'DomainException';
  }
}

export class MemberNotFoundException extends DomainException {
  constructor(id?: string) {
    super(id ? `Member ${id} not found` : 'Member not found', 'MEMBER_NOT_FOUND');
  }
}

export class TenantNotFoundException extends DomainException {
  constructor(slug?: string) {
    super(slug ? `Tenant '${slug}' not found` : 'Tenant not found', 'TENANT_NOT_FOUND');
  }
}

export class SubscriptionExpiredException extends DomainException {
  constructor() {
    super('Subscription has expired', 'SUBSCRIPTION_EXPIRED');
  }
}

export class SubscriptionNotFoundException extends DomainException {
  constructor() {
    super('No active subscription found', 'SUBSCRIPTION_NOT_FOUND');
  }
}

export class PlanLimitReachedException extends DomainException {
  constructor(max: number) {
    super(
      `This gym has reached its maximum of ${max} members on the current plan. Upgrade to Pro to add more.`,
      'PLAN_LIMIT_REACHED',
    );
  }
}

export class TenantSuspendedException extends DomainException {
  constructor() {
    super('This gym account is currently suspended', 'TENANT_SUSPENDED');
  }
}

export class InvalidQrTokenException extends DomainException {
  constructor() {
    super('QR token is invalid, expired, or already used', 'INVALID_QR_TOKEN');
  }
}

export class DuplicateEmailException extends DomainException {
  constructor() {
    super('A user with this email already exists in this gym', 'DUPLICATE_EMAIL');
  }
}
