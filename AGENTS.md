# AGENTS.md

## Commit Message Convention

Use [Conventional Commits v1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) format:

```
<type>(<scope>): <description>

[optional body]
```

In this repository, include a scope when it adds clarity.

**Types:**

- `feat` — new feature or capability
- `fix` — bug fix or spec compliance correction
- `docs` — documentation only changes
- `style` — formatting-only changes
- `refactor` — code restructuring without behavior change
- `perf` — performance improvements
- `test` — adding or updating tests
- `build` — build system or dependency changes
- `ci` — CI configuration changes
- `chore` — tooling, config, maintenance
- `revert` — revert a previous commit

**Rules:**

- Lowercase description (no period at end)
- Imperative mood: "add sorting dropdown" not "added"
- One logical change per commit
- Scope is the area affected (e.g., frontend, backend, scoring)
- Group related changes into a single commit; split unrelated ones
- Use `!` and `BREAKING CHANGE:` only for intentional breaking changes

**Examples:**

```
fix(frontend): clamp review adjustment to [-20, +20]
fix(backend): handle zero ratings with non-zero review_adjustment column in scanApartment
refactor(frontend): add POI scoring and display timestamp fields to Apartment interface
docs(architecture): update map stack documentation links
fix(frontend): use 0 instead of null for typed number fields in createBlankApartment
feat(frontend): add user-selectable sort dimension dropdown to comparison board
feat(api)!: rename refresh domain contract for map_data

BREAKING CHANGE: refresh clients must send the updated domain contract.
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

## Frontend Availability

- Before starting a new frontend process or Docker instance, check whether the frontend is already available locally and reuse it if possible.
- Prefer an already-running dev server so hot reloads stay available for the latest UI.
- Only start a new process when there is no usable frontend already up.

## Project Memory (`MEMORY.md`)

Lightweight persistent scratchpad for decisions and deferred items that survive session boundaries. Format spec is inline in the file itself.

@RTK.md
