# SpendWise — Personal Finance Management System

SpendWise is a full-stack personal finance management system built with **React 19 + TypeScript + Vite**, **Spring Boot 3.4 (Java 21)**, and **MySQL 8.4**, containerized with **Docker Compose** and **Nginx**. Every rupee is tracked with `BigDecimal` precision and strictly scoped to its authenticated owner via stateless JWT authentication.

---

## Problem Statement

Personal spending records are often scattered across bank messages, spreadsheets, and notes, making it difficult to track monthly cash flow, catch overspending early, or keep income and expense categories organized. SpendWise consolidates transaction logging, custom categories, monthly category budgets, and interactive analytics into one secure, responsive web workspace.

---

## Core Features

- **Authentication & Account Security**: User registration with automatic seeding of 16 default categories, BCrypt password hashing, stateless JWT Bearer authentication (`HS512`), protected routes, automatic 401 session-expiration handling, profile editing, and password updates.
- **Transactions Management**: Full CRUD for income and expense transactions, real-time search, filtering by type/category/date range, sorting (date and amount), client-side pagination, and authenticated RFC-4180 CSV export with formula-injection neutralization.
- **Category Organization**: Grouped Income & Expense categories, custom category creation/editing with color palette selection, and referential integrity protection preventing deletion of categories used by transactions or budgets.
- **Monthly Budgets & Alerts**: Month/year budget planning for expense categories, server-computed `BigDecimal` utilization, remaining/over-budget calculation, and **Near limit (≥ 80%)** / **Exceeded (> 100%)** visual alerts.
- **Dashboard & Analytics**: Real-time KPI summary (all-time balance, monthly income, monthly expenses, savings rate), 6-month income vs. expense Recharts bar charts, expense category donut breakdown, and top spending insights.
- **Containerized Deployment**: Three-service Docker Compose stack (`frontend` Nginx, `backend` Spring Boot, `mysql` 8.4) on a private bridge network with Flyway schema migrations and persistent MySQL volumes.

---

## Application Screenshots

| Landing Page | Dashboard Overview |
| --- | --- |
| ![Landing Page](docs/screenshots/01-landing.png) | ![Dashboard Overview](docs/screenshots/07-overview.png) |

| Transactions | Budgets & Alerts |
| --- | --- |
| ![Transactions](docs/screenshots/04-transactions.png) | ![Budgets](docs/screenshots/05-budgets.png) |

| Analytics (Recharts) | Settings & Security |
| --- | --- |
| ![Analytics](docs/screenshots/06-analytics.png) | ![Settings](docs/screenshots/08-settings.png) |

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS, Recharts, Framer Motion, Lucide Icons, Sonner, Axios |
| Backend | Java 21, Spring Boot 3.4.3, Spring Security, JJWT 0.12.6, Spring Data JPA, Hibernate 6, Jakarta Validation |
| Database & Migrations | MySQL 8.4, Flyway (`flyway-core`, `flyway-mysql`), `DECIMAL(15,2)` / `BigDecimal` |
| API & Observability | Springdoc OpenAPI / Swagger UI (`2.8.5`), Spring Boot Actuator |
| DevOps & Deployment | Docker, Docker Compose, Nginx 1.27 Alpine, GitHub Actions CI |

---

## System Architecture

```mermaid
flowchart LR
  Browser["Browser (React + Vite SPA)"] -->|"HTTP :3000"| Nginx["Nginx Reverse Proxy (:80)"]
  Nginx -->|"Static SPA assets"| Browser
  Nginx -->|"/api/*, /swagger-ui/*, /v3/api-docs"| API["Spring Boot 3.4 API (:8080)"]
  API -->|"Spring Data JPA / Hibernate (validate)"| MySQL[("MySQL 8.4 (:3306)")]
  API -->|"Schema Migrations"| Flyway["Flyway V1__initial_schema.sql"]
```

For deeper architectural details, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Database ER Diagram

```mermaid
erDiagram
  users ||--o{ categories : owns
  users ||--o{ transactions : owns
  users ||--o{ budgets : owns
  categories ||--o{ transactions : categorizes
  categories ||--o{ budgets : limits

  users {
    bigint id PK
    varchar name
    varchar email UK
    varchar password_hash
    timestamp created_at
    timestamp updated_at
  }
  categories {
    bigint id PK
    bigint user_id FK
    varchar name
    varchar type
    varchar icon
    varchar color
    timestamp created_at
  }
  transactions {
    bigint id PK
    bigint user_id FK
    bigint category_id FK
    decimal amount
    varchar type
    varchar description
    date transaction_date
    timestamp created_at
    timestamp updated_at
  }
  budgets {
    bigint id PK
    bigint user_id FK
    bigint category_id FK
    decimal limit_amount
    int month
    int year
    timestamp created_at
    timestamp updated_at
  }
```

For constraints, indexes, and placement SQL evaluation queries, see [docs/DATABASE.md](docs/DATABASE.md).

---

## Quick Start (Docker Compose)

