## 1. Create .dockerignore files

- [x] 1.1 Create `backend/.dockerignore` excluding `data/`
- [x] 1.2 Create `frontend-v2/.dockerignore` excluding `node_modules/`
- [x] 1.3 Verify Docker builds still succeed with ignores in place

## 2. Create Makefile

- [x] 2.1 Add Docker Compose targets: `up`, `up-detach`, `down`, `reset`, `rebuild`
- [x] 2.2 Add log/status targets: `log`, `log-fe`, `log-all`, `status`
- [x] 2.3 Add test targets: `test-be`, `test-fe`, `test`
- [x] 2.4 Add format targets: `fmt-be`, `fmt-fe`, `fmt`
- [x] 2.5 Add convenience targets: `health`, `shell`, `help`, `pre-commit`
- [x] 2.6 Add `.PHONY` declarations for all targets
- [x] 2.7 Verify `make help` displays all targets with descriptions

## 3. Expand README setup section

- [x] 3.1 Add Prerequisites section with version requirements (Docker, Go, Node)
- [x] 3.2 Expand Docker Compose setup with expected terminal output at each step
- [x] 3.3 Add networking diagram showing Docker vs local communication
- [x] 3.4 Add database lifecycle section (init, persist, reset)
- [x] 3.5 Add troubleshooting table (ports, keys, builds, CORS)
- [x] 3.6 Add development workflow section (when to use Docker vs local)
- [x] 3.7 Update existing sections to reference `make` targets where applicable
