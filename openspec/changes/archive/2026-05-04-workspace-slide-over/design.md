# Workspace Slide-Over

## Context

The current frontend-v2 UI is usable. The missing piece is not a new shell; it is a workspace slide-over for apartment add/edit workflows.

Today the add/edit flow is split across separate surfaces and feels more modal than workspace-native. That creates unnecessary friction for a task that should feel lightweight and close to the user's current context.

This change keeps the existing browse/map/compare layout intact and focuses only on the add/edit interaction surface.

## Goals / Non-Goals

**Goals:**
- Add a workspace slide-over for apartment create/edit.
- Use one shared slide-over contract with explicit `create` and `edit` modes.
- Preserve the current shell layout and current compare surface.
- Keep selection and compare state stable while the slide-over opens and closes.
- Make the slide-over feel like a workspace slide-over rather than a blocking modal.

**Non-Goals:**
- No shell rewrite.
- No new center/left/right workspace layout.
- No map viewport integration or POI changes.
- No compare redesign.
- No backend contract changes.
- No broad state-model refactor beyond what the slide-over needs.

## Decisions

### 1. The slide-over lives on the right side of the current workspace
- The slide-over should open from the existing add/edit triggers and appear as a workspace slide-over.
- It should not require a new shell layout or a new app-wide slide-over system.
- The current browse/map/compare surfaces remain visible and behave as they do today.

### 2. Add and edit are two modes of the same slide-over
- `create` mode starts from a blank form with required address and optional supporting fields.
- `edit` mode preloads the selected apartment.
- The mode should be explicit in the UI copy and in the internal state.
- The slide-over should close or return to read state after save/cancel.

### 3. Preserve the current workspace state while the slide-over is open
- Opening the slide-over must not rewrite selection.
- Compare membership must remain independent.
- The user should be able to close the slide-over and return to the same context they were in before opening it.

### 4. Keep the right-side slide-over lightweight and readable
- The slide-over should use the existing UI primitives already in the app.
- The title and labels should remain intent-based (`Add apartment`, `Edit apartment`).
- The form should not introduce extra product language or shell terminology.

### 5. Use shadcn Sheet for the right-side slide-over
- The implementation should use shadcn `SheetContent side="right"` from `frontend-v2/src/components/ui/sheet.tsx`.
- That primitive already provides the slide-over motion and right-edge behavior we need.
- No custom drawer system or shell rewrite is required.

## UX pressure test

The slide-over should pass these checks in a browser smoke test:
- It reads like part of the workspace, not like a modal interrupt.
- Create vs edit is obvious at a glance.
- Opening it does not visually or behaviorally rewrite the browsing context.
- The current selection and compare state remain stable.
- Save/cancel are lightweight and predictable.
- Closing the slide-over returns the user to the same place when possible.
- The slide-over is narrow enough that the main workspace still feels present.
- The slide-over copy stays plain and intent-based.

### 6. Leave map viewport and POI interaction for later specs
- This change is intentionally narrow.
- Map viewport integration should be its own spec.
- POI interaction should be revisited only after the viewport spec lands.

## UX guardrails

- Do not change the main shell layout to make room for the slide-over.
- Do not redesign compare at the same time.
- Do not add new persistent workspace panes outside the add/edit slide-over.
- Do keep the add/edit flow close to the current selection context.

## Risks / Trade-offs

- [Risk] A slide-over can still feel modal if it traps focus too aggressively. → Mitigation: keep focus behavior workspace-friendly and return focus to the originating control when possible.
- [Risk] Using one slide-over for both create and edit can blur the difference between modes. → Mitigation: keep the mode explicit in the title and action button text.
- [Risk] If the slide-over is too broad, it can start behaving like a hidden layout rewrite. → Mitigation: keep the current shell and compare surface unchanged.

## Migration Plan

1. Wire the current add/edit triggers to a workspace slide-over.
2. Consolidate the create/edit forms into one slide-over contract.
3. Keep selection and compare state stable while the slide-over opens/closes.
4. Verify the interaction with local smoke tests and existing UI checks.
5. Defer map viewport and POI interaction to separate specs.

## Open Questions

- Should read-only details eventually move into the same slide-over? This change does not require that decision.
- Should the slide-over be fully persistent or close after every save? For now, close-on-save is acceptable if it returns cleanly to the previous workspace state.
