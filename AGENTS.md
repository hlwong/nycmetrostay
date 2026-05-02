# AGENTS.md

## Commit Message Convention

Use [Conventional Commits](https://www.conventionalcommits.org/) format:

```
<type>(<scope>): <description>

[optional body]
```

**Types:**

- `feat` — new feature or capability
- `fix` — bug fix or spec compliance correction
- `refactor` — code restructuring without behavior change
- `chore` — tooling, config, docs
- `test` — adding or updating tests

**Rules:**

- Lowercase description (no period at end)
- Imperative mood: "add sorting dropdown" not "added"
- One logical change per commit
- Scope is the area affected (e.g., frontend, backend, scoring)
- Group related changes into a single commit; split unrelated ones

**Examples:**

```
fix(frontend): clamp review adjustment to [-20, +20]
fix(backend): handle zero ratings with non-zero review_adjustment column in scanApartment
type(frontend): add POI scoring and display timestamp fields to Apartment interface
fix(frontend): use 0 instead of null for typed number fields in createBlankApartment
feat(frontend): add user-selectable sort dimension dropdown to comparison board
```

**Commit order strategy:**

- Small, low-risk changes first (type fixes, null corrections)
- Medium changes next (UI controls, clamp logic)
- Behavioral/scoring changes last (confidence normalization, commute fallback handling)
- Each commit should be self-contained and buildable

## Pre-commit Hooks

The `.git/hooks/pre-commit` hook runs automatically before every `git commit`:

1. **OpenSpec validation** — `openspec validate --all` (all 21 items must pass)
2. **Go formatting** — `gofmt -l` (fails if files need formatting)
3. **Go vet** — `go vet ./...` (static analysis)
4. **TypeScript formatting + linting** — `biome check --write src/` (auto-fixes + warnings)
5. **TypeScript type checking** — `tsc --noEmit`

Bypass with `git commit --no-verify` (use sparingly).

## Project Memory (`MEMORY.md`)

Lightweight persistent scratchpad for decisions and deferred items that survive session boundaries. Format spec is inline in the file itself.
