# NovaBank Credit Card Application System

A complete, event-driven microservices credit card application system for the fictional bank **NovaBank**, built with **Java 21**, **Spring Boot 3.4.5**, **Spring Cloud Gateway**, **Apache Kafka (KRaft)**, **PostgreSQL 16** (isolated schema & DB user per service), and **React + TypeScript + Vite + Tailwind CSS**.

> **Disclaimer:** All data, credit scores, card numbers, and identities in this project are fictional. Do not enter real personal or financial data.

---

## Architecture

```mermaid
flowchart LR
    UI["Frontend (React + TS + Vite + Tailwind)\nNginx :3000"] --> GW["api-gateway\nSpring Cloud Gateway :8080"]

    GW --> APP["application-service :8081"]
    GW --> CR["credit-rating-service :8082"]
    GW --> CARD["card-service :8083"]

    APP --> PG1[("PostgreSQL\nschema: application\nuser: app_user")]
    CR --> PG2[("PostgreSQL\nschema: credit_rating\nuser: credit_user")]
    CARD --> PG3[("PostgreSQL\nschema: card\nuser: card_user")]

    APP -- "ApplicationSubmitted" --> K[("Apache Kafka (KRaft) :9092")]
    K -- "ApplicationSubmitted" --> CR
    CR -- "CreditScored" --> K
    K -- "CreditScored" --> APP
    K -- "CreditScored" --> CARD
    CARD -- "CardDecided" --> K
    K -- "CardDecided" --> APP
```

### Services

| Service | Port | Schema / User | Responsibility |
|---|---:|---|---|
| `api-gateway` | `8080` | — | Single entry point, routing, CORS, `X-Correlation-Id`, unified error responses |
| `application-service` | `8081` | `application` / `app_user` | Application intake, duplicate blocking, status timeline, one-time credential reveal proxy, audit trail |
| `credit-rating-service` | `8082` | `credit_rating` / `credit_user` | Pre-existing score lookup, Strategy-pattern score rules, audit trail |
| `card-service` | `8083` | `card` / `card_user` | Strategy-pattern card tier decision (`decision`), Luhn card generation & one-time reveal (`provisioning`), PIN change & lockout (`activation`), audit trail (`audit`) |
| `frontend` | `3000` | — | React SPA served by Nginx (reverse proxies `/api/**` to `api-gateway`) |

Services never read each other's database tables. Cross-service state transitions occur over Kafka topics with idempotent `processed_events` deduplication, exponential backoff retries (3 attempts), and dead-letter topics (`*.dlt`).

---

## Business Rules & Documented Assumptions

### Credit Score Precedence (`credit-rating-service`)
If a pre-existing score exists for the customer's `identity_doc_hash`, it is reused directly. Otherwise rules are evaluated strictly in this order (first match wins):

1. **2 or more existing credit cards** → **`300`** (`MULTIPLE_EXISTING_CARDS`) — takes precedence even if salary > \$200,000 or < \$50,000.
2. **Annual salary > \$200,000** → **`500`** (`HIGH_SALARY`).
3. **Annual salary \$50,000 to \$200,000 inclusive** → **`150`** (`MEDIUM_SALARY`).
4. **Annual salary < \$50,000** → **`50`** (`LOW_SALARY`).

Adding a new rule requires only creating a new `@Component` implementing `CreditScoreRule`.

### Card Decision Mapping (`card-service`)

| Credit Score | Decision | Card Tier | Credit Limit (USD) |
|---:|---|---|---:|
| `500` | `APPROVED` | `PLATINUM` | `40,000` |
| `300` | `APPROVED` | `GOLD` | `20,000` |
| `150` | `APPROVED` | `VISA` | `10,000` |
| `50` | `DOCUMENTS_REQUIRED` | — | — |
| Any other pre-existing score | `DOCUMENTS_REQUIRED` | — | — |

Adding a new card tier requires only creating a new `@Component` implementing `CardTierStrategy`.

