ALTER TABLE card_decisions
    ALTER COLUMN identity_doc_hash TYPE VARCHAR(64);

ALTER TABLE cards
    ALTER COLUMN identity_doc_hash TYPE VARCHAR(64),
    ALTER COLUMN card_number_hash TYPE VARCHAR(64);
