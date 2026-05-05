# QA Validation Tasks — fix-slider-clamp-crossover

**Change:** `fix-slider-clamp-crossover`
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only (per template)
**Source spec:** `specs/frontend-ui-controls/spec.md`

---

This change fixes the dual-thumb price range slider's `clampRange()` function to prevent thumb crossover and enforce a minimum gap between thumbs. QA tasks verify both behaviors via synthetic pointer events on the slider component.

---

## Phase 1 — Crossover Prevention

### QA-S01: Drag lower bound thumb past upper bound
  Source: spec § "User drags lower bound past upper bound"
  Interaction type: drag (synthetic pointer events)
  MCP tools: evaluate_script, take_snapshot, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ (or reload if already loaded)
    2. Take baseline snapshot → record slider values (min=$3,300, max=$5,200)
    3. evaluate_script → dispatch synthetic pointer events on the lower bound thumb:
       - Find the lower bound slider thumb element (role="slider" with aria-label="Minimum")
       - Record its current position and value
       - Dispatch pointerdown on thumb
       - Dispatch pointermove events simulating drag to a value greater than the upper thumb's current value
       - Dispatch pointerup
    4. Wait 500ms (state update + clamp time)
    5. take_snapshot → verify:
       - Lower bound value ≤ upper bound value (no crossover)
       - Upper bound NOT unexpectedly jumped to a different position
    6. take_screenshot → capture slider state after crossover attempt
  Expected: Lower thumb snaps back to a position ≤ upper thumb; upper thumb position preserved.

### QA-S02: Drag upper bound thumb below lower bound
  Source: spec § "User drags upper bound below lower bound"
  Interaction type: drag (synthetic pointer events)
  MCP tools: evaluate_script, take_snapshot, take_screenshot
  Steps:
    1. Take baseline snapshot → record slider values
    2. evaluate_script → dispatch synthetic pointer events on the upper bound thumb:
       - Find the upper bound slider thumb element (role="slider" with aria-label="Maximum")
       - Record its current value
       - Dispatch pointerdown on thumb
       - Dispatch pointermove events simulating drag to a value less than the lower thumb's current value
       - Dispatch pointerup
    3. Wait 500ms
    4. take_snapshot → verify:
       - Upper bound value ≥ lower bound value (no crossover)
       - Lower bound NOT unexpectedly jumped
    5. take_screenshot → capture slider state after crossover attempt
  Expected: Upper thumb snaps back to a position ≥ lower thumb; lower thumb position preserved.

---

## Phase 2 — Minimum Gap Enforcement

### QA-S03: Thumbs within one step of each other
  Source: spec § "Thumbs are within one step of each other"
  Interaction type: drag (synthetic pointer events)
  MCP tools: evaluate_script, take_snapshot, take_screenshot
  Steps:
    1. evaluate_script → set up state where thumbs are close:
       - Move lower thumb to a known value (e.g., $3,500)
       - Move upper thumb to lower + step/2 (e.g., $3,550 if step=$100)
       - Trigger state update
    2. Wait 500ms
    3. take_snapshot → verify:
       - Difference between upper and lower values ≥ step value ($100)
       - Upper thumb was nudged forward, not backward
    4. take_screenshot → capture corrected gap
  Expected: Upper thumb is adjusted forward so gap equals step value; lower thumb unchanged.

### QA-S04: Thumbs have sufficient gap (no change needed)
  Source: spec § "Thumbs have sufficient gap"
  Interaction type: drag (synthetic pointer events)
  MCP tools: evaluate_script, take_snapshot, take_screenshot
  Steps:
    1. evaluate_script → set up state with wide gap:
       - Move lower thumb to $3,500
       - Move upper thumb to $4,500 (gap >> step)
       - Trigger state update
    2. Wait 500ms
    3. take_snapshot → verify:
       - Lower thumb value = $3,500
       - Upper thumb value = $4,500
       - Neither thumb was adjusted
    4. take_screenshot → capture unadjusted state
  Expected: Both thumbs retain their positions when gap ≥ step.

---

## Phase 3 — Verification Gate

### QA-S05: Build verification (TypeScript compilation)
  Source: tasks.md
  Interaction type: terminal
  MCP tools: bash
  Steps:
    1. `cd frontend-v2 && npm run build`
    2. Verify zero TypeScript errors
  Expected: Clean build with zero compilation errors.

### QA-S06: OpenSpec validation
  Source: tasks.md
  Interaction type: terminal
  MCP tools: bash
  Steps:
    1. `rtk openspec validate --type change fix-slider-clamp-crossover`
    2. Verify all spec requirements pass validation
  Expected: All requirements pass.

---

## Summary

| Phase | Capability | Tasks | Scope |
|-------|-----------|-------|-------|
| 1 | Crossover Prevention | QA-S01, QA-S02 | Lower past upper, upper below lower |
| 2 | Minimum Gap Enforcement | QA-S03, QA-S04 | Within step → nudge, sufficient gap → no change |
| 3 | Verification Gate | QA-S05, QA-S06 | Build + OpenSpec validation |

**Total: 6 scenarios across 3 phases**
