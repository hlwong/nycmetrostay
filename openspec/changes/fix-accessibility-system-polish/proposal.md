## Why

The project has a fully configured `TooltipProvider` system from shadcn/ui but uses zero tooltips — a massive missed opportunity for progressive disclosure on a desktop app where screen real estate is valuable. Disabled buttons have no visual distinction from enabled ones, leaving users confused about which actions are available. Zero keyboard shortcut hints are visible in the UI despite Radix components supporting `aria-keyshortcuts`.

## What Changes

- Add tooltips to key interactive elements: sidebar collapsible sections, sort dropdown, map "Maps" and "Commute" buttons, scoring config spinbuttons, status badges explaining their meaning.
- Make disabled buttons visually distinct from enabled buttons (reduced opacity, muted colors).
- Add visible keyboard shortcut hints for common actions (e.g., `⌘K` to toggle sidebar, `Esc` to close dialogs).
- Wire `aria-keyshortcuts` on menu items and buttons that have keyboard shortcuts.

## Capabilities

### New Capabilities

- `accessibility-system-polish`: Interactive elements SHALL have tooltips for progressive disclosure, disabled buttons SHALL be visually distinct from enabled buttons, and keyboard shortcut hints SHALL be visible in the UI.

### Modified Capabilities

None — no existing spec requirements are changing.

## Impact

- `frontend-v2/src/components/app-sidebar.tsx` — tooltips on collapsible sections, keyboard shortcut hint.
- `frontend-v2/src/components/ScoringConfigPanel.tsx` — tooltips on spinbuttons.
- `frontend-v2/src/components/map/MapViewport.tsx` — tooltips on "Maps" and "Commute" popup buttons.
- `frontend-v2/src/components/apartment-data-table.tsx` — tooltips on disabled "Compare checked" button.
- `frontend-v2/src/components/section-cards.tsx` — tooltips on metric badges.
- `frontend-v2/src/components/workspace/CompareSheet.tsx` — tooltips on rank labels.
- Global: disabled button styling (likely CSS variable override).
