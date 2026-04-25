# ── Docker Compose ──────────────────────────────────────

up:           ## Start all services (build if needed)
	docker compose up --build

up-detach:    ## Start in background
	docker compose up --build -d

down:         ## Stop services (keep data)
	docker compose down

reset:        ## ⚠️ Stop and destroy database volume
	docker compose down -v

rebuild:      ## Force rebuild without cache
	docker compose build --no-cache
	docker compose up -d

# ── Logs & Status ───────────────────────────────────────

log:          ## Follow backend logs
	docker compose logs -f backend

log-fe:       ## Follow frontend logs
	docker compose logs -f frontend

log-all:      ## Follow all logs
	docker compose logs -f

status:       ## Show running containers
	docker compose ps

# ── Testing ─────────────────────────────────────────────

test-be:      ## Backend tests
	cd backend && go test ./...

test-fe:      ## Frontend tests
	cd frontend && npm test

test: test-be test-fe  ## Run all tests

# ── Formatting ──────────────────────────────────────────

fmt-be:       ## Format Go code
	cd backend && gofmt -w .

fmt-fe:       ## Format TypeScript (Prettier)
	cd frontend && npx prettier --write src/

fmt: fmt-be fmt-fe  ## Format everything

# ── Health & Debug ──────────────────────────────────────

health:       ## Check backend health endpoint
	curl -sf http://localhost:8000/api/healthz && echo

shell:        ## Shell into running backend container
	docker compose exec backend sh

# ── Convenience ─────────────────────────────────────────

pre-commit: fmt test  ## Format + test (run before git commit)

.PHONY: up up-detach down reset rebuild log log-fe log-all status \
        test-be test-fe test fmt-be fmt-fe fmt health shell pre-commit help

help:         ## Show all targets with descriptions
	@grep -E '^[a-zA-Z_-]+:.*##' $(MAKEFILE_LIST) | \
	 awk 'BEGIN {FS = ":.*## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'
