-- =============================================================================
-- GymSaaS PostgreSQL Initialization Script
-- Runs once when the container is first created
-- =============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pg_trgm for fuzzy search
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- =============================================================================
-- TENANTS
-- One row per gym registered on the platform
-- =============================================================================
CREATE TABLE IF NOT EXISTS tenants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                VARCHAR(63) UNIQUE NOT NULL,
    name                VARCHAR(255) NOT NULL,
    logo_url            VARCHAR(500),
    primary_color       VARCHAR(7) DEFAULT '#6366f1',
    address             TEXT,
    phone               VARCHAR(20),
    email               VARCHAR(255),
    timezone            VARCHAR(50) DEFAULT 'UTC',
    stripe_account_id   VARCHAR(100),
    stripe_onboarded    BOOLEAN DEFAULT FALSE,
    -- Platform billing (our own SaaS tier for the gym)
    subscription_plan   VARCHAR(50) DEFAULT 'starter',  -- starter, pro
    is_active           BOOLEAN DEFAULT TRUE,
    suspended_at        TIMESTAMPTZ,
    max_members         INT DEFAULT 100,
    settings            JSONB DEFAULT '{}',
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- USERS
-- Staff, admins, and members all share this table (separated by role)
-- =============================================================================
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email           VARCHAR(255) NOT NULL,
    password_hash   VARCHAR(255),
    role            VARCHAR(20) NOT NULL DEFAULT 'MEMBER',
                    -- SUPER_ADMIN, TENANT_ADMIN, STAFF, MEMBER
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    phone           VARCHAR(20),
    avatar_url      VARCHAR(500),
    is_active       BOOLEAN DEFAULT TRUE,
    email_verified  BOOLEAN DEFAULT FALSE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(tenant_id, email)
);

