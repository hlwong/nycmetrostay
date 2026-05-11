# ── Docker Compose ──────────────────────────────────────

up:           ## Start base services (build if needed, no frontend)
	docker compose up --build

up-detach:    ## Start in background
	docker compose up --build -d

up-be:        ## Start base services (build if needed, no frontend)
	docker compose --profile grafana up --build

up-be-detach:    ## Start in background
	docker compose --profile grafana up --build -d

up-fe:        ## Start the Docker frontend overlay
	docker compose -f docker-compose.yml -f docker-compose.frontend.yml up --build frontend

up-all:       ## Start base services plus the Docker frontend overlay
	docker compose -f docker-compose.yml -f docker-compose.frontend.yml up --build -d

down:         ## Stop services (keep data)
	docker compose down

down-fe:      ## Stop and remove the Docker frontend overlay
	docker compose -f docker-compose.yml -f docker-compose.frontend.yml rm -sf frontend

reset:        ## ⚠️ Stop and destroy database volume
	docker compose down -v

rebuild:      ## Force rebuild without cache
	docker compose build --no-cache
	docker compose up -d

# ── Logs & Status ───────────────────────────────────────

log:          ## Follow backend logs
	docker compose logs -f backend

log-fe:       ## Follow frontend logs
	docker compose -f docker-compose.yml -f docker-compose.frontend.yml logs -f frontend

log-all:      ## Follow all logs
	docker compose logs -f

status:       ## Show running containers
	docker compose ps

# ── Testing ─────────────────────────────────────────────

test-be:      ## Backend tests
	cd backend && go test ./...

test-fe:      ## Frontend tests
	cd frontend-v2 && npm test

test: test-be test-fe  ## Run all tests

# ── Formatting ──────────────────────────────────────────

fmt-be:       ## Format Go code
	cd backend && gofmt -w .

fmt-fe:       ## Format TypeScript (Biome)
	cd frontend-v2 && npx biome check --write src/

fmt: fmt-be fmt-fe  ## Format everything

# ── Health & Debug ──────────────────────────────────────

health:       ## Check backend health endpoint
	curl -sf http://localhost:8000/api/healthz && echo

shell:        ## Shell into running backend container
	docker compose exec backend sh

# ── Convenience ─────────────────────────────────────────

pre-commit: fmt test  ## Format + test (run before git commit)

.PHONY: up up-detach up-fe up-all down down-fe reset rebuild log log-fe log-all status \
        test-be test-fe test fmt-be fmt-fe fmt health shell pre-commit help

help:         ## Show all targets with descriptions
	@grep -E '^[a-zA-Z_-]+:.*##' $(MAKEFILE_LIST) | \
	 awk 'BEGIN {FS = ":.*## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'
