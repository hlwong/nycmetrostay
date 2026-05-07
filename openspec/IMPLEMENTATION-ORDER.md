# Implementation Orchestration Prompt — 4-Phase Pressure Test Fixes

**Source of truth:** OpenSpec files in `openspec/changes/<change-name>/`
**Phase plan:** See `openspec/IMPLEMENTATION-ORDER.md` (this file)
**Tester intercom session:** `tester`
**Implementer (planner) intercom session:** `planner`

---

## Protocol: How This Works

### Every Phase Follows This Loop

```
  ┌──────────────────────────────────────────────┐
  │  1. Planner reads this prompt + OpenSpec      │
  └──────────┬───────────────────────────────────┘
             │
             ▼
  ┌──────────────────────────────────────────────┐
  │  2. Planner runs `openspec-apply-change`      │
  │     following the change's tasks.md           │
  └──────────┬───────────────────────────────────┘
             │
             ▼
  ┌──────────────────────────────────────────────┐
  │  3. For each file changed:                   │
  │     a) Implement + test the file             │
  │     b) NOTIFY TESTER: "File X ready"         │
  │     c) Tester reviews in background          │
  │     d) Continue to next file                 │
  └──────────┬───────────────────────────────────┘
             │
             ▼
  ┌──────────────────────────────────────────────┐
  │  4. PLANNER COMMITS batch + SENDS:           │
  │     Commit hash + summary of all changes     │
  └──────────┬───────────────────────────────────┘
             │
             ▼
  ┌──────────────────────────────────────────────┐
  │  5. TESTER QA VALIDATION: Runs Chrome        │
  │     DevTools MCP tasks from QA file          │
  └──────────┬───────────────────────────────────┘
             │
             ▼
  ┌──────────────────────────────────────────────┐
  │  6. TESTER REPORTS: Accumulated code review   │
  │     findings + QA results                    │
  └──────────┬───────────────────────────────────┘
             │
             ▼
  ┌──────────────────────────────────────────────┐
  │  7. If FAIL → planner fixes + retest          │
  │     If PASS → planner archives change         │
  └──────────┬───────────────────────────────────┘
             │
             ▼
     (Proceed to next phase)
```

### Intercom Commands

**Planner → Tester (per-file code review checkpoint):**
```
intercom({ action: "send", to: "tester", message: "Code review checkpoint: Changed file <path> for <change-name>. Key changes: <brief summary>. Ready for review." })
```
Planner fires this after each file is implemented + tested. Does NOT pause — continues to next file. Tester accumulates these silently.

**Tester → planner (accumulated code review findings):**
```
intercom({ action: "send", to: "planner", message: "Code review Phase X (accumulated): <file-1>: <findings> ... <file-N>: <findings>" })
```
Tester sends all findings at once when planner signals the phase gate (commit + test results). Findings are accumulated per-file during implementation.

**Planner → Tester (phase complete, paused for code review + QA):**
```
intercom({ action: "send", to: "tester", message: "Phase X (<change-name>) complete. Commit: <hash>. Details: <summary of what changed, key files>" })
```
After sending, planner **STOPS and waits** (⏸️). No further implementation work until tester responds with both accumulated code review AND QA results.

**Tester → planner (QA results, planner may proceed):**
```
intercom({ action: "send", to: "planner", message: "QA Phase X results: X/Y PASS, Z FAIL. <link to findings>" })
```
If ALL PASS on both code review + QA → planner archives the change, notifies tester, and proceeds.
If Z FAIL → planner fixes, reruns local checks, and sends follow-up for retest. Planner does **NOT** proceed until all FAILs resolve.

**Planner → Tester (gate check, Phase 2 parallel streams complete):**
After all three Phase 2 streams are implemented, tested, and committed:
```
intercom({ action: "send", to: "tester", message: "Phase 2 gate check: openspec --all + vitest + tsc --noEmit all pass. All 3 streams (DataTable, Map, Sidebar) implemented and committed. Ready for accumulated code review + final QA before Phase 3A." })
```
Planner **PAUSES** — no Phase 3A work until tester confirms code review + QA passes on all three streams.

