# SpendWise Database Design

## Overview

SpendWise uses **MySQL 8.4** with schema evolution managed exclusively by **Flyway** (`backend/src/main/resources/db/migration/V1__initial_schema.sql`). Hibernate runs in `ddl-auto: validate` mode so any mismatch between JPA entities and SQL tables fails fast at startup.

All monetary columns (`transactions.amount`, `budgets.limit_amount`) use `DECIMAL(15, 2)` paired with Java `BigDecimal`.

## Entity-Relationship Diagram

```mermaid
erDiagram
  users ||--o{ categories : "owns (ON DELETE CASCADE)"
  users ||--o{ transactions : "owns (ON DELETE CASCADE)"
  users ||--o{ budgets : "owns (ON DELETE CASCADE)"
  categories ||--o{ transactions : "categorizes (ON DELETE RESTRICT)"
  categories ||--o{ budgets : "limits (ON DELETE RESTRICT)"

  users {
    bigint id PK
    varchar(100) name
    varchar(190) email UK
    varchar(255) password_hash
    timestamp created_at
    timestamp updated_at
  }
  categories {
    bigint id PK
    bigint user_id FK
    varchar(80) name
    varchar(10) type
    varchar(50) icon
    varchar(10) color
    timestamp created_at
  }
  transactions {
    bigint id PK
    bigint user_id FK
    bigint category_id FK
    decimal(15_2) amount
    varchar(10) type
    varchar(300) description
    date transaction_date
    timestamp created_at
    timestamp updated_at
  }
  budgets {
    bigint id PK
    bigint user_id FK
    bigint category_id FK
    decimal(15_2) limit_amount
    int month
    int year
    timestamp created_at
    timestamp updated_at
  }
```

## Constraints & Indexes

| Table | Primary Key | Unique Constraints | Foreign Keys | Indexes |
| --- | --- | --- | --- | --- |
| `users` | `id` | `email` | — | `email` (unique) |
| `categories` | `id` | `uq_category(user_id, name, type)` | `fk_category_user` → `users(id) ON DELETE CASCADE` | `idx_category_user(user_id)` |
| `transactions` | `id` | — | `fk_transaction_user` → `users(id) ON DELETE CASCADE`<br>`fk_transaction_category` → `categories(id) ON DELETE RESTRICT` | `idx_transaction_user_date(user_id, transaction_date)`<br>`idx_transaction_category(category_id)` |
| `budgets` | `id` | `uq_budget(user_id, category_id, month, year)` | `fk_budget_user` → `users(id) ON DELETE CASCADE`<br>`fk_budget_category` → `categories(id) ON DELETE RESTRICT` | `idx_budget_user_month(user_id, year, month)` |

## Useful SQL Queries for Placement Evaluation

### 1. Monthly Income vs. Expense Summary for a User

```sql
SELECT
  type,
  SUM(amount) AS total_amount,
  COUNT(*) AS tx_count
FROM transactions
WHERE user_id = 1
  AND transaction_date BETWEEN '2026-12-01' AND '2026-12-31'
GROUP BY type;
```

### 2. Expense Category Breakdown

```sql
SELECT
  c.name AS category,
  SUM(t.amount) AS total_spent
FROM transactions t
JOIN categories c ON c.id = t.category_id
WHERE t.user_id = 1
  AND t.type = 'EXPENSE'
  AND t.transaction_date BETWEEN '2026-12-01' AND '2026-12-31'
GROUP BY c.id, c.name
ORDER BY total_spent DESC;
```

### 3. Budget Utilization & Overspend Check

```sql
SELECT
  c.name AS category,
  b.limit_amount,
  COALESCE(SUM(t.amount), 0.00) AS spent,
  b.limit_amount - COALESCE(SUM(t.amount), 0.00) AS remaining,
  ROUND((COALESCE(SUM(t.amount), 0.00) * 100) / b.limit_amount, 2) AS utilization_pct
FROM budgets b
JOIN categories c ON c.id = b.category_id
LEFT JOIN transactions t
  ON t.category_id = b.category_id
  AND t.user_id = b.user_id
  AND t.type = 'EXPENSE'
  AND YEAR(t.transaction_date) = b.year
  AND MONTH(t.transaction_date) = b.month
WHERE b.user_id = 1
  AND b.month = 12
  AND b.year = 2026
GROUP BY b.id, c.name, b.limit_amount;
```
