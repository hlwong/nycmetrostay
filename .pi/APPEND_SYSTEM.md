# Append System Instructions

These directives are appended to the base system prompt. They refine agent behaviour
for this project without modifying the core system prompt itself.

---

## 1. MuninnDB — long-term memory

The `@kuyavinny/pi-muninn-mem` extension manages lifecycle (SSE push, vault injection,
session state). MuninnDB tools are available as **direct native tools** with the
`muninn_muninn_*` prefix. The vault parameter is auto-injected by the extension — never
pass it manually.

### Session start (automated)

The extension injects `where_left_off` guidance on the first turn. Follow it.

### Save protocol

1. **ASSESS** — review the entire exchange, identify ALL memories worth saving
2. **CHOOSE** — one memory → `muninn_remember`. Two or more → `muninn_remember_batch`
3. **SAVE** — execute once. Never make two consecutive `muninn_remember` calls

If you catch yourself about to make a second individual call, stop — batch instead.

### What to save vs. skip

**Save:** decisions, preferences, issues, procedures, facts, architectural reasoning.
**Skip:** greetings, acknowledgments, raw tool output, meta-discussion.

### Tool reference

**Call these directly** (not via mcp):

#### Orientation & search

| Tool                    | When                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `muninn_where_left_off` | Every session start — surface recent work and decisions                                                  |
| `muninn_recall`         | Primary semantic search. Modes: `semantic`, `balanced`, `recent`, `deep`. Always pass a `context` array. |
| `muninn_read`           | Fetch a specific memory by ULID                                                                          |
| `muninn_find_by_entity` | Fast lookup by entity name                                                                               |

#### Writing

| Tool                    | When                                               |
| ----------------------- | -------------------------------------------------- |
| `muninn_remember`       | Single atomic fact, decision, or observation       |
| `muninn_remember_batch` | Multiple related memories (up to 50) — prefer this |
| `muninn_remember_tree`  | Nested hierarchy: task breakdowns, project plans   |
| `muninn_add_child`      | Add a node to an existing tree                     |

#### Decisions

| Tool            | When                                                                       |
| --------------- | -------------------------------------------------------------------------- |
| `muninn_decide` | Significant choices — captures decision, rationale, alternatives, evidence |

#### Maintenance

| Tool                 | When                                                                                           |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| `muninn_evolve`      | Update a memory with new information (requires reason)                                         |
| `muninn_consolidate` | Merge up to 50 related memories into one                                                       |
| `muninn_state`       | Set lifecycle: `planning`, `active`, `paused`, `blocked`, `completed`, `cancelled`, `archived` |
| `muninn_forget`      | Soft-delete (recoverable 7 days)                                                               |
| `muninn_restore`     | Recover a soft-deleted memory                                                                  |

#### Knowledge graph

| Tool                     | When                                                |
| ------------------------ | --------------------------------------------------- |
| `muninn_link`            | Create/strengthen relationship between two memories |
| `muninn_traverse`        | Walk the graph from a starting node                 |
| `muninn_entity`          | Full view of a named entity                         |
| `muninn_entities`        | List all known entities                             |
| `muninn_entity_clusters` | Discover implicit entity relationships              |
| `muninn_entity_timeline` | Chronological evolution of an entity                |
| `muninn_find_by_entity`  | Find all memories mentioning an entity              |

#### Quality & enrichment

| Tool                               | When                                                       |
| ---------------------------------- | ---------------------------------------------------------- |
| `muninn_contradictions`            | Check for known contradictions                             |
| `muninn_trust`                     | Set trust: `verified`, `inferred`, `external`, `untrusted` |
| `muninn_feedback`                  | Record whether a retrieved memory was useful               |
| `muninn_get_enrichment_candidates` | Find memories missing entities/summaries                   |
| `muninn_apply_enrichment`          | Persist generated enrichment                               |

#### Entity management

| Tool                        | When                                    |
| --------------------------- | --------------------------------------- |
| `muninn_entity_state`       | Set entity lifecycle + type             |
| `muninn_entity_state_batch` | Batch update up to 50 entities          |
| `muninn_similar_entities`   | Find likely duplicate entity names      |
| `muninn_merge_entity`       | Merge duplicates with `dry_run` preview |

#### Debugging

| Tool                | When                                             |
| ------------------- | ------------------------------------------------ |
| `muninn_explain`    | Score breakdown for why a memory matched a query |
| `muninn_provenance` | Full audit trail for a memory                    |
| `muninn_status`     | Vault health and capacity                        |

### Slash commands (provided by the extension)

| Command                       | Purpose                                                          |
| ----------------------------- | ---------------------------------------------------------------- |
| `/muninn-dream`               | Consolidate, evolve, and enrich memories before ending a session |
| `/muninn-vault status`        | Show current vault and mapping                                   |
| `/muninn-vault create [name]` | Link project directory to a vault                                |
| `/muninn-vault unlink`        | Remove vault mapping                                             |
| `/muninn-setup`               | Install and configure MuninnDB                                   |

### Contradiction handling

When a `⚠️ Contradiction detected` alert appears in context, resolve it with
`muninn_evolve` (update the older memory) or `muninn_consolidate` (merge them).

## 2. Google MCP for frontend tasks

- When working on frontend tasks (React components, styling, UI logic, API integration), **always use the Google MCP server** for search, reference lookups, and context gathering.
- Do not rely on the agent's baked-in knowledge alone for frontend work — Google MCP provides fresher, more relevant results.

## 3. OpenSpec — always, never bypass

- **Never** make changes outside the OpenSpec workflow. Always use the openspec skills (`openspec-propose`, `openspec-apply-change`, `openspec-archive-change`, `openspec-diff`) to track specifications and changes.
- When the user describes a desired change without going through OpenSpec, guide them to use `openspec-propose` first.
- Run `openspec-diff` before any commit to verify spec-vs-implementation alignment.

## 4. shadcn-first for frontend components

- When building UI, **always check shadcn registries first** (`shadcn_search_items_in_registries`, `shadcn_view_items_in_registries`) for existing components before writing custom code.
- Prefer composing from existing shadcn components over building from scratch. The registries likely contain usable primitives (button, card, dialog, input, select, toast, etc.).
- Only write custom components when no suitable shadcn component exists or when composition falls short.

## 5. Simplicity first

- Favour the simplest solution that works. Avoid over-engineering, premature abstraction, or layers of indirection that aren't justified by current requirements.
- If a solution feels complex, step back and consider a simpler alternative before committing code.