1. Copy the environment template and set strong local credentials:

```bash
cp .env.example .env
```

2. Build and launch all three services (`mysql`, `backend`, `frontend`):

```bash
docker compose up --build -d
```

3. Verify all containers are healthy:

```bash
docker compose ps
```

4. Access the application:
   - **Web App**: [http://localhost:3000](http://localhost:3000)
   - **Swagger UI**: [http://localhost:3000/swagger-ui/index.html](http://localhost:3000/swagger-ui/index.html)
   - **Health Check**: [http://localhost:3000/actuator/health](http://localhost:3000/actuator/health)

To restart or stop without deleting the MySQL volume:

```bash
docker compose restart
docker compose down
```

---

## Environment Configuration

| Variable | Purpose | Default (`docker-compose.yml`) |
| --- | --- | --- |
| `MYSQL_DATABASE` | MySQL schema name | `spendwise` |
| `MYSQL_USER` | Application DB username | `spendwise` |
| `MYSQL_PASSWORD` | Application DB password | Required in `.env` |
| `MYSQL_ROOT_PASSWORD` | MySQL root password | Required in `.env` |
| `JWT_SECRET` | HMAC-SHA signing secret (≥ 32 bytes) | Required in `.env` |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:3000` |
| `VITE_API_URL` | Frontend API base path | `/api` |
| `DOCKERHUB_USERNAME` | Docker Hub namespace for prod compose | Required for `docker-compose.prod.yml` |
| `IMAGE_TAG` | Production image tag | `1.0.0` |

---

## Testing Instructions

### Backend (JUnit 5 + Mockito + Spring MockMvc)

```bash
cd backend
mvn test
```

### Frontend (ESLint + TypeScript + Vite Build)

```bash
cd frontend
npm ci
npm run lint
npm run build
```

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for verified test execution counts and end-to-end API/browser results.

---

## Live Public & Local Deployments

- **Public Web App (Vercel)**: [https://spendwise-seven-pink.vercel.app](https://spendwise-seven-pink.vercel.app)
- **Public Backend API (Railway)**: [https://spendwise-backend-production-da2ee07e.up.railway.app](https://spendwise-backend-production-da2ee07e.up.railway.app)
- **Public Swagger UI**: [https://spendwise-seven-pink.vercel.app/swagger-ui/index.html](https://spendwise-seven-pink.vercel.app/swagger-ui/index.html)
- **Local Docker Web App**: [http://localhost:3000](http://localhost:3000)

## Repository, Docker Hub & CI

- **GitHub Repository**: [https://github.com/Dharsan6/SpendWise](https://github.com/Dharsan6/SpendWise)
- **GitHub Actions CI**: [https://github.com/Dharsan6/SpendWise/actions/runs/49146860295](https://github.com/Dharsan6/SpendWise/actions/runs/49146860295) (all jobs passed: Backend Build & Test, Frontend Lint/Build, Docker Build Verification, and Multi-Platform Docker Hub Publish + Production Stack Check)
- **Docker Hub Frontend Image**: [https://hub.docker.com/r/dharsan6/spendwise-frontend](https://hub.docker.com/r/dharsan6/spendwise-frontend) (`1.0.0`, `latest`, `linux/amd64` + `linux/arm64`)
- **Docker Hub Backend Image**: [https://hub.docker.com/r/dharsan6/spendwise-backend](https://hub.docker.com/r/dharsan6/spendwise-backend) (`1.0.0`, `latest`, `linux/amd64` + `linux/arm64`)

### Pull & Run Published Production Images

```bash
docker pull dharsan6/spendwise-frontend:1.0.0
docker pull dharsan6/spendwise-backend:1.0.0

# Configure .env with strong MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, and JWT_SECRET, then:
docker compose -f docker-compose.prod.yml up -d
```

---

## Documentation Index

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Database Schema & SQL Queries](docs/DATABASE.md)
- [REST API Reference](docs/API.md)
- [Deployment & Docker Guide](docs/DEPLOYMENT.md)
- [Placement Interview Explanation](docs/PROJECT_EXPLANATION.md)
- [Verification & Test Report](docs/TEST_REPORT.md)

---

## Troubleshooting

- **Backend waits for MySQL on first startup**: MySQL 8.4 initializes the volume on first boot (~15–25s). `backend` waits via `depends_on: mysql: condition: service_healthy`.
- **Docker Buildx TLS metadata error on local builds**: If BuildKit cannot reach `auth.docker.io` due to network/proxy TLS constraints, pull base images first (`docker pull node:22-alpine maven:3.9.9-eclipse-temurin-21-alpine eclipse-temurin:21-jre-alpine`) and run `DOCKER_BUILDKIT=0 COMPOSE_DOCKER_CLI_BUILD=0 docker compose up --build -d`.
- **Port 3000 conflict**: Set `FRONTEND_PORT` or adjust the host port mapping in `docker-compose.yml` and update `CORS_ORIGIN`.

---

## License

MIT
