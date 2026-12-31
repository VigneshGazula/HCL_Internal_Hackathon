CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    date_of_birth DATE NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    address_line1 VARCHAR(180) NOT NULL,
    address_line2 VARCHAR(180),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    postal_code VARCHAR(30) NOT NULL,
    country VARCHAR(80) NOT NULL,
    employer_name VARCHAR(150) NOT NULL,
    employment_type VARCHAR(30) NOT NULL,
    annual_salary_usd NUMERIC(14, 2) NOT NULL,
    existing_credit_cards INT NOT NULL,
    identity_doc_type VARCHAR(30) NOT NULL,
    identity_doc_encrypted TEXT NOT NULL,
    identity_doc_hash CHAR(64) NOT NULL,
    identity_doc_last4 VARCHAR(4) NOT NULL,
    status VARCHAR(40) NOT NULL,
    credit_score INT,
    score_rule_applied VARCHAR(80),
    card_tier VARCHAR(30),
    credit_limit_usd NUMERIC(12, 2),
    card_last4 VARCHAR(4),
    decision_reason VARCHAR(255),
    credentials_revealed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_application_identity
    ON applications (identity_doc_hash)
    WHERE status IN ('SUBMITTED', 'CREDIT_CHECK_PENDING', 'SCORED', 'APPROVED');

CREATE TABLE IF NOT EXISTS application_audit_logs (
    id UUID PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES applications (id),
    action VARCHAR(60) NOT NULL,
    details VARCHAR(500),
    correlation_id VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_app_audit_app_id ON application_audit_logs (application_id);

CREATE TABLE IF NOT EXISTS processed_events (
    event_id UUID PRIMARY KEY,
    event_type VARCHAR(80) NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL
);
