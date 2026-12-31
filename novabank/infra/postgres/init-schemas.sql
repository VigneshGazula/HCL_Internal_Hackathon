-- NovaBank PostgreSQL schema and least-privilege user initialization.
-- Each microservice gets its own schema and dedicated DB user with zero cross-schema access.
-- Note: In Docker Compose, environment variables are substituted by 01-init-schemas.sh.

\set ON_ERROR_STOP on

-- Revoke default public privileges for strict isolation
REVOKE ALL ON DATABASE novabank FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;

-- Application Service schema & user
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app_user') THEN
        CREATE ROLE app_user WITH LOGIN PASSWORD 'change_me_app_db_pw';
    END IF;
END
$$;
CREATE SCHEMA IF NOT EXISTS application AUTHORIZATION app_user;
GRANT CONNECT ON DATABASE novabank TO app_user;
GRANT USAGE, CREATE ON SCHEMA application TO app_user;
ALTER ROLE app_user SET search_path TO application;

-- Credit Rating Service schema & user
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'credit_user') THEN
        CREATE ROLE credit_user WITH LOGIN PASSWORD 'change_me_credit_db_pw';
    END IF;
END
$$;
CREATE SCHEMA IF NOT EXISTS credit_rating AUTHORIZATION credit_user;
GRANT CONNECT ON DATABASE novabank TO credit_user;
GRANT USAGE, CREATE ON SCHEMA credit_rating TO credit_user;
ALTER ROLE credit_user SET search_path TO credit_rating;

-- Card Service schema & user
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'card_user') THEN
        CREATE ROLE card_user WITH LOGIN PASSWORD 'change_me_card_db_pw';
    END IF;
END
$$;
CREATE SCHEMA IF NOT EXISTS card AUTHORIZATION card_user;
GRANT CONNECT ON DATABASE novabank TO card_user;
GRANT USAGE, CREATE ON SCHEMA card TO card_user;
ALTER ROLE card_user SET search_path TO card;

-- Auth Service schema & user
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'auth_user') THEN
        CREATE ROLE auth_user WITH LOGIN PASSWORD 'change_me_auth_db_pw';
    END IF;
END
$$;
CREATE SCHEMA IF NOT EXISTS auth AUTHORIZATION auth_user;
GRANT CONNECT ON DATABASE novabank TO auth_user;
GRANT USAGE, CREATE ON SCHEMA auth TO auth_user;
ALTER ROLE auth_user SET search_path TO auth;

-- Explicitly prevent cross-schema visibility
REVOKE ALL ON SCHEMA application FROM credit_user, card_user, auth_user;
REVOKE ALL ON SCHEMA credit_rating FROM app_user, card_user, auth_user;
REVOKE ALL ON SCHEMA card FROM app_user, credit_user, auth_user;
REVOKE ALL ON SCHEMA auth FROM app_user, credit_user, card_user;
