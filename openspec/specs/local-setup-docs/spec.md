# local-setup-docs Specification

## Purpose

TBD - created by archiving change improve-local-setup-docs. Update Purpose after archive.

## Requirements

### Requirement: Prerequisites are documented before setup steps

The README SHALL list all required tools and minimum versions before any setup instructions, with separate lists for Docker mode vs. local dev mode.

#### Scenario: Docker mode prerequisites

- **WHEN** a reader scans the Docker Compose setup section
- **THEN** they see Docker Desktop (or compatible) with Compose plugin v2+ listed as required

#### Scenario: Local dev mode prerequisites

- **WHEN** a reader scans the local development section
- **THEN** they see Go 1.26+ and Node.js 25+ listed as required, matching the Dockerfile versions

### Requirement: Each setup step includes expected output

The README SHALL show representative terminal output after each setup step so the user can verify success.

#### Scenario: Docker compose up output

- **WHEN** the reader follows the `docker compose up --build` step
- **THEN** they see example output showing container creation, backend "listening on :8000", and frontend-v2 Vite "ready" message

#### Scenario: Health check verification

- **WHEN** the reader runs the health check curl command
- **THEN** they see the expected `{"status":"ok"}` response shown as example output

### Requirement: Networking differences between modes are explained

The README SHALL include a diagram or clear explanation of how frontend-v2-to-backend communication differs between Docker and local modes.

#### Scenario: Docker networking explanation

- **WHEN** a reader wants to understand how services communicate in Docker
- **THEN** they see that `VITE_BACKEND_TARGET=http://backend:8000` uses Docker internal DNS

#### Scenario: Local networking explanation

- **WHEN** a reader wants to understand how services communicate locally
- **THEN** they see that Vite's proxy config forwards `/api` to `localhost:8000`

### Requirement: Database lifecycle is documented

The README SHALL explain where the SQLite database lives, how it's initialized, and how to reset it in both Docker and local modes.

#### Scenario: First boot initialization

- **WHEN** the backend starts for the first time
- **THEN** documentation explains that schema is created and default preferences are seeded automatically

#### Scenario: Resetting the database in Docker

- **WHEN** a reader wants to reset the database
- **THEN** they see `docker compose down -v` with a warning that it destroys the volume

### Requirement: Troubleshooting table covers common failure modes

The README SHALL include a troubleshooting section with at least the following failure modes: port conflicts, missing API keys, container build failures, and CORS errors.

#### Scenario: Port conflict troubleshooting

- **WHEN** the reader encounters a port already in use error
- **THEN** they see commands to identify and resolve the conflict (`lsof -i :8000`)

#### Scenario: Missing API key troubleshooting

- **WHEN** the reader sees that external features are unavailable
- **THEN** they see which features require which keys and what fallbacks exist

### Requirement: Makefile provides ergonomic command aliases

A Makefile SHALL exist at the project root with targets for common operations: `up`, `down`, `reset`, `rebuild`, `log`, `status`, `test`, `fmt`, `health`, `shell`, and `help`.

#### Scenario: Makefile help target

- **WHEN** a reader runs `make help`
- **THEN** they see all available targets with one-line descriptions

#### Scenario: Combined test target

- **WHEN** a reader runs `make test`
- **THEN** both backend (`go test ./...`) and frontend-v2 (`npm test`) tests run sequentially

### Requirement: .dockerignore files prevent unnecessary build context

Both `backend/.dockerignore` and `frontend-v2/.dockerignore` SHALL exist to exclude directories that shouldn't be included in Docker build context.

#### Scenario: Backend excludes data directory

- **WHEN** the backend Docker image is built
- **THEN** the `data/` directory is not included in the build context

#### Scenario: Frontend-v2 excludes node_modules

- **WHEN** the frontend-v2 Docker image is built
- **THEN** the `node_modules/` directory is not included in the build context