-- =============================================================================
-- MEMBERS
-- Additional gym-specific data for users with MEMBER role
-- =============================================================================
CREATE TABLE IF NOT EXISTS members (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tenant_id           UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    member_number       VARCHAR(20),
    date_of_birth       DATE,
    emergency_contact   JSONB,
    health_notes        TEXT,
    rfid_tag            VARCHAR(50),
    qr_identifier       UUID UNIQUE DEFAULT gen_random_uuid(),
    photo_url           VARCHAR(500),
    joined_at           DATE DEFAULT CURRENT_DATE,
    notes               TEXT,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- PLANS
-- Membership tiers offered by each gym
-- =============================================================================
CREATE TABLE IF NOT EXISTS plans (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    price_cents     INT NOT NULL,
    currency        VARCHAR(3) DEFAULT 'USD',
    billing_period  VARCHAR(20) NOT NULL,  -- monthly, quarterly, annual, one_time
    features        JSONB DEFAULT '[]',
    max_classes     INT,                   -- NULL = unlimited
    allows_guest    BOOLEAN DEFAULT FALSE,
    stripe_price_id VARCHAR(100),
    is_active       BOOLEAN DEFAULT TRUE,
    display_order   INT DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- SUBSCRIPTIONS
-- A member's active/historical membership
-- =============================================================================
CREATE TABLE IF NOT EXISTS subscriptions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    member_id               UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    plan_id                 UUID NOT NULL REFERENCES plans(id),
    status                  VARCHAR(20) NOT NULL DEFAULT 'active',
                            -- active, cancelled, expired, paused, past_due
    start_date              DATE NOT NULL,
    end_date                DATE NOT NULL,
    stripe_subscription_id  VARCHAR(100),
    stripe_customer_id      VARCHAR(100),
    cancelled_at            TIMESTAMPTZ,
    cancellation_reason     TEXT,
    paused_at               TIMESTAMPTZ,
    pause_until             DATE,
    auto_renew              BOOLEAN DEFAULT TRUE,
    created_at              TIMESTAMPTZ DEFAULT NOW(),
    updated_at              TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- PAYMENTS
-- All financial transactions (Stripe + manual)
-- =============================================================================
CREATE TABLE IF NOT EXISTS payments (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id               UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    member_id               UUID REFERENCES members(id),
    subscription_id         UUID REFERENCES subscriptions(id),
    stripe_payment_intent   VARCHAR(100),
    stripe_charge_id        VARCHAR(100),
    amount_cents            INT NOT NULL,
    currency                VARCHAR(3) DEFAULT 'USD',
    platform_fee_cents      INT DEFAULT 0,
    status                  VARCHAR(20) NOT NULL,
                            -- succeeded, failed, pending, refunded
    payment_method          VARCHAR(20) DEFAULT 'card', -- card, cash, transfer
    description             TEXT,
    metadata                JSONB DEFAULT '{}',
    paid_at                 TIMESTAMPTZ,
    created_at              TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- ACCESS_LOGS
-- Every QR scan / door entry event
-- =============================================================================
CREATE TABLE IF NOT EXISTS access_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    member_id       UUID REFERENCES members(id),
    door_id         VARCHAR(50) DEFAULT 'main',
    access_type     VARCHAR(20) DEFAULT 'entry',  -- entry, exit
    method          VARCHAR(20) DEFAULT 'qr',     -- qr, rfid, manual
    granted         BOOLEAN NOT NULL,
    denial_reason   VARCHAR(100),                 -- no_subscription, expired, suspended, invalid_token
    qr_token_jti    UUID,
    accessed_at     TIMESTAMPTZ DEFAULT NOW(),
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- QR_TOKENS
-- Short-lived, single-use tokens for door access
-- =============================================================================
CREATE TABLE IF NOT EXISTS qr_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    member_id   UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    jti         UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
    used        BOOLEAN DEFAULT FALSE,
    used_at     TIMESTAMPTZ,
    expires_at  TIMESTAMPTZ NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- CLASSES
-- Scheduled gym sessions
-- =============================================================================
CREATE TABLE IF NOT EXISTS classes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    instructor_id   UUID REFERENCES users(id),
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    location        VARCHAR(100),
    max_capacity    INT NOT NULL DEFAULT 20,
    current_count   INT NOT NULL DEFAULT 0,
    duration_mins   INT NOT NULL DEFAULT 60,
    scheduled_at    TIMESTAMPTZ NOT NULL,
    status          VARCHAR(20) DEFAULT 'scheduled', -- scheduled, cancelled, completed
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- CLASS_BOOKINGS
-- Member reservations for classes
-- =============================================================================
CREATE TABLE IF NOT EXISTS class_bookings (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    class_id    UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    member_id   UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    status      VARCHAR(20) DEFAULT 'confirmed', -- confirmed, cancelled, waitlisted, attended
    booked_at   TIMESTAMPTZ DEFAULT NOW(),
    attended_at TIMESTAMPTZ,
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(class_id, member_id)
);

-- =============================================================================
-- AUDIT_LOGS
-- Immutable audit trail for sensitive operations
-- =============================================================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id   UUID REFERENCES tenants(id) ON DELETE SET NULL,
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(100) NOT NULL,  -- e.g. "member.create", "subscription.cancel"
    entity      VARCHAR(50),            -- e.g. "member", "subscription"
    entity_id   UUID,
    old_value   JSONB,
    new_value   JSONB,
    ip_address  VARCHAR(45),
    user_agent  TEXT,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- INDEXES
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_users_tenant_email       ON users(tenant_id, email);
CREATE INDEX IF NOT EXISTS idx_users_tenant_role        ON users(tenant_id, role);
CREATE INDEX IF NOT EXISTS idx_members_tenant           ON members(tenant_id);
CREATE INDEX IF NOT EXISTS idx_members_qr_id            ON members(qr_identifier);
CREATE INDEX IF NOT EXISTS idx_members_user             ON members(user_id);
CREATE INDEX IF NOT EXISTS idx_plans_tenant             ON plans(tenant_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_member     ON subscriptions(member_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status     ON subscriptions(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date   ON subscriptions(end_date) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_payments_tenant_date     ON payments(tenant_id, paid_at DESC);
CREATE INDEX IF NOT EXISTS idx_access_logs_tenant_time  ON access_logs(tenant_id, accessed_at DESC);
CREATE INDEX IF NOT EXISTS idx_access_logs_member       ON access_logs(member_id, accessed_at DESC);
CREATE INDEX IF NOT EXISTS idx_classes_tenant_date      ON classes(tenant_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_class_bookings_class     ON class_bookings(class_id);
CREATE INDEX IF NOT EXISTS idx_class_bookings_member    ON class_bookings(member_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant        ON audit_logs(tenant_id, created_at DESC);

-- Trigram index for member name search
CREATE INDEX IF NOT EXISTS idx_users_name_trgm ON users USING gin((first_name || ' ' || last_name) gin_trgm_ops);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Enforced at DB level for defense in depth
-- The app sets: SET LOCAL app.current_tenant_id = '<uuid>';
-- =============================================================================
ALTER TABLE users         ENABLE ROW LEVEL SECURITY;
ALTER TABLE members       ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans         ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments      ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_logs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_bookings ENABLE ROW LEVEL SECURITY;

-- Policy: app user can only see rows matching the current tenant context
-- The app must SET LOCAL app.current_tenant_id before any query
CREATE POLICY tenant_isolation_users         ON users         USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
CREATE POLICY tenant_isolation_members       ON members       USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
CREATE POLICY tenant_isolation_plans         ON plans         USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
CREATE POLICY tenant_isolation_subscriptions ON subscriptions USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
CREATE POLICY tenant_isolation_payments      ON payments      USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
CREATE POLICY tenant_isolation_access_logs   ON access_logs   USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
CREATE POLICY tenant_isolation_classes       ON classes       USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
CREATE POLICY tenant_isolation_class_bookings ON class_bookings USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::UUID);
