## Why

The README's Docker Compose setup section is a bare-bones 4-step list with no prerequisites, no expected output, no troubleshooting, and no explanation of networking or data lifecycle. New contributors (or yourself on a fresh machine) have no way to know what success looks like or what to do when something fails.

## What Changes

- **Expand README setup section** — add prerequisites, step-by-step setup with expected terminal output, networking diagrams, database lifecycle, and a troubleshooting table
- **Add `Makefile`** — ergonomic command aliases for common Docker, test, format, and health-check operations
- **Add `.dockerignore` files** — prevent `data/` and `node_modules/` from bloating Docker images

## Capabilities

### New Capabilities

- `local-setup-docs`: Comprehensive setup documentation covering Docker Compose and local development modes, with prerequisites, expected output at each step, networking diagrams, database lifecycle, and troubleshooting

### Modified Capabilities

None — this is documentation and tooling only, no spec-level behavior changes.

## Impact

- `README.md` — expanded setup section (docs only, no code changes)
- `Makefile` — new file with ergonomic targets
- `backend/.dockerignore` — new file to exclude `data/`
- `frontend-v2/.dockerignore` — new file to exclude `node_modules/`
