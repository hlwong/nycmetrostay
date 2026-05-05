# Memory Creation Guide — Two Systems, Different Recall Patterns

## System Selection: Immediate Recall vs Semantic Retrieval

This project uses two parallel memory systems with fundamentally different retrieval modes:

### `MEMORY.md` — Key decisions requiring *immediate recall*
Read the file directly. Use for critical context that agents should surface without searching:
- Deferred enhancements with rationale and trigger conditions
- Approach comparisons (A vs B vs C)
- Trade-off decisions worth remembering across sessions

These live at `MEMORY.md` in repo root — human-readable markdown, git-tracked.
See inline format spec in the file itself for writing new sections.

### MuninnDB — Longer-term semantic retrieval
Search via `muninn_recall(context=[...])`. Use for accumulated knowledge that benefits from vector similarity:
- Error patterns and fixes (e.g., "Leaflet canvas not in a11y tree")
- Architectural decisions with evidence chains
- OpenSpec constraints discovered during implementation
- QA workflow patterns and MCP tool usage notes

These live in the embedded knowledge graph — retrieved via semantic search, entity relationships, temporal recall.

## Quick Decision Rule

```
One concept? → muninn_remember
Multiple concepts from the SAME conversation/session? → muninn_remember_batch (one call, atomic memories)
A nested hierarchy or task tree? → muninn_remember_tree
Updating existing info? → muninn_evolve (NOT forget + remember)
```

## `muninn_remember` — Single Atomic Memory

**Use when:** You need to store ONE concept, decision, fact, error pattern, preference, or observation.

**Good examples:**
- `"Chose Leaflet over shadcn-map because it provides better event handling for pin interactions"` (type: decision)
- `"Leaflet canvas/SVG elements are not in the a11y tree — use evaluate_script with synthetic MouseEvent dispatching for drag testing"` (type: observation)
- `"OpenSpec requires every ADDED/MODIFIED requirement to have at least one #### Scenario: block. Violation triggers validation failure."` (type: constraint)

**Bad examples (too many concepts):**
- ❌ "We discussed auth, decided on JWTs with 15-min expiry, and Tom will implement rate limiting" → split into 3 separate memories

## `muninn_remember_batch` — Multiple Atomic Memories in One Call

**Use when:** You've finished a task session that produced multiple distinct concepts, all from the same conversation. More efficient than N individual remember calls. Max 50 per batch.

**When to batch:**
1. End of implementation session → store each completed milestone as separate memory
2. After reviewing multiple files → one memory per finding/decision
3. When a conversation covers multiple topics → one atomic memory per topic

**Example batch (end-of-session summary):**
```jsonc
{
  "memories": [
    {
      "content": "Commit 5e222dd3 created: docs(openspec) QA documentation enhancement",
      "concept": "commit 5e222dd3",
      "type": "event"
    },
    {
      "content": "All 27 OpenSpec items pass validation; pre-commit hooks green",
      "concept": "OpenSpec validation status post-5e222dd3",
      "type": "fact"
    },
    {
      "content": "Verification Gate requirements need #### Scenario: blocks — OpenSpec rule for ADDED/MODIFIED requirements",
      "concept": "spec scenario block requirement",
      "type": "constraint"
    }
  ]
}
```

## `muninn_remember_tree` — Hierarchical Memory

**Use when:** The information has inherent nesting or ordering: project plans, task lists, decision trees, meeting agendas.

**When NOT to batch:** Flat memories can describe the pieces; trees capture how they relate and in what order. Don't use a tree just because you have multiple items — only if there's parent-child structure.

## `muninn_evolve` — Update Existing Memory

**Use when:** The same concept has new information or changed context. Creates a new version, archives the old one, preserves all associations.

**When to evolve vs forget+remember:**
- ✅ Evolving: `"MapViewport initially used percentage-positioned HTML overlay"` → now Leaflet-based (same topic, updated reality)
- ❌ Forget + remember: Same thing done twice (wastes an association slot, loses continuity)

## Key Principles

### Atomicity = Sharp Recall
Each memory should be a single claim that can be independently recalled, linked, and contradicted. If you can split it into two sentences connected by "and" or "also," split it into two memories.

### Include Metadata at Write Time
Don't rely on background enrichment. Always provide:
- `type` — one of: fact, decision, observation, preference, issue, task, procedure, event, goal, constraint, identity, reference (or free-form label)
- `summary` — one-line summary for quick scanning
- `entities` — named entities with types (e.g., `[{"name": "Leaflet", "type": "library"}]`)
- `tags` — optional topic tags for filtering

### Link Related Memories
After creating atomic memories, use `muninn_link` to connect them:
```
muninn_link(source_id, target_id, relation="depends_on")  // this memory requires the other
muninn_link(source_id, target_id, relation="supports")    // this memory provides evidence for the other
muninn_link(source_id, target_id, relation="contradicts") // this memory conflicts with the other
```

## Common Patterns

### Session Start
1. `muninn_where_left_off()` → resume context
2. `muninn_recall(context=["<topic>"])` → semantic recall for current work

### End of Implementation Task
Batch 3-5 memories: completed task, verification result, file changes, next step.

### Bug Fix / Error Resolution
Two separate memories: (1) the error pattern and fix, (2) any design decisions that came from it. Link them with `depends_on`.

### Architectural Decision
One memory with type=decision + rationale. Link to supporting evidence via `muninn_link(source_id, target_id, "supports")`. For decisions needing immediate recall at session start, add a summary to MEMORY.md instead.
