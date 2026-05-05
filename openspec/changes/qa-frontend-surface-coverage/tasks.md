## 1. Generate QA validation tasks

- [ ] 1.1 Create `qa-validation-tasks.md` from spec scenarios in `specs/frontend-qa-coverage/spec.md` using the QA-validation-template.md format (4 phases, ~25 scenarios).

## 2. Execute Phase 1 — Sidebar filter panel

- [ ] 2.1 QA-F01: Search input filters listings
- [ ] 2.2 QA-F02: Sort dropdown reorders listings
- [ ] 2.3 QA-F03: Bedroom radio group filters by bedroom count
- [ ] 2.4 QA-F04: Amenities checkboxes filter by amenities
- [ ] 2.5 QA-F05: Transit and Exclusions buttons expand and collapse

## 3. Execute Phase 2 — Workspace interactions

- [ ] 3.1 QA-W01: Add button opens sheet in create mode
- [ ] 3.2 QA-W02: Edit button opens sheet in edit mode with pre-filled values
- [ ] 3.3 QA-W03: Create form validates required address field
- [ ] 3.4 QA-W04: Edit form saves changes and preserves workspace state
- [ ] 3.5 QA-W05: Cancel button discards changes and closes sheet
- [ ] 3.6 QA-W06: Datatable column headers sort rows on click
- [ ] 3.7 QA-W07: Datatable pagination navigates between pages

## 4. Execute Phase 3 — Compare sheet

- [ ] 4.1 QA-C01: Compare sheet renders 2-panel layout for 2 selected apartments
- [ ] 4.2 QA-C02: Compare sheet renders 3-panel layout for 3 selected apartments
- [ ] 4.3 QA-C03: Focus button selects apartment and closes compare sheet
- [ ] 4.4 QA-C04: Close button dismisses compare sheet

## 5. Execute Phase 4 — Cross-cutting concerns

- [ ] 5.1 QA-X01: Dark theme renders correctly
- [ ] 5.2 QA-X02: Empty state appears when search yields no results
- [ ] 5.3 QA-X03: Toast notifications appear and dismiss for user actions
- [ ] 5.4 QA-X04: Lighthouse audit passes accessibility and best-practices thresholds

## 6. Verify

- [ ] 6.1 Run `cd frontend-v2 && npm run build` — verify zero TypeScript errors.
- [ ] 6.2 Run `rtk openspec validate --type change qa-frontend-surface-coverage` — all spec requirements must pass.

## 7. Commit

- [ ] 7.1 Commit all artifacts and QA report with `test(frontend): backfill QA coverage for sidebar, workspace, compare sheet, and cross-cutting surfaces`
- [ ] 7.2 Update `TODO.md` with shipped reference