### Security & Privacy
- **Encryption at rest:** AES-256-GCM (random 12-byte IV per encryption) for identity document numbers, generated card numbers, and temporary first-time PINs (temporary PIN ciphertext is erased to `NULL` immediately after the one-time reveal).
- **Blind-index lookups:** Keyed HMAC-SHA256 hashes (`identity_doc_hash`, `card_number_hash`) for exact-match lookups and DB uniqueness constraints.
- **PIN hashing:** `BCryptPasswordEncoder`.
- **PIN policy:** Exactly 4 digits, differs from first-time PIN, not all repeated digits (`1111`), not sequential ascending/descending (`1234`, `4321`, `9876`).
- **Lockout:** 3 consecutive failed first-login PIN attempts lock the card (`locked = true`, `card_status = 'LOCKED'`).
- **Masking & log hygiene:** Raw identity numbers, card numbers, and PINs are never logged or placed on Kafka topics.
- **Secrets:** Configured via `.env` (see `.env.example`).

---

## API Contracts (via `api-gateway` `:8080`)

| Service | Method | Path | Description |
|---|---|---|---|
| Application | `POST` | `/api/v1/applications` | Submit a new application (`201 Created`, or `409` on duplicate active ID) |
| Application | `POST` | `/api/v1/applications/status` | Verify `{ applicationId, identityDocNumber }` and return status timeline |
| Application | `POST` | `/api/v1/applications/{id}/reveal` | One-time reveal of card number + first-time PIN (`409` on repeat) |
| Application | `GET` | `/api/v1/applications/{id}/audit` | Retrieve masked audit entries for the application |
| Credit Rating | `GET` | `/api/v1/credit-scores/by-application/{id}` | Retrieve score & rule applied |
| Credit Rating | `POST` | `/api/v1/credit-scores/seed` | Flag-guarded (`SEED_ENDPOINT_ENABLED=true`) demo score seeding |
| Card | `GET` | `/api/v1/cards/decisions/by-application/{id}` | Retrieve decision summary (masked) |
| Card | `POST` | `/api/v1/cards/first-login/pin-change` | First login & PIN change with 3-attempt lockout |

Internal endpoint `POST /internal/v1/cards/applications/{id}/reveal` on `card-service` requires `X-Internal-Api-Key` and is **not** routed by `api-gateway`.

### Unified Error Format

```json
{
  "timestamp": "2026-12-31T05:00:00Z",
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "Request validation failed",
  "fieldErrors": [
    { "field": "annualSalaryUsd", "message": "Annual salary must be zero or greater" }
  ]
}
```

### OpenAPI / Swagger UI
- `application-service`: `http://localhost:8080/docs/application/swagger-ui.html`
- `credit-rating-service`: `http://localhost:8080/docs/credit-rating/swagger-ui.html`
- `card-service`: `http://localhost:8080/docs/card/swagger-ui.html`

---

## Kafka Topics (KRaft Mode)

| Topic | DLT | Producer | Consumer(s) |
|---|---|---|---|
| `novabank.application.submitted` | `.dlt` | `application-service` | `credit-rating-service` |
| `novabank.credit.scored` | `.dlt` | `credit-rating-service` | `application-service`, `card-service` |
| `novabank.card.decided` | `.dlt` | `card-service` | `application-service` |

---

## Quick Start (Docker Compose)

```bash
cp .env.example .env
docker compose up --build
```

Then open **http://localhost:3000**.

### Demo Data Scenarios
| Scenario | Salary (USD) | Existing Cards | Expected Score | Expected Outcome |
|---|---:|---:|---:|---|
| Platinum | `250000` | `0` | `500` | `APPROVED` — PLATINUM, `$40,000` |
| Gold (card precedence) | `300000` | `2` | `300` | `APPROVED` — GOLD, `$20,000` |
| Visa | `120000` | `1` | `150` | `APPROVED` — VISA, `$10,000` |
| Documents Required | `35000` | `0` | `50` | `DOCUMENTS_REQUIRED` |

---

## Running Tests

### Backend Unit & Gateway Tests
```bash
.\mvnw.cmd -B test
```

### Frontend Build & Vitest Unit Tests
```bash
cd frontend
npm install
npm run build
npm test
```

### Playwright End-to-End Tests (with stack running)
```bash
cd frontend
npx playwright install chromium
npm run e2e
```
