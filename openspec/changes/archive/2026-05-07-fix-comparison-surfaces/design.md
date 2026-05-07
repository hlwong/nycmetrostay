## Context

`CompareSheet` and `ApartmentDetailsDialog` are near-identical in structure — both show address, rent, beds/baths/sqft, transit, score, amenities, and notes. The only difference is CompareSheet adds rank labels ("Selected" / "Alternative X"). Users cannot visually distinguish the comparison view from the detail view.

This change is Phase 3B in the implementation plan — it depends on `fix-header-polish` (Ch 3a) which creates the `getStatusBadgeVariant` utility. All core surfaces (DataTable, Map, Sidebar) must be stable before this change runs.

## Goals / Non-Goals

**Goals:**
- Add delta comparison highlighting to CompareSheet
- Make CompareSheet visually distinct from DetailsDialog
- Remove "Map linked" badge
- Apply getStatusBadgeVariant to all dialogs + DataTable status column
- Fix score to finalDecisionScore in dialogs
- Surface tags/ratings/freshness in detail dialog

**Non-Goals:**
- SectionCards header changes (Ch 3a)
- Compare navigation button (Ch 3a)
- Modifying the sidebar or data model

## Decisions

### D1: CompareSheet delta highlighting

Visual indicators:
- Best value (lowest rent) — green text or border highlight
- Best score — bold font weight
- Shared amenities — subdued style (muted text)
- Unique amenities — highlight indicator (e.g., blue dot or badge)

### D2: CompareSheet vs DetailsDialog distinction

CompareSheet gets a more compact card layout (tighter spacing, smaller font for repeated fields). DetailsDialog keeps the fuller, single-apartment focused layout. This makes the two views visually distinct at a glance.

### D3: Unused field surfacing in DetailsDialog

View mode only (read-only). Rendered as:
- `positiveTags` → green badges row
- `warningTags` → amber badges row
- Review ratings → labeled numeric values
- Source info → small text with listing URL if available
- Freshness → amber "Data may be stale" badge when `displayContextStale` is true

### D4: Import getStatusBadgeVariant from Ch 3a

`import { getStatusBadgeVariant } from "@/lib/status-utils"` — this utility must exist before Ch 3b runs.

## Risks / Trade-offs

- **Depends on Ch 3a utility**: If Ch 3a's `getStatusBadgeVariant` signature changes, Ch 3b breaks. Mitigation: Ch 3a must be committed before 3b starts.
- **Unused field surfacing adds dialog height**: Tags + ratings + source = more scroll. Mitigation: these are read-only, compact sections; the dialog already scrolls.