**Tester → planner (escalation — bug found during code review or QA):**
```
intercom({ action: "ask", to: "planner", message: "BLOCKER: Phase X, <source: code review / QA-Y>. <description>. Spec says: <expected>. Actual: <observed>. Need fix before continuing." })
```
Use `ask` (blocks) for blockers. Use `send` (fire-and-forget) for major/minor findings. Planner stops work immediately and reports back when fixed.

---

## Phase Plan & Gates

### Phase 1 — Foundation (solo)

**Change:** `fix-forms-dead-code-data` (30 tasks)
**Task file:** `openspec/changes/fix-forms-dead-code-data/tasks.md`
**QA file:** `openspec/changes/fix-forms-dead-code-data/qa-validation-tasks.md`
**Specs:** `openspec/changes/fix-forms-dead-code-data/specs/error-banner-form-polish/spec.md`

#### What changes (for tester context)
- ErrorBanner dismiss (X button clears error, no reload needed)
- Duplicate address guard (prompt before adding duplicate, confirm/cancel works)
- Form placeholders added to AddApartmentSheet (helpful hints)
- Dead code removal: delete `chart-area-interactive.tsx` from site-header tree
- ErrorBanner import cleanup in App.tsx

##### Specific interactions to test (tester's focus)
1. **ErrorBanner dismiss:** Click X button on any visible error → banner disappears, page state preserved
2. **Duplicate address guard:** Add existing address → toast/prompt appears, accept/cancel works correctly
3. **Form placeholders:** AddApartmentSheet fields show descriptive placeholder text (no "Enter..." crutch)
4. **Dead code removal:** site-header loads without chart-area-interactive, no console errors
5. **AddApartmentSheet end-to-end:** Open sheet, fill fields, submit, apartment appears in table

#### Gate
1. Implementer runs `openspec validate --all`, `vitest run`, `tsc --noEmit` locally
2. Implementer commits and archives the change
3. Planner sends to tester: "Phase 1 (fix-forms-dead-code-data) complete. Ready for QA."
4. ⏸️ **PLANNER PAUSES** — no Phase 2 work until tester responds
5. Tester runs QA tasks from `qa-validation-tasks.md`
6. Tester reports results back via intercom
7. If ALL PASS → planner proceeds to Phase 2
8. If any FAIL → planner fixes, retests, sends update, loops back to step 5

---

### Phase 2 — Core Surfaces (3 parallel streams)

**Gate:** All three streams are independent (zero file overlap confirmed). They execute in parallel.

#### Stream A: `fix-data-table-polish` (32 tasks)
**Task file:** `openspec/changes/fix-data-table-polish/tasks.md`
**QA file:** `openspec/changes/fix-data-table-polish/qa-validation-tasks.md`
**Specs:** `openspec/changes/fix-data-table-polish/specs/apartment-data-table/spec.md`

**What changes (for tester context)**
- Nested button fix: buttons inside DataTable rows don't trigger row selection
- Transit column: renders formatted subway/commute times
- Compare checkboxes: accessible labels, keyboard navigable
- Cursor fixes: `cursor: pointer` only on clickable elements (not badge hover)
- Keyboard navigation: Tab/Enter/Escape through table cells

**Interactions to test:**
1. **Nested button:** Click a button in a DataTable row → button action fires, row does NOT get selected
2. **Transit column:** Data loads → transit times rendered correctly (format: "5m subway / 20m commute")
3. **Compare checkbox:** Tab to checkbox → Space toggles → label reads selection state
4. **Cursor check:** Hover non-actionable table elements → no pointer cursor
5. **Keyboard nav:** Arrow keys or Tab through table → focus moves predictably
6. **Status column:** Status renders with correct badge color (baseline — enhanced in Phase 3B)

#### Stream B: `fix-map-interaction` (47 tasks)
**Task file:** `openspec/changes/fix-map-interaction/tasks.md`
**QA file:** `openspec/changes/fix-map-interaction/qa-validation-tasks.md`
**Specs:** `openspec/changes/fix-map-interaction/specs/map-viewport-interaction/spec.md`

**What changes (for tester context)**
- Leaflet dblclick fix: double-click on map doesn't zoom unexpectedly
- POI vs apartment pin differentiation: distinct CSS classes (`apartment-pin-icon` vs `poi-marker-icon`)
- Selected pin feedback: clicked/highlighted pin has clear visual distinction
- Compare toggle on map: select apartment → add to compare set via map interaction
- Placeholder "rank" removed from score dials

