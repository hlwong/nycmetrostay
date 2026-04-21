---
name: todo-maintain
description: Create or update a TODO.md file for the project. Use when starting fresh work, tracking gaps from spec audits, organizing tasks by priority/effort, or archiving completed items. Maintains consistent structure and categorization across sessions.
license: MIT
compatibility: None — pure markdown maintenance skill.
---

Create or update a `TODO.md` file that tracks project gaps, tasks, and progress in a consistent, scannable format.

## When to Use

- Starting a new session after previous gap audits or planning
- After discovering new spec-vs-implementation mismatches
- When archiving completed work (moving items from open → shipped)
- Before creating an OpenSpec change proposal — organize the scope first
- When re-prioritizing tasks based on new information

## Structure

A TODO.md follows this canonical structure:

```markdown
# TODO — <project-name>

<one-line description of what this tracks and when last audited>

---

## Already Shipped ✅

| # | Description | Commit | Status |
|---|-------------|--------|--------|
| 1 | <description> | `<hash>` | Done |
...

**Skipped (not a gap):**
- Gap N: <reason for skipping>

---

## Open Gaps

### <Category Name> (<effort level>)

| ID | Spec Requirement | Current State | Effort |
|----|------------------|---------------|--------|
| **A1** | <what spec says> | <what code does> | Low/Medium/High — <one-line fix approach> |
...

### Another Category (<effort level>)
...

---

## Priority Summary

### Now (blocking spec compliance)
- **ID**: Description — reason

### Soon (nice-to-have polish)
- **ID**: Description — reason

### Later (hygiene / infrastructure)
- **ID**: Description — reason

---

## Notes & Open Questions

1. <question or observation needing follow-up>
...
```

## Categories for Gaps

Use these category names consistently:

| Category | What goes here | Example IDs |
|----------|----------------|-------------|
| `Quick UI / Display Fixes` (low effort) | Small visible fixes, label tweaks, missing badges | A1, A2, A3... |
| `Display / UX Improvements` (medium effort) | Filter logic, sort behavior, state visibility | B1, B2, B3... |
| `Backend / Scoring Improvements` | Math bugs, scoring edge cases, model fields | C1, C2, C3... |
| `Frontend Type / Data Integrity` | Type mismatches, null handling, API flow-through | D1, D2, D3... |
| `Infrastructure / DevEx` | Dependencies, scripts, config files | E1, E2, E3... |

## Operations

### Creating a New TODO.md

If no TODO.md exists:

```bash
# Create with the canonical structure above
# Pre-populate "Already Shipped" if you know of prior fixes
# Leave "Open Gaps" section for the user to fill or populate from audit
```

### Updating an Existing TODO.md

When marking items complete:

1. Move the item from the appropriate gap category table into `## Already Shipped ✅`
2. Add the commit hash (if available) or mark as `In Progress`
3. Remove any notes that are no longer relevant
4. Re-check priority summary — if a "Now" item is done, promote the next one

When adding new gaps:

1. Place in the correct category table based on effort level
2. Assign the next available ID (A1, A2, etc.)
3. Add to Priority Summary under appropriate tier ("Now", "Soon", or "Later")
4. Add any related notes/open questions at the bottom

### Archiving Completed TODO.md

When a change is fully implemented and merged:

```markdown
## Archived — <change-name> (<date>)

All items from this audit have been shipped as part of commit range `<first..last>`.
See git log for details.
```

Move this section to the bottom or create a new file `TODO-archive-<date>.md` if the TODO.md is growing too large.

## Guardrails

- **Keep it scannable**: Each gap should be understandable in 10 seconds — spec requirement + current state are the two most important columns.
- **Don't over-categorize**: If a gap doesn't fit neatly into the standard categories, create a new one rather than forcing it.
- **Preserve context**: When moving items to "Shipped", keep the commit hash and a brief description of what was actually changed (not just "fixed gap").
- **Be honest about effort**: Low = <15 min, Medium = 30–60 min, High = >2 hours or requires design decisions. Don't understate complexity.
- **Update the priority summary** whenever you add/remove items from categories — the summary should reflect the current state of "Now", "Soon", and "Later".
