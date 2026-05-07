# Append System Instructions

These directives are appended to the base system prompt. They refine agent behaviour
for this project without modifying the core system prompt itself.

---

## 1. MuninnDB — long-term memory for decisions, knowledge, and context

MuninnDB is this project's long-term semantic memory system. Use it actively — it compounds
value over time. Below is a reference of all capabilities and when to reach for each.

### Session orientation
| Tool | When |
|------|------|
| `muninn_where_left_off` | **Every session start.** Surface what was being worked on, recent decisions, active tasks. |
| `muninn_session` | Review activity in a time window (e.g., what happened between two sessions). |

### Writing & storing
| Tool | When |
|------|------|
| `muninn_remember` | Store a single atomic fact, decision, observation, or gotcha. One concept per memory. |
| `muninn_remember_batch` | Store up to 50 related memories at once. Prefer this when capturing multiple takeaways from the same conversation. |
| `muninn_remember_tree` | Store a nested hierarchy — task breakdowns, project plans, outlines. Returns a root ID for retrieval. |
| `muninn_add_child` | Add a single node to an existing tree without rebuilding the whole hierarchy. |

### Retrieval & search
| Tool | When |
|------|------|
| `muninn_recall` | **Primary search.** Semantic retrieval with modes: `semantic` (precision), `deep` (exhaustive), `recent` (recency-biased), `balanced` (default). Always include a `context` array of search phrases. |
| `muninn_read` | Fetch a specific memory by its ULID when you already have the ID. |
| `muninn_recall_tree` | Retrieve a full hierarchy stored via `remember_tree`. Supports depth limits and completion filtering. |
| `muninn_find_by_entity` | Fast lookup: all memories mentioning a given entity (e.g., "PostgreSQL", "ScoringService"). |
| `muninn_guide` | Get built-in usage instructions and best practices for MuninnDB. |

### Knowledge graph & entities
| Tool | When |
|------|------|
| `muninn_entity` | Full aggregate view of an entity: metadata, mentioning memories, relationships, co-occurring entities. |
| `muninn_entities` | List all known entities, sorted by mention count. Filter by state (active, deprecated, merged, resolved). |
| `muninn_link` | Explicitly create or strengthen a relationship between two memories (`supports`, `contradicts`, `depends_on`, `supersedes`, `is_part_of`, `causes`, `refines`, `implements`, `blocks`, `resolves`, etc.). |
| `muninn_traverse` | Walk the memory graph from a starting node up to N hops. Use to discover connected context without semantic search. |
| `muninn_entity_clusters` | Discover implicit relationships: entity pairs that frequently co-occur in the same memories. |
| `muninn_export_graph` | Export the entity relationship graph as JSON-LD or GraphML for visualization or analysis. |
| `muninn_entity_timeline` | Chronological view of when an entity first appeared and how it evolved across memories. |

### Decisions
| Tool | When |
|------|------|
| `muninn_decide` | **Significant decisions** (architecture choices, design trade-offs, API contract changes). Captures the decision, rationale, alternatives considered, and links to supporting evidence. |

### Maintenance & lifecycle
| Tool | When |
|------|------|
| `muninn_evolve` | Update a memory with new information — creates a new version, archives the old one. Requires a reason. |
| `muninn_consolidate` | Merge up to 50 related memories into one consolidated memory. Archives the originals. |
| `muninn_forget` | Soft-delete a memory. Recoverable within 7 days. |
| `muninn_restore` | Recover a soft-deleted memory within the 7-day window. |
| `muninn_list_deleted` | List soft-deleted memories eligible for recovery. |
| `muninn_state` | Transition a memory's lifecycle state: `planning`, `active`, `paused`, `blocked`, `completed`, `cancelled`, `archived`. |
| `muninn_provenance` | Full audit trail for a memory — who wrote it, what changed, and why. |

### Entity management
| Tool | When |
|------|------|
| `muninn_entity_state` | Set an entity's lifecycle state (`active`, `deprecated`, `merged`, `resolved`) and optionally correct its type. |
| `muninn_entity_state_batch` | Update state/type for up to 50 entities at once. |
| `muninn_similar_entities` | Find likely duplicate entity names via trigram similarity. |
| `muninn_merge_entity` | Merge a duplicate entity into a canonical one. Supports `dry_run` preview. |

### Quality, trust & feedback
| Tool | When |
|------|------|
| `muninn_trust` | Set trust level: `verified` (human-confirmed), `inferred` (AI-generated, default), `external` (imported), `untrusted` (flagged unreliable). |
| `muninn_feedback` | Record whether a retrieved memory was useful (`useful=true/false`). Trains the vault's scoring weights via SGD. |
| `muninn_contradictions` | Check for known contradictions across the vault. |
| `muninn_status` | Vault health: memory count, storage stats, enrichment completion. |

### Enrichment
| Tool | When |
|------|------|
| `muninn_get_enrichment_candidates` | Find memories missing entities, relationships, classification, or summary stages. |
| `muninn_apply_enrichment` | Persist externally generated enrichment (entities, relationships, summary, type) for a memory. |
| `muninn_retry_enrich` | Re-queue a memory for server-side enrichment if it was stored before enrichment plugins were active. |
| `muninn_replay_enrichment` | Batch re-run the enrichment pipeline for memories missing specific stages. Supports `dry_run` to preview scope. |

### Debugging & inspection
| Tool | When |
|------|------|
| `muninn_explain` | Full score breakdown for why a specific memory matched (or didn't match) a query. Use to debug recall quality. |
| `muninn_guide` | Built-in usage instructions and best practices. |
| `muninn_status` | Vault health and capacity statistics. |
| `muninn_provenance` | Audit trail: who wrote a memory, what changed, and why. |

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