**Interactions to test:**
1. **Dblclick map:** Double-click anywhere on Leaflet map → no undesired zoom jump
2. **POI vs apartment pins:** Pins render with distinct visual styles (color, shape, or icon)
3. **Selected pin:** Click a pin → it becomes visually highlighted (border/opacity/color change)
4. **Deselect pin:** Click another pin or empty area → previous pin deselects
5. **Score dials (PinScoreDial):** Dial shows score without "RANK" placeholder text
6. **POI popup:** Click a POI marker → popup with transit info appears
7. **Custom popups:** Apartment pin click shows custom popup (not default Leaflet popup)
8. **Map panning:** Click-drag on map → viewport pans, pin positions remain correct

#### Stream C: `fix-sidebar-scoring-cleanup` (36 tasks)
**Task file:** `openspec/changes/fix-sidebar-scoring-cleanup/tasks.md`
**QA file:** `openspec/changes/fix-sidebar-scoring-cleanup/qa-validation-tasks.md`
**Specs:** `openspec/changes/fix-sidebar-scoring-cleanup/specs/scoring-config-panel/spec.md`

**What changes (for tester context)**
- Scoring sections collapse/expand toggle
- "must have" label renamed to "must haves" across all references
- Neighborhood search filters correctly
- 2BR+ label renders for 2+ bedroom count
- Spinbutton a11y: up/down arrow keys work, screen reader announces value

**Interactions to test:**
1. **Collapse/expand:** Click scoring section header → section collapses/expands, state persists
2. **Label rename:** All UI text reads "must haves" (not "must have") — check sidebar, tooltips, forms
3. **Neighborhood search:** Type in neighborhood filter → list narrows to matching entries
4. **2BR+ label:** Apartments with ≥2 bedrooms show "+" suffix in bedroom badges
5. **Spinbutton a11y:** Focus a spinbutton → up/down arrows increment/decrement → screen reader announces value
6. **Sidebar toggle:** Sidebar collapsible works, doesn't clip content or break map

#### Gate (Phase 2 → Phase 3A)
1. ALL three streams (A, B, C) must complete their implementation independently
2. Each stream: run `openspec validate --all`, `vitest run`, `tsc --noEmit`
3. Each stream: commit and archive each change
4. Implementer notifies tester: "Phase 2 gate check: all 3 streams implemented and committed. Ready for QA."
5. ⏸️ **IMPLEMENTER PAUSES** — no Phase 3A work until tester confirms QA passes on ALL three streams
6. Tester runs QA tasks on each stream's `qa-validation-tasks.md`
7. Tester reports results back via intercom
8. If ALL PASS across all three streams → implementer proceeds to Phase 3A
9. If any FAIL → implementer fixes the failing stream, re-runs local checks, sends for retest. No partial merges — all three must clear

---

### Phase 3A — Header Polish (solo)

**Change:** `fix-header-polish` (31 tasks)
**Task file:** `openspec/changes/fix-header-polish/tasks.md`
**QA file:** _(needs creation — `openspec/changes/fix-header-polish/qa-validation-tasks.md`)_
**Specs:** `openspec/changes/fix-header-polish/specs/apartment-comparison-workbench/spec.md`

**What changes (for tester context)**
- Best Score field: now uses `max(finalDecisionScore)` instead of `max(searchFitScore)`
- Creates `getStatusBadgeVariant()` utility in `src/lib/status-utils.ts` (shared with Phase 3B)
- SectionCards restructure: removes non-actionable badges ("Live", "Match"), removes hover transitions on non-interactive badges, makes "Scan"/"Focus" actual buttons or removes them
- "Compare (N)" button in section-cards header (persistent, not buried in DataTable)
- Baseline + fix-specific tests for section-cards

