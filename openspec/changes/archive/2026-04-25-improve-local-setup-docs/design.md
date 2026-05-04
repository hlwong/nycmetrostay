## Context

The project has two service layers (Go backend, React/Vite frontend-v2) that can run either in Docker Compose containers or natively on the host. The README currently documents both modes but with minimal detail — no prerequisites, no expected output, no troubleshooting, no explanation of how networking differs between modes, and no guidance on when to use which mode.

## Goals / Non-Goals

**Goals:**
- A newcomer can set up the project on a fresh Mac in under 10 minutes with zero guesswork
- Every setup step shows expected terminal output so the user knows what "done" looks like
- Common failure modes have documented fixes in a troubleshooting table
- The Makefile reduces repetitive command typing to `make up` / `make test` / `make fmt`
- Docker images are lean (no `data/` or `node_modules/` baked in)

**Non-Goals:**
- CI/CD pipeline setup
- Production deployment documentation
- Windows support (project is macOS-only)
- Hot reload in Docker mode (Vite in container doesn't support volume-based HMR cleanly)

## Decisions

**Makefile over npm scripts or shell functions**
- npm scripts: already used by frontend-v2, but orchestrating Docker + Go from npm is semantically wrong
- Shell functions: invisible to contributors, not in the repo
- Makefile: visible in repo, universal on macOS, `make help` self-documents, tab-completion works

**Single expanded README over docs/ directory**
- Project is small enough that one well-structured README is easier to find than scattered docs/
- If this grows beyond ~300 lines, we can split later

**`.dockerignore` for both services**
- Backend Dockerfile `COPY . .` currently copies `data/` (SQLite DB) into the image — wasteful and masks issues
- Frontend-v2 copies `node_modules/` even though `npm install` runs in the container — wastes cache layers

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| README gets stale as commands change | Makefile is the source of truth; README references `make` targets |
| `.dockerignore` breaks existing builds | Tested during implementation — existing builds should be unaffected (excluded dirs aren't needed in image) |
| Makefile targets drift from actual commands | Keep targets simple 1:1 wrappers; `make help` makes auditing easy |
