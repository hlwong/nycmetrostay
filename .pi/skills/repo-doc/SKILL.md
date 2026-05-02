---
name: repo-doc
description: Generate and maintain modular developer documentation by analyzing the codebase. Creates ARCHITECTURE.md, API.md, DATABASE.md, FRONTEND.md, and SCORING.md in docs/.
---

# Repo Doc

Generate and maintain the generated developer docs for this repository by inspecting the current codebase.

## When to use

Use this skill after meaningful code changes so the generated docs stay in sync with the implementation.

Run it with:

```text
/repo-doc generate
```

## What it generates

This skill upserts the generated docs in `docs/`:

```text
docs/
├── ARCHITECTURE.md   ── system overview, services, package layout, request flow
├── API.md            ── HTTP endpoints extracted from server.go
├── DATABASE.md       ── schema, migrations, tables, relationships
├── FRONTEND.md       ── TypeScript types, key components, frontend data flow
└── SCORING.md        ── scoring weights, bands, and confidence logic
```

These files are generated from code. Do not treat them as hand-authored narrative docs.

## Generation workflow

1. Inspect the current repository state.
2. Extract the relevant facts from the source files.
3. Upsert the generated docs in `docs/`.
4. Keep the output concise, factual, and consistent with the code.

## General rules

- Prefer facts over prose.
- Do not invent abstractions that do not exist in code.
- Keep the output deterministic and easy to diff.
- If a file is generated, avoid manual edits outside the generation flow.
- If narrative architecture notes are needed, put them in `docs/architecture/` instead of expanding the generated docs too far.

## ARCHITECTURE.md

Source inputs:

- `docker-compose.yml` for services
- `backend/internal/app/server.go` for routes
- `backend/internal/` for backend package structure
- `frontend/src/` for frontend entry points and composition

Required contents:

- service list and ports
- backend package map
- frontend entry points
- a Mermaid request/data-flow diagram
- a short map to the richer narrative docs when `docs/architecture/` exists

### Related narrative docs

If `docs/architecture/` is present, include a short pointer section in `ARCHITECTURE.md` that links to:

- `docs/architecture/index.md`
- `docs/architecture/map-stack.md`
- `docs/architecture/map-foundation.md`
- `docs/architecture/map-data-storage.md`
- `docs/architecture/interactive-map-view.md`
- `docs/architecture/map-stack-review-checklist.md`

Keep `ARCHITECTURE.md` as the generated overview; let the narrative docs carry the deeper design discussion.

Prefer Mermaid for architecture diagrams in generated docs so the generated overview matches the narrative architecture docs.

## API.md

Source inputs:

- all `HandleFunc` registrations in `backend/internal/app/server.go`

Required contents:

- HTTP method
- path
- handler name
- resource grouping
- authentication notes, if any

## DATABASE.md

Source inputs:

- `CREATE TABLE` statements in `backend/internal/data/store.go`
- `ALTER TABLE` migrations in `migrate()`

Required contents:

- tables
- columns
- types
- defaults
- relationships
- schema evolution notes

## FRONTEND.md

Source inputs:

- TypeScript interfaces in `frontend/src/types.ts`
- major components in `frontend/src/App.tsx`
- formatter / helper utilities in `frontend/src/workbench.ts`

Required contents:

- key types
- key components
- data flow from API to state to render
- utility/formatter summaries

## SCORING.md

Source inputs:

- scoring bands and weights in `backend/internal/scoring/scoring.go`

Required contents:

- scoring categories
- point allocation
- confidence logic
- review adjustment rules
- provider checks and fallbacks

## Quality bar

The generated docs should be:

- accurate to the current code
- compact but useful
- consistent in structure across runs
- easy to skim and easy to regenerate

## Important notes

- These docs are generated from code, not hand-written.
- Run this skill after significant code changes.
- Do not manually edit the generated docs if you expect them to be regenerated later.
- Use `docs/architecture/` for longer narrative and decision docs.
