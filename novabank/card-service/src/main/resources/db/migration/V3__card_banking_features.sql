ALTER TABLE card_decisions
    ADD COLUMN IF NOT EXISTS user_id UUID,
    ADD COLUMN IF NOT EXISTS preferred_card_tier VARCHAR(30),
    ADD COLUMN IF NOT EXISTS eligible_card_tier VARCHAR(30),
    ADD COLUMN IF NOT EXISTS offered_card_tier VARCHAR(30);

ALTER TABLE cards
    ADD COLUMN IF NOT EXISTS user_id UUID,
    ADD COLUMN IF NOT EXISTS current_balance_usd NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS daily_spend_limit_usd NUMERIC(12, 2) NOT NULL DEFAULT 5000.00,
    ADD COLUMN IF NOT EXISTS monthly_spend_limit_usd NUMERIC(12, 2) NOT NULL DEFAULT 15000.00,
    ADD COLUMN IF NOT EXISTS online_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS international_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS frozen BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS reward_points BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS statement_due_date DATE,
    ADD COLUMN IF NOT EXISTS minimum_due_usd NUMERIC(12, 2) NOT NULL DEFAULT 0.00;

CREATE INDEX IF NOT EXISTS idx_cards_user_id ON cards (user_id);

CREATE TABLE IF NOT EXISTS card_transactions (
    id UUID PRIMARY KEY,
    card_id UUID NOT NULL REFERENCES cards (id) ON DELETE CASCADE,
    user_id UUID,
    merchant VARCHAR(120) NOT NULL,
    category VARCHAR(60) NOT NULL,
    amount_usd NUMERIC(12, 2) NOT NULL,
    tx_type VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL,
    description VARCHAR(255),
    occurred_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_card_tx_card_id ON card_transactions (card_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS bill_payments (
    id UUID PRIMARY KEY,
    card_id UUID NOT NULL REFERENCES cards (id) ON DELETE CASCADE,
    user_id UUID,
    amount_usd NUMERIC(12, 2) NOT NULL,
    payment_type VARCHAR(30) NOT NULL,
    paid_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS reward_redemptions (
    id UUID PRIMARY KEY,
    card_id UUID NOT NULL REFERENCES cards (id) ON DELETE CASCADE,
    user_id UUID,
    points_redeemed BIGINT NOT NULL,
    reward_type VARCHAR(60) NOT NULL,
    credit_value_usd NUMERIC(12, 2) NOT NULL,
    redeemed_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS limit_increase_requests (
    id UUID PRIMARY KEY,
    card_id UUID NOT NULL REFERENCES cards (id) ON DELETE CASCADE,
    user_id UUID,
    current_limit_usd NUMERIC(12, 2) NOT NULL,
    requested_limit_usd NUMERIC(12, 2) NOT NULL,
    reason VARCHAR(255) NOT NULL,
    status VARCHAR(30) NOT NULL,
    admin_note VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL,
    reviewed_at TIMESTAMPTZ
);
