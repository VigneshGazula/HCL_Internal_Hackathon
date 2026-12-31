-- ============================================================================
-- PROPOSED ADDITIVE MIGRATION (NOT AUTO-APPLIED)
-- Reason: Current repo contains only V1__init_auth_schema.sql (users, refresh_tokens).
-- Move to src/main/resources/db/migration/V2__init_phase1_credit_card_schema.sql
-- ONLY after team approval. Does NOT modify or drop any existing tables or data.
-- ============================================================================

CREATE TABLE IF NOT EXISTS customers (
    id                           UUID           PRIMARY KEY,
    user_id                      UUID           NOT NULL UNIQUE,
    first_name                   VARCHAR(100)   NOT NULL,
    last_name                    VARCHAR(100)   NOT NULL,
    email                        VARCHAR(150)   NOT NULL,
    phone_number                 VARCHAR(30)    NOT NULL,
    date_of_birth                DATE,
    address                      VARCHAR(500),
    employment_status            VARCHAR(30)    NOT NULL,
    employer_name                VARCHAR(150),
    occupation                   VARCHAR(150),
    annual_salary                NUMERIC(19, 2) NOT NULL CHECK (annual_salary >= 0),
    salary_currency              VARCHAR(3)     NOT NULL DEFAULT 'USD',
    existing_credit_card_count   INTEGER        NOT NULL DEFAULT 0 CHECK (existing_credit_card_count >= 0),
    identity_document_type       VARCHAR(40)    NOT NULL,
    identity_document_hash       VARCHAR(64)    NOT NULL UNIQUE,
    masked_identity_document_id  VARCHAR(40)    NOT NULL,
    created_at                   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at                   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_customers_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS credit_card_applications (
    id                                   UUID           PRIMARY KEY,
    application_reference                VARCHAR(32)    NOT NULL UNIQUE,
    idempotency_key                      VARCHAR(100)   UNIQUE,
    customer_id                          UUID           NOT NULL,
    status                               VARCHAR(40)    NOT NULL,
    submitted_at                         TIMESTAMPTZ    NOT NULL,
    annual_salary_snapshot               NUMERIC(19, 2) NOT NULL CHECK (annual_salary_snapshot >= 0),
    salary_currency_snapshot             VARCHAR(3)     NOT NULL DEFAULT 'USD',
    existing_credit_card_count_snapshot  INTEGER        NOT NULL CHECK (existing_credit_card_count_snapshot >= 0),
    employment_status_snapshot           VARCHAR(30)    NOT NULL,
    employer_name_snapshot               VARCHAR(150),
    occupation_snapshot                  VARCHAR(150),
    identity_document_type_snapshot      VARCHAR(40)    NOT NULL,
    identity_document_hash_snapshot      VARCHAR(64)    NOT NULL,
    masked_identity_document_id_snapshot VARCHAR(40)    NOT NULL,
    evaluated_credit_score               INTEGER,
    credit_score_source                  VARCHAR(30),
    credit_score_reason                  VARCHAR(60),
    credit_assessed_at                   TIMESTAMPTZ,
    created_at                           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at                           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_applications_customer
        FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS application_status_history (
    id              UUID         PRIMARY KEY,
    application_id  UUID         NOT NULL,
    previous_status VARCHAR(40),
    new_status      VARCHAR(40)  NOT NULL,
    reason          VARCHAR(255),
    changed_by_user UUID,
    changed_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_app_status_history_app
        FOREIGN KEY (application_id) REFERENCES credit_card_applications (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS credit_scores (
    id                   UUID         PRIMARY KEY,
    customer_id          UUID         NOT NULL UNIQUE,
    score                INTEGER      NOT NULL,
    source               VARCHAR(30)  NOT NULL,
    reason               VARCHAR(60)  NOT NULL,
    rule_version         VARCHAR(20)  NOT NULL,
    last_application_id  UUID,
    evaluated_at         TIMESTAMPTZ  NOT NULL,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_credit_scores_customer
        FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE RESTRICT,
    CONSTRAINT fk_credit_scores_application
        FOREIGN KEY (last_application_id) REFERENCES credit_card_applications (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS credit_score_history (
    id              UUID         PRIMARY KEY,
    customer_id     UUID         NOT NULL,
    application_id  UUID         NOT NULL UNIQUE,
    score           INTEGER      NOT NULL,
    source          VARCHAR(30)  NOT NULL,
    reason          VARCHAR(60)  NOT NULL,
    rule_version    VARCHAR(20)  NOT NULL,
    evaluated_at    TIMESTAMPTZ  NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_credit_score_history_customer
        FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE RESTRICT,
    CONSTRAINT fk_credit_score_history_application
        FOREIGN KEY (application_id) REFERENCES credit_card_applications (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id              UUID         PRIMARY KEY,
    event_type      VARCHAR(60)  NOT NULL,
    actor_user_id   UUID,
    entity_type     VARCHAR(60)  NOT NULL,
    entity_id       UUID,
    outcome         VARCHAR(20)  NOT NULL,
    correlation_id  VARCHAR(64),
    metadata        TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers (user_id);
CREATE INDEX IF NOT EXISTS idx_applications_customer_id ON credit_card_applications (customer_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON credit_card_applications (status);
CREATE INDEX IF NOT EXISTS idx_app_status_history_app_id ON application_status_history (application_id);
CREATE INDEX IF NOT EXISTS idx_credit_score_history_customer_id ON credit_score_history (customer_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs (actor_user_id);
