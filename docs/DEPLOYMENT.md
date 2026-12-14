# SpendWise Deployment Guide

## Prerequisites

- Docker Engine & Docker Compose v2 (`docker compose version`)
- Apple Silicon (`linux/arm64`) or x86_64 (`linux/amd64`) host

## Local Docker Deployment

1. Copy `.env.example` to `.env` and replace all placeholder passwords and `JWT_SECRET` (minimum 32 characters):

```bash
cp .env.example .env
```

2. Build and start all three services (`mysql`, `backend`, `frontend`):

```bash
docker compose up --build -d
```

> **Note**: If your local BuildKit environment encounters an `auth.docker.io` TLS certificate error when fetching metadata, pull the base images first (`docker pull node:22-alpine maven:3.9.9-eclipse-temurin-21-alpine eclipse-temurin:21-jre-alpine mysql:8.4`) and run:
> `DOCKER_BUILDKIT=0 COMPOSE_DOCKER_CLI_BUILD=0 docker compose up --build -d`

3. Verify container health:

```bash
docker compose ps
```

All three containers (`spendwise-mysql-1`, `spendwise-backend-1`, `spendwise-frontend-1`) report `healthy`.

4. Open the running services:
   - Frontend: `http://localhost:3000`
   - Swagger UI: `http://localhost:3000/swagger-ui/index.html`
   - Actuator Health: `http://localhost:3000/actuator/health`

## Persistence & Lifecycle Commands

- **Restart containers (preserves MySQL data)**: `docker compose restart`
- **Stop containers (preserves MySQL data)**: `docker compose down`
- **Inspect logs**: `docker compose logs -f backend`

MySQL 8.4 is attached only to the internal `private` Docker bridge network (`3306/tcp` is not published to the host) and stores data in the named Docker volume `mysql_data`.

## Multi-Platform Docker Hub Publishing & Production Compose

### Publish through GitHub Actions

Set the repository variable `DOCKERHUB_USERNAME` and repository secret `DOCKERHUB_TOKEN` with write access to both image repositories. In **Actions → SpendWise CI → Run workflow**, select `main`. Only this manual run on `main` publishes images. After the test and build jobs pass, the workflow pushes multi-platform manifests (`linux/amd64` and `linux/arm64`) tagged `:1.0.0`, `:latest`, and `:${GITHUB_SHA}`, then pulls and verifies all three services with `docker-compose.prod.yml`.

Verified published images:
- Frontend: `https://hub.docker.com/r/dharsan6/spendwise-frontend` (`1.0.0`, `latest` — `linux/amd64`, `linux/arm64`)
- Backend: `https://hub.docker.com/r/dharsan6/spendwise-backend` (`1.0.0`, `latest` — `linux/amd64`, `linux/arm64`)

### Publish from your computer

When authenticated to Docker Hub (`docker login`), build and push multi-architecture images (`linux/arm64` and `linux/amd64`) using Buildx:

```bash
export DOCKERHUB_USERNAME=<your-dockerhub-username>

docker buildx build --platform linux/amd64,linux/arm64 \
  -t "$DOCKERHUB_USERNAME/spendwise-backend:1.0.0" \
  -t "$DOCKERHUB_USERNAME/spendwise-backend:latest" \
  --push ./backend

docker buildx build --platform linux/amd64,linux/arm64 \
  -t "$DOCKERHUB_USERNAME/spendwise-frontend:1.0.0" \
  -t "$DOCKERHUB_USERNAME/spendwise-frontend:latest" \
  --push ./frontend
```

Then deploy using `docker-compose.prod.yml` (with `.env` configured including `DOCKERHUB_USERNAME`):

```bash
docker compose -f docker-compose.prod.yml up -d
```

## Public Cloud Deployment (Vercel + Railway)

- **Frontend (Vercel)**: Deployed from `frontend/` using [frontend/vercel.json](../frontend/vercel.json) with `/api/*`, `/swagger-ui/*`, `/v3/api-docs*` reverse-proxy rewrites and SPA fallback (`/*` → `/index.html`).
  - Live URL: `https://spendwise-seven-pink.vercel.app`
- **Backend & Database (Railway)**: Deployed `dharsan6/spendwise-backend:1.0.0` (`spendwise-backend`) connected over Railway private networking to persistent managed `MySQL` (`mysql-volume`, Flyway v1 applied).
  - Live Backend URL: `https://spendwise-backend-production-da2ee07e.up.railway.app`
  - Environment variables configured in Railway: `DB_URL`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ORIGIN`, `PORT`, `SERVER_PORT`.
