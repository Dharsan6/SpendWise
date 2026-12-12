# SpendWise REST API Reference

Base URL (via Nginx proxy): `http://localhost:3000/api`  
Interactive Swagger UI: `http://localhost:3000/swagger-ui/index.html`  
OpenAPI JSON Spec: `http://localhost:3000/v3/api-docs`

All protected endpoints require header:

```http
Authorization: Bearer <jwt_token>
```

## Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register user, seed 16 default categories, return JWT + user |
| `POST` | `/api/auth/login` | Public | Authenticate credentials, return JWT + user |
| `POST` | `/api/auth/logout` | Public | Stateless logout acknowledgment |
| `GET` | `/api/auth/me` | Required | Return current authenticated user (`401` if unauthenticated) |

## Profile (`/api/profile`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/profile` | Required | Get current user profile |
| `PUT` | `/api/profile` | Required | Update display name |
| `PUT` | `/api/profile/password` | Required | Change password (verifies `currentPassword`) |

## Categories (`/api/categories`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | Required | List user's categories ordered by type and name |
| `POST` | `/api/categories` | Required | Create custom category (`name`, `type`, `icon`, `color`) |
| `PUT` | `/api/categories/{id}` | Required | Update category owned by current user |
| `DELETE` | `/api/categories/{id}` | Required | Delete unused category (`409 Conflict` if referenced) |

## Transactions (`/api/transactions`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/transactions` | Required | Filter by `type`, `categoryId`, `from`, `to`, `q`, and `sort` (`date_desc`, `date_asc`, `amount_desc`, `amount_asc`) |
| `POST` | `/api/transactions` | Required | Create income/expense transaction (type must match category type) |
| `PUT` | `/api/transactions/{id}` | Required | Update transaction owned by current user |
| `DELETE` | `/api/transactions/{id}` | Required | Delete transaction owned by current user |
| `GET` | `/api/transactions/export` | Required | Download filtered/all transactions as formula-safe CSV |

## Budgets (`/api/budgets`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/budgets` | Required | List monthly budgets (`month`, `year` query params) with `spent`, `remaining`, `percent` |
| `POST` | `/api/budgets` | Required | Create monthly budget for an `EXPENSE` category |
| `PUT` | `/api/budgets/{id}` | Required | Update budget limit/category/month (`409` on duplicate) |
| `DELETE` | `/api/budgets/{id}` | Required | Delete budget owned by current user |

## Dashboard & Analytics

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/summary` | Required | All-time balance, monthly income/expense/savingsRate, recentTransactions, budgets, 6-month `monthlyTrends`, `categoryBreakdown` |
| `GET` | `/api/analytics/income-expense` | Required | Monthly income/expense analytics summary (`month`, `year` query params) |

## Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/actuator/health` | Public | Spring Boot Actuator health & liveness/readiness probes |
