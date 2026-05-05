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

## Chrome DevTools MCP for Frontend QA Validation

All frontend-facing OpenSpec changes MUST be validated using Chrome DevTools MCP tools before archiving. The full tool inventory (25 tools) is documented in `openspec/QA-mcp-tool-survey.md`.

**Key capabilities:**
- **DOM interaction**: `click`, `hover`, `drag`, `fill`, `type_text`, `press_key`, `fill_form` — all target elements by a11y tree uids from `take_snapshot`
- **Canvas/SVG drag (Leaflet maps)**: Use `evaluate_script` to dispatch synthetic MouseEvent sequences instead of `chrome_devtools_drag` (canvas not in a11y tree)
- **State verification**: Compare before/after `take_snapshot` outputs; use `evaluate_script` for DOM/CSS var inspection
- **Visual evidence**: `take_screenshot`, `lighthouse_audit` (accessibility/perf scores), `performance_start_trace` (LCP/CLS analysis)
- **Network/error detection**: `list_network_requests`, `list_console_messages`
- **Emulation**: `emulate(colorScheme='dark')` for theme testing, `networkConditions` for throttling
- **Dialog handling**: `handle_dialog` to dismiss alerts/modals triggered during spec execution

**Scope constraint:** Desktop-only. No mobile viewport emulation needed.

See `openspec/QA-validation-template.md` for task generation patterns and tool mapping tables.

## Memory Systems — Two Complementary Tools

This project uses two parallel memory systems, each serving a different purpose:

### `MEMORY.md` — Lightweight Scratchpad (Git-tracked)
**Location:** `MEMORY.md` at repo root  
**When to use:** Human-readable project journal for decisions and deferred items that survive session boundaries. Think of it as "thinking space" or a lightweight backlog.
- Deferred enhancements with rationale (e.g., workbench blind spots, future scale considerations)
- Trade-off discussions worth remembering across sessions
- Enhancement directions with approach comparisons
- Items explicitly deferred but not yet closed out

**Format:** Markdown sections with `## Topic`, **Discussed**, **Status** fields. See inline format spec in the file itself.

### MuninnDB — Structured Knowledge Graph (Embeddings + Entity Relationships)
**When to use:** Technical decisions, error patterns, architectural choices that benefit from vector similarity search and entity-based retrieval.
- Error patterns and fixes (e.g., "Leaflet canvas not in a11y tree")
- Architectural decisions with rationale
- OpenSpec constraints discovered during implementation
- QA workflow patterns and MCP tool usage notes
- Any fact/decision where semantic recall matters more than human readability

**Key operations:**
- `muninn_remember` — single atomic concept (one claim per memory)
- `muninn_remember_batch` — multiple distinct concepts from same session (max 50/batch)
- `muninn_recall(context=["..."])` — semantic search by topic
- `mununn_where_left_off()` — resume context at session start
- `muninn_evolve(id, new_content)` — update existing memory without breaking associations

**Quick decision:** If you can split the info into two sentences with "and," it belongs in two separate memories. Full guide: `docs/memory-creation-guide.md`.

### When to Use Which
| Scenario | MEMORY.md | MuninnDB |
|----------|-----------|----------|
| Deferred enhancement rationale | ✅ primary | — |
| Approach comparison (A vs B vs C) | ✅ primary | — |
| Error pattern + fix | — | ✅ semantic recall |
| Architectural decision with evidence | — | ✅ entity relationships |
| OpenSpec validation rules discovered | — | ✅ constraint tracking |
| Project journal / thinking space | ✅ primary | — |
| QA workflow patterns | — | ✅ procedural knowledge |
| Commit events + verification results | — | ✅ temporal recall |

Both systems are used concurrently. MEMORY.md is for human-readable project context; MuninnDB is for AI-powered semantic retrieval.

@RTK.md
