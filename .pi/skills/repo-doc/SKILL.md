# Repo Doc

Generate and maintain modular developer documentation by analyzing the codebase.

---

name: repo-doc
description: Generate and maintain modular developer documentation by analyzing
  the codebase. Creates ARCHITECTURE.md, API.md, DATABASE.md, FRONTEND.md, and
  SCORING.md in docs/.

---

## Usage

Run this skill to regenerate all docs from current code:

```text
/repo-doc generate
```

## What It Does

Scans the codebase and generates/upserts the following files:

```text
docs/
├── ARCHITECTURE.md   ── System overview, component diagram, data flow
├── API.md            ── Endpoints extracted from server.go
├── DATABASE.md       ── Schema extracted from store.go migrations
├── FRONTEND.md       ── Types and data flow from types.ts, components from App.tsx
└── SCORING.md        ── Algorithm, weights, confidence logic from scoring.go
```

## Generation Rules

### ARCHITECTURE.md

- Extract service list from docker-compose.yml
- Extract HTTP routes from backend/internal/app/server.go
- Summarize backend package structure from backend/internal/
- Describe frontend entry points from frontend/src/
- Draw ASCII diagram of request flow

### API.md

- Parse all HandleFunc calls from server.go
- Extract method, path, handler name
- Group by resource (apartments, preferences)
- Note authentication requirements (if any)

### DATABASE.md

- Parse CREATE TABLE statements from store.go migrate()
- List tables, columns, types, defaults
- Note ALTER TABLE migrations (schema evolution)
- Document relationships between tables

### FRONTEND.md

- Extract TypeScript interfaces from types.ts
- List key components from App.tsx
- Document data flow (API → state → render)
- List formatter utilities from workbench.ts

### SCORING.md

- Extract scoring bands from scoring.go (commuteBand, subwayBand, etc.)
- Document point allocation per category
- Explain confidence levels and Provider checking
- List review adjustment weights

## Important Notes

- These docs are GENERATED from code, not hand-written
- Run this skill after significant code changes to keep docs current
- Do NOT edit these files manually — changes will be overwritten
- For narrative/decision docs, use MEMORY.md or OpenSpec artifacts instead
