# SpendWise — Placement Interview & Technical Walkthrough

## Three-Minute Project Explanation (Spring Boot Evaluation)

> “SpendWise is a full-stack personal finance management system built with React, TypeScript, Spring Boot 3.4 on Java 21, and MySQL 8.4, packaged with Docker Compose and Nginx.
>
> When a user registers via `AuthController`, `AuthService` normalizes their email, hashes their password using `BCryptPasswordEncoder`, persists the `User` entity, and seeds 16 default income and expense categories. Login issues a stateless HMAC-SHA JWT via `JwtService`, which `JwtFilter` validates on every protected request before populating Spring Security’s `SecurityContextHolder`.
>
> All financial workflows follow a strict Controller → Service → Repository → Entity architecture. Controllers (`TransactionController`, `BudgetController`, `CategoryController`, `DashboardController`, `ProfileController`) accept Jakarta-validated request records from `Requests.java` and return clean response DTOs from `Responses.java`, never exposing JPA entities directly.
>
> Inside `FinanceService`, every query and mutation derives the owner from the authenticated user—for example using `findByIdAndUser` in repositories—so one user can never read, modify, or delete another user’s records. All monetary fields are stored as MySQL `DECIMAL(15,2)` and processed with Java `BigDecimal` to avoid floating-point rounding bugs. The dashboard and analytics endpoints compute monthly income, expenses, savings rate, 6-month trends, and category breakdowns directly from persisted transactions, while `Budgets` calculate real-time spent, remaining, and percentage utilization.
>
> Flyway manages the relational schema (`V1__initial_schema.sql`) with foreign keys and unique constraints, while Hibernate validates the mapping at startup with `ddl-auto: validate`. Finally, Docker Compose orchestrates Nginx + React on port 3000, Spring Boot on internal port 8080, and MySQL 8.4 on internal port 3306 with health checks and persistent volumes.”

## Layer-by-Layer Codebase Mapping

- **Entities (`com.spendwise.entity`)**: `User`, `Category`, `Transaction`, `Budget` map directly to MySQL tables with `@ManyToOne(fetch = FetchType.LAZY)` and `BigDecimal` precision `(15, 2)`.
- **DTOs (`com.spendwise.dto`)**: Immutable Java `record` types in `Requests` and `Responses` separate API contracts and Bean Validation (`@NotBlank`, `@DecimalMin("0.01")`, `@Email`) from database entities.
- **Repositories (`com.spendwise.repository`)**: `UserRepository`, `CategoryRepository`, `TransactionRepository`, `BudgetRepository` extend `JpaRepository` with parameterized JPQL queries (`join fetch` to avoid `LazyInitializationException` with `open-in-view: false`).
- **Services (`com.spendwise.service`)**: `AuthService` and `FinanceService` enforce business invariants (category/transaction type match, expense-only budgets, referential checks before deletion) inside `@Transactional` boundaries.
- **Controllers (`com.spendwise.controller`)**: Expose REST endpoints under `/api/*`, plus safe RFC-4180 CSV export in `TransactionController` with spreadsheet formula neutralization.
- **Security & Exceptions**: `SecurityConfig`, `JwtFilter`, `JwtService`, and `GlobalExceptionHandler` enforce stateless JWT auth and uniform JSON error responses.
