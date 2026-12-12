# SpendWise Architecture

## High-Level Overview

SpendWise follows a clean three-tier architecture deployed as three containerized services on an isolated Docker bridge network (`private`):

```mermaid
flowchart TB
  User["User Browser"] -->|"HTTP :3000"| Frontend["frontend (Nginx 1.27 + React 19 SPA)"]
  Frontend -->|"/api/*, /swagger-ui/*, /v3/api-docs, /actuator/health"| Backend["backend (Spring Boot 3.4 / Java 21 :8080)"]
  Backend -->|"JDBC / HikariCP / Hibernate 6"| MySQL[("mysql (MySQL 8.4 :3306)")]
  Backend -->|"Flyway Migrations"| MySQL
```

## Frontend Layer (`frontend/`)

- **Entry & Routing**: `src/main.tsx` mounts `AuthProvider`, `BrowserRouter`, and `Toaster`. `src/App.tsx` defines public routes (`/`, `/login`, `/register`) and protected routes (`/overview`, `/transactions`, `/budgets`, `/analytics`, `/categories`, `/settings`) wrapped in `<Protected>`.
- **Auth & API Client**: `src/lib/api.ts` configures Axios with `VITE_API_URL` (`/api`) and attaches `Authorization: Bearer <token>` from `sessionStorage`. A response interceptor catches `401` responses on protected requests, clears the expired token, and triggers `spendwise:unauthorized` in `src/context/AuthContext.tsx`.
- **Pages & Visualization**:
  - `OverviewPage.tsx` and `AnalyticsPage.tsx` render interactive **Recharts** bar and donut charts backed by real MySQL aggregates.
  - `TransactionsPage.tsx` provides server-filtered queries, sorting, pagination, native `<dialog>` Add/Edit modals, delete confirmation, and authenticated CSV blob downloads.
  - `BudgetsPage.tsx` displays month-scoped budgets with `On track`, `Near limit` (≥ 80%), and `Exceeded` (> 100%) states.
  - `CategoriesPage.tsx` separates Income and Expense categories with color selection and delete conflict handling.
  - `SettingsPage.tsx` supports display name updates, password changes, and sign-out.

## Backend Layer (`backend/`)

- **Security (`com.spendwise.config.SecurityConfig`, `JwtFilter`, `JwtService`)**:
  - Stateless session policy (`SessionCreationPolicy.STATELESS`).
  - Public endpoints: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/actuator/health/**`, `/swagger-ui/**`, `/v3/api-docs/**`.
  - All other `/api/**` endpoints (including `/api/auth/me`) require a valid JWT Bearer token signed with HMAC-SHA (`JWT_SECRET` ≥ 32 bytes).
  - Unauthenticated requests return `401 Unauthorized` JSON via `AuthenticationEntryPoint`.
- **Controllers (`com.spendwise.controller`)**:
  - `AuthController`, `CategoryController`, `TransactionController`, `BudgetController`, `DashboardController`, `ProfileController`.
  - Validate request DTOs (`Requests.java`) with Jakarta Validation (`@Valid`) and resolve the current user from Spring Security's `Authentication.getName()` — never trusting a client-supplied user ID.
- **Services (`com.spendwise.service`)**:
  - `AuthService`: BCrypt password encoding, 16 default category seeding on registration, profile & password updates.
  - `FinanceService`: Enforces category/transaction type consistency, expense-only budgets, referential checks before deleting categories, `BigDecimal` calculations (`RoundingMode.HALF_UP`), 6-month cash flow trends, and category expense breakdown.
- **Persistence (`com.spendwise.repository`, `com.spendwise.entity`)**:
  - Spring Data JPA repositories (`UserRepository`, `CategoryRepository`, `TransactionRepository`, `BudgetRepository`) use `join fetch` and user-scoped queries (`findByIdAndUser`) to prevent N+1 queries and cross-user access.
  - `spring.jpa.open-in-view: false` keeps persistence boundaries cleanly inside `@Transactional` service methods.
  - Flyway owns DDL (`V1__initial_schema.sql`), while Hibernate runs with `ddl-auto: validate`.
- **Error Handling (`GlobalExceptionHandler`)**:
  - Maps `ApiException`, `MethodArgumentNotValidException`, malformed JSON/params, and `DataIntegrityViolationException` to clean `{"message": "..."}` JSON responses without leaking stack traces.