**Interactions to test:**
1. **Best Score value:** Header shows correct best score (check against known apartment data — 201 W 72nd St score 71, 145 Bergen St score 49)
2. **Non-actionable badges:** "Live"/"Match" badges are gone; labels remain as plain text
3. **Hover transitions:** Hover read-only metrics → no opacity/scale animation. Hover "Scan"/"Focus" buttons → hover effect present
4. **Compare (N) button:** Button renders in header with count. Disabled when compare set empty. Opens CompareSheet when clicked
5. **Scan/Focus buttons:** If Scan/Focus have handlers, they render as `<Button variant="outline">`. Otherwise they're removed
6. **SectionCards layout:** Metrics have consistent spacing. No misleading cursor:pointer on non-interactive elements

#### Gate
1. Implementer runs `openspec validate --all`, `vitest run`, `tsc --noEmit`
2. Implementer commits and archives the change
3. Implementer sends to tester: "Phase 3A (fix-header-polish) complete. Ready for QA."
4. ⏸️ **IMPLEMENTER PAUSES** — no Phase 3B work until tester responds
5. Tester runs QA tasks from `qa-validation-tasks.md`
6. Tester reports results back via intercom
7. If ALL PASS → implementer proceeds to Phase 3B
8. If any FAIL → implementer fixes, retests, sends update, loops back. Must pass before Phase 3B (which imports `getStatusBadgeVariant`)

---

### Phase 3B — Comparison Surfaces (solo)

**Change:** `fix-comparison-surfaces` (32 tasks)
**Task file:** `openspec/changes/fix-comparison-surfaces/tasks.md`
**QA file:** _(needs creation — `openspec/changes/fix-comparison-surfaces/qa-validation-tasks.md`)_
**Specs:** `openspec/changes/fix-comparison-surfaces/specs/apartment-comparison-workbench/spec.md`

**What changes (for tester context)**
- Delta comparison in CompareSheet: best value (lowest rent) highlighted green, best score bold, distinguishing amenities highlighted
- CompareSheet layout visually distinct from ApartmentDetailsDialog
- "Map linked" badge removed from both dialogs
- `getStatusBadgeVariant()` (from Phase 3A) applied to CompareSheet, DetailsDialog, DataTable status column
- Score display in dialogs uses `finalDecisionScore`
- Unused fields surfaced in DetailsDialog: tags (green/amber badges), review ratings (labeled values), source info, freshness indicator

**Interactions to test:**
1. **Rent delta:** Open CompareSheet with 2+ apartments → lowest rent shows green highlight
2. **Score delta:** Highest `finalDecisionScore` displayed bold
3. **Amenity distinction:** Compare 2 apartments → shared amenities subdued, unique ones highlighted
4. **CompareSheet vs DetailsDialog layout:** Visually distinct at a glance (different card density, layout structure)
5. **No "Map linked":** Both dialogs absence of "Map linked" badge confirmed
6. **Status badge colors:** CompareSheet + DetailsDialog + DataTable all show colored status badges (new=gray, maybe=yellow, toured=blue, shortlist=green, rejected=red)
7. **Tags surfacing:** DetailsDialog shows `positiveTags` as green badges and `warningTags` as amber badges
8. **Review ratings:** Post-tour review ratings show as labeled values
9. **Freshness indicator:** Amber "Data may be stale" badge when `displayContextStale` is true
10. **Source info:** `sourceName` / `sourceListingId` displayed when present

#### Gate
1. Implementer runs `openspec validate --all`, `vitest run`, `tsc --noEmit`
2. Implementer commits and archives the change
3. Implementer sends to tester: "Phase 3B (fix-comparison-surfaces) complete. Ready for QA."
4. ⏸️ **IMPLEMENTER PAUSES** — no Phase 3C work until tester responds
5. Tester runs QA tasks from `qa-validation-tasks.md`
6. Tester reports results back via intercom
7. If ALL PASS → implementer proceeds to Phase 3C
8. If any FAIL → implementer fixes, retests, sends update, loops back

---

### Phase 3C — Layout Restructure (solo, highest risk)

**Change:** `fix-table-map-layout` (26 tasks)
**Task file:** `openspec/changes/fix-table-map-layout/tasks.md`
**QA file:** `openspec/changes/fix-table-map-layout/qa-validation-tasks.md`
**Specs:** `openspec/changes/fix-table-map-layout/specs/table-map-split-layout/spec.md`

