CREATE TABLE IF NOT EXISTS credit_scores (
    id UUID PRIMARY KEY,
    identity_doc_hash CHAR(64) NOT NULL UNIQUE,
    score INT NOT NULL,
    rule_applied VARCHAR(80) NOT NULL,
    source_application_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_credit_scores_source_app ON credit_scores (source_application_id);

CREATE TABLE IF NOT EXISTS credit_audit_logs (
    id UUID PRIMARY KEY,
    application_id UUID NOT NULL,
    identity_doc_hash CHAR(64) NOT NULL,
    action VARCHAR(60) NOT NULL,
    score INT NOT NULL,
    rule_applied VARCHAR(80) NOT NULL,
    reused_existing BOOLEAN NOT NULL DEFAULT FALSE,
    correlation_id VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_credit_audit_app_id ON credit_audit_logs (application_id);

CREATE TABLE IF NOT EXISTS processed_events (
    event_id UUID PRIMARY KEY,
    event_type VARCHAR(80) NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL
);
