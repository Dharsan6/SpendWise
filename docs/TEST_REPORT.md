# SpendWise Verification & Test Report

**Audit & Execution Date:** 12 December 2026  
**Environment:** Apple Silicon MacBook Air M3 (arm64), Java 21.0.5, Maven 3.9.9, Node 26.0.0, Docker 29.1.3, MySQL 8.4.13

---

## 1. Automated Backend Tests (`mvn test`)

Executed in `backend/`:

- `JwtServiceTest` — **3 passed, 0 failed** (valid token creation/parsing, expired token rejection, short secret guard)
- `AuthServiceTest` — **4 passed, 0 failed** (BCrypt hashing & 16 default category seeding, duplicate email 409 conflict, invalid login 401, password change verification)
- `FinanceServiceTest` — **5 passed, 0 failed** (referential integrity block on category deletion, mismatched transaction type 400, user ownership check 404, BigDecimal budget utilization >100%, summary & trends & breakdown calculations)
- `SecurityAndControllerTest` (`@WebMvcTest` + MockMvc) — **3 passed, 0 failed** (`/api/auth/me` unauthenticated returns 401, invalid registration payload returns 400, CSV export escapes formula injection)

**Total Backend Unit/WebMvc Tests:** **15 passed, 0 failed, 0 skipped**

---

## 2. Frontend Quality & Build Checks

Executed in `frontend/`:

- `npm run lint` (`eslint .`) — **Passed (0 errors, 0 warnings)**
- `npm run build` (`tsc -b && vite build`) — **Passed** (strict TypeScript compilation + Vite production bundle)

---

## 3. Live Docker Stack & MySQL Verification

Executed via `docker compose`:

- `spendwise-mysql-1` (`mysql:8.4`) — **Up (healthy)**, internal port `3306/tcp` only (not exposed publicly)
- `spendwise-backend-1` (`spendwise-backend`) — **Up (healthy)**, `/actuator/health` returns `{"status":"UP","groups":["liveness","readiness"]}`
- `spendwise-frontend-1` (`spendwise-frontend`) — **Up (healthy)**, served at `http://localhost:3000`
- **Flyway Migration**: `V1__initial_schema.sql` applied cleanly (`version = 1`, `success = 1`), Hibernate `ddl-auto: validate` passed
- **Persistence Check**: Verified data creation (`balance = 44600.0`, 2 budgets, 3 transactions), executed `docker compose restart`, and re-queried API after restart — all records persisted cleanly

---

## 4. End-to-End API & Cross-User Isolation Verification

Verified live HTTP requests through Nginx (`http://localhost:3000/api`) to Spring Boot and MySQL using two isolated users (`User A` and `User B`):

- Unauthenticated `/api/auth/me` → `401`
- Registration (`201`) & duplicate email rejection (`409`)
- Login (`200`) & invalid password rejection (`401`)
- Category seeding (`16`), custom create (`201`), edit (`200`), delete unused (`204`), block delete referenced (`409`)
- Transaction create (`201`), type-mismatch rejection (`400`), edit (`200`), filter/sort (`200`), formula-safe CSV export (`200`)
- Budget create (`201`), duplicate rejection (`409`), near-limit (`84%`) & exceeded (`120%`) calculations, edit (`200`)
- Cross-user isolation: `User B` attempting `PUT`/`DELETE` on `User A`'s transactions, categories, and budgets returned `404` across all 6 probes
- Profile update (`200`) & password change (`200`), old password rejected (`401`), new password accepted (`200`)

---

## 5. Live Browser E2E Verification (Headless Google Chrome via Playwright)

Executed `verify.mjs` against `http://localhost:3000`:

- Verified Landing, Register, Categories, Transactions, Budgets, Analytics (Recharts bar & donut SVGs), Overview, Settings, Password change, Logout, Protected route redirect (`/overview` → `/login`), Invalid login error toast, and Re-login
- Verified authenticated CSV file download via browser (`spendwise-transactions.csv`)
- Verified mobile viewport (`390×844`) with zero horizontal overflow and responsive stacked transaction cards
- **Console errors:** `0` | **Page errors:** `0` | **Unexpected HTTP 4xx/5xx responses:** `0`
- Captured screenshots stored in `docs/screenshots/` (`01-landing.png` through `10-mobile-transactions.png`)

---

## 6. Public Cloud Deployment Verification (Vercel + Railway)

Verified live against `https://spendwise-seven-pink.vercel.app` (backed by `https://spendwise-backend-production-da2ee07e.up.railway.app` and Railway managed MySQL):

- **Health & Swagger**: `https://spendwise-backend-production-da2ee07e.up.railway.app/actuator/health` returned `{"status":"UP","groups":["liveness","readiness"]}`; `/swagger-ui/index.html` returned HTTP `200`.
- **SPA Refresh Routes**: Direct HTTP GET on `/`, `/login`, `/register`, `/overview`, `/transactions`, `/budgets`, `/analytics`, `/categories`, `/settings` all returned HTTP `200`.
- **Public API & Playwright Chrome E2E**: Verified registration, login, income/expense transaction CRUD, hard browser reload on `/transactions` and `/budgets`, near-limit budget alerts, Recharts rendering on `/analytics` and `/overview`, sign-out, and re-login persistence (`0` console errors, `0` page errors, `0` HTTP errors).