**What changes (for tester context)**
- Split view: shadcn `ResizablePanelGroup` replaces overlay with side-by-side table+map
- Table panel: 35% default (25-50% draggable range)
- Map panel fills remaining space
- Drag-resize handle between panels
- Sidebar width constrained to 1425px (N6)
- Collapse/expand summary bar
- Map `invalidateSize()` on panel resize
- Compare overlay removed — replaced by panel layout

**PRE-FLIGHT GATE:** Before starting Phase 3C, implementer runs `openspec-diff` on ALL completed changes to verify no spec-vs-implementation drift exists in committed changes.

**Interactions to test:**
1. **Split view renders:** Table and map appear side-by-side in panels, not overlay
2. **Drag resize:** Grab resize handle → drag left/right → table panel width changes within 25-50% range
3. **Map fills remaining:** After resize, map panel fills remaining space (no gap or overflow)
4. **Sidebar width:** Sidebar maxes at 1425px (doesn't stretch beyond)
5. **Collapse summary bar:** Click collapse → map expands to full view, summary bar shows
6. **Map resize:** Resize panels → map tiles redraw correctly (no empty gaps)
7. **Compare overlay removed:** Opening CompareSheet from header no longer shows overlay; uses panel layout
8. **DataTable interaction still works:** Checkbox, sort, row click all functional in new panel layout

#### Gate
1. **Pre-flight:** Implementer runs `openspec-diff` against ALL Phase 1-3B changes — must show zero drift
2. Implementer runs `openspec validate --all`, `vitest run`, `tsc --noEmit`
3. Implementer commits and archives the change
4. Implementer sends to tester: "Phase 3C (fix-table-map-layout) complete. Highest risk change — please test thoroughly. Ready for QA."
5. ⏸️ **IMPLEMENTER PAUSES** — no Phase 4 work until tester responds
6. Tester runs QA tasks from `qa-validation-tasks.md`
7. Tester reports results back via intercom
8. If ALL PASS → implementer proceeds to Phase 4
9. If any FAIL → implementer fixes, retests, sends update, loops back

---

### Phase 4 — Accessibility Polish (solo, last)

**Change:** `fix-accessibility-system-polish` (43 tasks)
**Task file:** `openspec/changes/fix-accessibility-system-polish/tasks.md`
**QA file:** `openspec/changes/fix-accessibility-system-polish/qa-validation-tasks.md`
**Specs:** `openspec/changes/fix-accessibility-system-polish/specs/accessibility-system-polish/spec.md`

**What changes (for tester context)**
- Tooltips on all interactive elements (7+ files: DataTable, MapViewport, sidebar, scoring, dialogs, section-cards, site-header)
- Disabled button distinction: clear visual difference between disabled and enabled state (not just differing opacity)
- Keyboard shortcut hints visible (⌘K, Esc, etc.)
- Tab order logical across surfaces
- Focus indicators visible for keyboard users
- Vitest coverage for tooltips, disabled buttons, kbd hints

**Interactions to test:**
1. **Tooltip appearance:** Hover each interactive element → tooltip appears with descriptive text (not "Click me" or generic)
2. **Tooltip persistence:** Tooltip disappears when mouse leaves element
3. **Disabled buttons:** Disabled buttons have clear visual distinction (e.g., muted colors + different border, not just 50% opacity)
4. **Keyboard shortcut hints:** Shortcut labels visible (e.g., "⌘K to search", "Esc to close")
5. **Tab order:** Tab through surfaces → focus moves in logical order (header → sidebar → table → map → dialogs)
6. **Focus indicators:** Tab-focused elements have visible focus ring/outline
7. **Lighthouse audit:** `lighthouse_audit(mode=snapshot, device=desktop)` — accessibility score ≥ 85

#### Gate (final)
1. Implementer runs `openspec validate --all`, `vitest run`, `tsc --noEmit`
2. Implementer runs Lighthouse audit: `lighthouse_audit(mode=snapshot, device=desktop)` — accessibility score ≥ 85
3. Implementer commits and archives the change
4. Implementer sends to tester: "Phase 4 (fix-accessibility-system-polish) complete. Last change — final round of QA. Ready."
5. ⏸️ **IMPLEMENTER PAUSES** — all implementation complete
6. Tester runs QA tasks from `qa-validation-tasks.md`
7. Tester reports final results back via intercom
8. If ALL PASS → implementer notifies tester: "All 8 changes complete, all phases archived. Thank you."
9. If any FAIL → implementer fixes, retests, sends update, loops back

---

## Key Files Reference

| File | Purpose |
|------|---------|
| `frontend-v2/UI-UX-PRESSURE-TEST.md` | Original 43 findings + 11 Session 2 findings (N1-N11) |
| `openspec/QA-validation-template.md` | Template for Chrome DevTools MCP QA tasks |
| `openspec/QA-mcp-tool-survey.md` | 25 MCP tools surveyed against this frontend |
| `openspec/changes/<name>/tasks.md` | Task list for each change |
| `openspec/changes/<name>/qa-validation-tasks.md` | QA tasks with MCP tool steps (6 of 8 exist) |
| `openspec/changes/<name>/specs/*/spec.md` | Delta spec scenarios (source of truth) |
| `openspec/changes/<name>/design.md` | Design decisions per change |
| `openspec/changes/<name>/proposal.md` | Why + What + Impact per change |
| `MEMORY.md` | Key decisions requiring immediate recall |
| `AGENTS.md` | Commit conventions, hooks, QA protocols |

## QA Tasks Status

| Phase | Change | QA Tasks |
|:---:|---|:---:|
| 1 | fix-forms-dead-code-data | ✅ 4 existing |
| 2A | fix-data-table-polish | ✅ 8 existing |
| 2B | fix-map-interaction | ✅ 8 existing |
| 2C | fix-sidebar-scoring-cleanup | ✅ 6 existing |
| 3A | fix-header-polish | ✅ 11 new |
| 3B | fix-comparison-surfaces | ✅ 16 new |
| 3C | fix-table-map-layout | ✅ 5 existing |
| 4 | fix-accessibility-system-polish | ✅ 5 existing |

---

## Tester Reference — OpenSpec as Source of Truth

When the tester needs details about a specific interaction or expected behavior:

1. **For "what should happen":** Read the delta spec → `openspec/changes/<name>/specs/*/spec.md` — look for `## ADDED` or `## MODIFIED` sections and `#### Scenario:` blocks
2. **For "why this approach":** Read `design.md` — look for `## Decisions` section (D1, D2, etc.)
3. **For "which interaction exactly":** Read `qa-validation-tasks.md` — each QA task maps to a spec scenario
4. **For "what files change":** Read `proposal.md` — look for `## Impact` section

**Quick lookup by finding ID:** Each finding (M1, M43, N1, N11, m2, m17) maps to one or more tasks. Search the Change's `tasks.md` for the finding ID.

---

## Tester Escalation Protocol

If tester finds a bug during code review or QA validation:

1. **Determine severity:**
   - **Blocker:** Bug prevents testing other interactions in this phase → use `ask` to interrupt planner
   - **Major:** Valid bug but downstream testing can continue → use `send` with FAIL report
   - **Minor:** Cosmetic issue, low priority → use `send` with note

2. **Format bug report:**
```
BUG: <short description>
Source: code review / QA-XX
Spec says: <exact text from spec scenario>
Actual: <what happened>
Steps: <how to reproduce>
Phase: <phase number>, Change: <change name>
File: <relevant file path>
Screenshot: <attached if available>
Console errors: <list if any>
```

3. **Planner response:**
- Blocker: Stop current work, fix the bug, push fix, notify tester
- Major: Complete current task batch, then fix
- Minor: Log as deferred, continue

---

## Summary: All Gates at a Glance

| Gate | Before Phase | Check |
|:---:|:---:|---|
| G1 | Phase 2 | Phase 1 QA all PASS |
| G2 | Phase 3A | Phase 2 QA all PASS + `openspec --all` + `vitest` + `tsc --noEmit` |
| G3 | Phase 3B | Phase 3A QA all PASS |
| G4 | Phase 3C | Phase 3B QA all PASS + `openspec-diff` on all completed changes |
| G5 | Phase 4 | Phase 3C QA all PASS |
| — | Done | All 8 changes archived, final QA report to tester |

---

*Last updated: 2026-05-06*
*Changes: 8 total, 277 tasks across 4 phases*
*Testing toolset: Chrome DevTools MCP (25 tools)*
