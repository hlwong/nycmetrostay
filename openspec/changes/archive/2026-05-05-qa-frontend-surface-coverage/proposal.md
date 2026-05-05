## Why

The Chrome DevTools MCP QA validation template (`openspec/QA-validation-template.md`) was standardized mid-project after several frontend changes were already completed and archived. Five frontend-facing changes were shipped without interaction validation: `interactive-map-view`, `workspace-slide-over`, `refactor-frontend-split-app`, `map-drawer-source-state`, and `define-neighborhood-convenience-scoring`. The sidebar filters, compare sheet, workspace create/edit flows, and cross-cutting concerns (dark theme, empty states, accessibility) have never been interaction-tested via the MCP tool suite.

## What Changes

- One consolidated QA validation suite covering the sidebar filter panel, workspace interaction flows (create/edit sheet, datatable), compare sheet, and cross-cutting surfaces (dark theme, empty states, Lighthouse a11y/perf baseline).
- QA tasks organized by surface (Phase 1: Sidebar, Phase 2: Workspace, Phase 3: Compare, Phase 4: Cross-cutting).
- All scenarios executed via Chrome DevTools MCP tools (`take_snapshot`, `click`, `fill`, `evaluate_script`, `take_screenshot`, `emulate`, `lighthouse_audit`, etc.).
- Any bugs discovered during QA are documented for follow-up changes.

## Non-goals

- Slider crossover behavior — covered by `fix-slider-clamp-crossover` QA tasks.
- Map pin/POI interactions — covered by `map-viewport-interaction` QA tasks.
- Backend integration or API contract testing.
- New features or behavioral changes to existing components.

## Capabilities

### New Capabilities
- `frontend-qa-coverage`: Defines the set of frontend surfaces requiring Chrome DevTools MCP interaction validation and the scenarios that must pass per surface.

### Modified Capabilities
_(none)_

## Impact

- `qa-validation-tasks.md`: ~25 interaction scenarios across 4 phases.
- `openspec/changes/qa-frontend-surface-coverage/tasks.md`: Task tracking for generation and execution.
- Live `frontend-v2` at http://localhost:5173/ — test target (no code changes needed).
