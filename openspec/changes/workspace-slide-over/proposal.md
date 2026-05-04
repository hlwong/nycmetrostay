# Workspace Slide-Over

## Why

The current frontend-v2 shell is already usable. The remaining UX gap is narrow: add/edit should open in a workspace slide-over instead of feeling like separate modal flows or requiring a layout rewrite.

This change narrows scope to a single interaction improvement:
- add apartment in a workspace slide-over
- edit apartment in the same slide-over
- keep the rest of the workspace layout intact

The map viewport, POI interaction, and any broader shell restructuring are out of scope for this change and should be handled in separate specs later.

## What Changes

- Add a workspace slide-over for apartment create/edit workflows.
- Use one shared slide-over contract with explicit `create` and `edit` modes.
- Keep the current browse, map, and compare surfaces intact.
- Preserve selection and compare state while the slide-over is open.
- Keep add/edit labels intent-based and lightweight.
- Make quick-add/edit forms feel like part of the current workspace rather than a separate product surface.

## Non-goals

- No shell rewrite.
- No three-pane workspace redesign.
- No map viewport integration work.
- No POI interaction redesign.
- No compare redesign.
- No backend schema changes.
- No Leaflet/map-renderer refactor.

## Capabilities

### New Capabilities
- `workspace-slide-over`: defines the workspace slide-over and its mode handling.

### Modified Capabilities
_(none)_

## Impact

- `frontend-v2/src/App.tsx` and surrounding workspace state — wire add/edit actions into the workspace slide-over without changing the current shell layout.
- `frontend-v2/src/components/workspace/AddApartmentSheet.tsx` or successor sheet component — support explicit `create` and `edit` modes in a workspace slide-over.
- `frontend-v2/src/components/workspace/ApartmentDetailsDialog.tsx` if it continues to serve as the edit/read entry point — simplify or consolidate so there is one clear add/edit workflow.
- `frontend-v2/src/components/ui/sheet.tsx` / sheet primitives as needed — keep the interaction feeling like a workspace slide-over, not a modal interruption.
- `frontend-v2/src/App.test.tsx` and workspace interaction tests — cover open, save, cancel, focus return, and state preservation behavior.
