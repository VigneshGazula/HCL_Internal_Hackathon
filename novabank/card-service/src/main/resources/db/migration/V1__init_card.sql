CREATE TABLE IF NOT EXISTS card_decisions (
    id UUID PRIMARY KEY,
    application_id UUID NOT NULL UNIQUE,
    identity_doc_hash CHAR(64) NOT NULL,
    credit_score INT NOT NULL,
    decision_status VARCHAR(30) NOT NULL,
    card_tier VARCHAR(30),
    credit_limit_usd NUMERIC(12, 2),
    reason VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS cards (
    id UUID PRIMARY KEY,
    application_id UUID NOT NULL UNIQUE,
    decision_id UUID NOT NULL REFERENCES card_decisions (id),
    identity_doc_hash CHAR(64) NOT NULL,
    card_number_encrypted TEXT NOT NULL,
    card_number_hash CHAR(64) NOT NULL UNIQUE,
    card_last4 VARCHAR(4) NOT NULL,
    card_tier VARCHAR(30) NOT NULL,
    credit_limit_usd NUMERIC(12, 2) NOT NULL,
    pin_hash VARCHAR(100) NOT NULL,
    first_time_pin_encrypted TEXT,
    credentials_revealed BOOLEAN NOT NULL DEFAULT FALSE,
    revealed_at TIMESTAMPTZ,
    first_login_complete BOOLEAN NOT NULL DEFAULT FALSE,
    failed_pin_attempts INT NOT NULL DEFAULT 0,
    locked BOOLEAN NOT NULL DEFAULT FALSE,
    locked_at TIMESTAMPTZ,
    expiry_month INT NOT NULL,
    expiry_year INT NOT NULL,
    card_status VARCHAR(30) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cards_identity_hash ON cards (identity_doc_hash);

CREATE TABLE IF NOT EXISTS card_audit_logs (
    id UUID PRIMARY KEY,
    application_id UUID NOT NULL,
    card_id UUID,
    action VARCHAR(60) NOT NULL,
    outcome VARCHAR(30) NOT NULL,
    details VARCHAR(500),
    correlation_id VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_card_audit_app_id ON card_audit_logs (application_id);

CREATE TABLE IF NOT EXISTS processed_events (
    event_id UUID PRIMARY KEY,
    event_type VARCHAR(80) NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL
);
