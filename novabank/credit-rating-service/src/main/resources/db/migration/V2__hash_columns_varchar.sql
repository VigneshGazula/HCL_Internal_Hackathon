ALTER TABLE credit_scores
    ALTER COLUMN identity_doc_hash TYPE VARCHAR(64);

ALTER TABLE credit_audit_logs
    ALTER COLUMN identity_doc_hash TYPE VARCHAR(64);
