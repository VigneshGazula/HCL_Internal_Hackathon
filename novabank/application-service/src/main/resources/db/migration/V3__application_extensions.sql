ALTER TABLE applications
    ADD COLUMN IF NOT EXISTS user_id UUID,
    ADD COLUMN IF NOT EXISTS preferred_card_tier VARCHAR(30),
    ADD COLUMN IF NOT EXISTS eligible_card_tier VARCHAR(30),
    ADD COLUMN IF NOT EXISTS offered_card_tier VARCHAR(30),
    ADD COLUMN IF NOT EXISTS document_note VARCHAR(500),
    ADD COLUMN IF NOT EXISTS reviewed_by UUID,
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications (user_id, created_at DESC);

DROP INDEX IF EXISTS uq_active_application_identity;
CREATE UNIQUE INDEX IF NOT EXISTS uq_in_progress_application_identity
    ON applications (identity_doc_hash)
    WHERE status IN ('SUBMITTED', 'CREDIT_CHECK_PENDING', 'SCORED', 'OFFER_PENDING');

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    category VARCHAR(40) NOT NULL,
    title VARCHAR(160) NOT NULL,
    message VARCHAR(600) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS support_tickets (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    subject VARCHAR(160) NOT NULL,
    category VARCHAR(60) NOT NULL,
    message VARCHAR(2000) NOT NULL,
    status VARCHAR(30) NOT NULL,
    admin_reply VARCHAR(2000),
    replied_by UUID,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tickets_user_id ON support_tickets (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS document_submissions (
    id UUID PRIMARY KEY,
    application_id UUID NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    doc_type VARCHAR(60) NOT NULL,
    description VARCHAR(500) NOT NULL,
    file_name VARCHAR(180),
    status VARCHAR(30) NOT NULL,
    admin_note VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL,
    reviewed_at TIMESTAMPTZ
);
