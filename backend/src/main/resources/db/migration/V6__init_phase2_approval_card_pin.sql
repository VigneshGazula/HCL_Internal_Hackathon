-- Phase 2 additive migration: card products, approval decisions, credit cards, and PIN credentials.
-- Does NOT modify V1 or V2 tables or existing data.

CREATE TABLE IF NOT EXISTS card_products (
    id              UUID           PRIMARY KEY,
    card_type       VARCHAR(30)    NOT NULL UNIQUE,
    display_name    VARCHAR(80)    NOT NULL,
    required_score  INTEGER        NOT NULL UNIQUE,
    credit_limit    NUMERIC(19, 2) NOT NULL CHECK (credit_limit > 0),
    currency        VARCHAR(3)     NOT NULL DEFAULT 'USD',
    active          BOOLEAN        NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

INSERT INTO card_products (id, card_type, display_name, required_score, credit_limit, currency, active)
VALUES
    ('11111111-1111-1111-1111-111111111500', 'PLATINUM', 'Platinum Card', 500, 40000.00, 'USD', TRUE),
    ('11111111-1111-1111-1111-111111111300', 'GOLD',     'Gold Card',     300, 20000.00, 'USD', TRUE),
    ('11111111-1111-1111-1111-111111111150', 'VISA',     'Visa Card',     150, 10000.00, 'USD', TRUE)
ON CONFLICT (card_type) DO NOTHING;

CREATE TABLE IF NOT EXISTS approval_decisions (
    id               UUID           PRIMARY KEY,
    application_id   UUID           NOT NULL UNIQUE,
    customer_id      UUID           NOT NULL,
    evaluated_score  INTEGER        NOT NULL,
    decision         VARCHAR(40)    NOT NULL,
    card_product_id  UUID,
    card_type        VARCHAR(30),
    credit_limit     NUMERIC(19, 2),
    currency         VARCHAR(3)     NOT NULL DEFAULT 'USD',
    message          VARCHAR(255)   NOT NULL,
    decided_at       TIMESTAMPTZ    NOT NULL,
    created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_approval_decisions_application
        FOREIGN KEY (application_id) REFERENCES credit_card_applications (id) ON DELETE RESTRICT,
    CONSTRAINT fk_approval_decisions_customer
        FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE RESTRICT,
    CONSTRAINT fk_approval_decisions_product
        FOREIGN KEY (card_product_id) REFERENCES card_products (id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS credit_cards (
    id                  UUID           PRIMARY KEY,
    application_id      UUID           NOT NULL UNIQUE,
    customer_id         UUID           NOT NULL,
    card_product_id     UUID           NOT NULL,
    card_type           VARCHAR(30)    NOT NULL,
    card_number_hash    VARCHAR(64)    NOT NULL UNIQUE,
    masked_card_number  VARCHAR(30)    NOT NULL,
    last_four           VARCHAR(4)     NOT NULL,
    credit_limit        NUMERIC(19, 2) NOT NULL CHECK (credit_limit > 0),
    currency            VARCHAR(3)     NOT NULL DEFAULT 'USD',
    status              VARCHAR(30)    NOT NULL,
    issued_at           TIMESTAMPTZ    NOT NULL,
    activated_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_credit_cards_application
        FOREIGN KEY (application_id) REFERENCES credit_card_applications (id) ON DELETE RESTRICT,
    CONSTRAINT fk_credit_cards_customer
        FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE RESTRICT,
    CONSTRAINT fk_credit_cards_product
        FOREIGN KEY (card_product_id) REFERENCES card_products (id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS pin_credentials (
    id               UUID         PRIMARY KEY,
    card_id          UUID         NOT NULL UNIQUE,
    temp_pin_hash    VARCHAR(255),
    pin_hash         VARCHAR(255),
    is_initial_pin   BOOLEAN      NOT NULL DEFAULT TRUE,
    failed_attempts  INTEGER      NOT NULL DEFAULT 0,
    locked_until     TIMESTAMPTZ,
    pin_changed_at   TIMESTAMPTZ,
    version          BIGINT       NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_pin_credentials_card
        FOREIGN KEY (card_id) REFERENCES credit_cards (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_approval_decisions_customer_id ON approval_decisions (customer_id);
CREATE INDEX IF NOT EXISTS idx_credit_cards_customer_id ON credit_cards (customer_id);
CREATE INDEX IF NOT EXISTS idx_credit_cards_card_number_hash ON credit_cards (card_number_hash);
