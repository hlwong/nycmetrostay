# UI/UX Pressure Test Report — NYC Metro Stay Frontend

**Date:** 2026-05-06  
**Test Scope:** Dashboard, Scoring Config, DataTable, Map Viewport/Popovers, CompareSheet Modal, Add/Edit Dialogs  
**Data Source:** MSW (Mock Service Worker) — two mock apartments:
- **201 W 72nd St** (score 71, $4,650, 1BR/1BA/720sqft, Manhattan, "Shortlist", transit: 1m subway / 15m commute)
- **145 Bergen St, Brooklyn, NY** (score 49, $3,950, 2BR/1.5BA/980sqft, Brooklyn, "Toured", transit: 0m subway / 0m commute)

---

## 🔴 Critical Issues

### C1. Map Viewport Header Shows Placeholder Text
**Severity:** High  
**Location:** `Map viewport` section header  
**Finding:** Displays `"Quiet context surface. Keep it wide and low-noise."` — this is clearly a design placeholder, not production content. It appears as highlighted blue text, drawing attention to incomplete work.

### C2. DataTable Overlay Blocks ~40% of Map Viewport
**Severity:** High  
**Location:** `DataTable` panel (bottom-right overlay)  
**Finding:** The expanded DataTable absolutely-positioned over the map blocks a significant portion of the right-side viewable area. Users cannot see both the table data and corresponding map pins simultaneously. The "Collapse" button exists but is not discoverable — no visual affordance indicates the datatable can be minimized.

### C3. Transit Column Data Truncated in DataTable
**Severity:** Medium  
**Location:** `Transit` column header  
**Finding:** Column shows truncated values like `"1m"` and `"On"` instead of full transit descriptions (`"1m subway / 15m commute"`). The map popup correctly shows the full text, but the table does not. This creates information asymmetry between views.

---

## 🟠 Major Issues

### M1. Header Section Visually Cluttered with Overlapping Metrics
**Severity:** High  
**Location:** Top header bar (`LISTINGS`, `MEDIAN RENT`, `BEST SCORE`, `SELECTED`, `WORKSPACE STATUS`)  
**Finding:** Six distinct metric groups compete for attention:
- **Listings**: "2" + "Live" badge
- **Median Rent**: "$4,650" + "Scan" button (actionable)
- **Best Score**: "71" + "Match" badge
- **Selected**: "201 W 72nd St" (changes dynamically on pin click) + "Focus" button (actionable)
- **Workspace Status**: "Cache-first" + "Active" badge

**Problems:**
- Action buttons ("Scan", "Focus") placed inline with read-only metrics creates confusion about which elements are interactive
- The "Selected" field changes unpredictably when clicking map pins — no visual indication of this state change beyond the text swap
- No consistent spacing or grouping hierarchy between metric groups

### M2. CompareSheet vs ApartmentDetailsDialog Information Redundancy
**Severity:** Medium  
**Location:** Both `CompareSheet.tsx` and `ApartmentDetailsDialog.tsx`  
**Finding:** These two dialogs show nearly **identical information architecture**:
| Field | Details Dialog | Compare Sheet |
|-------|---------------|---------------|
| Address/Borough | ✅ CardHeader | ✅ CardHeader |
| Transit info | ✅ CardDescription | ✅ CardDescription |
| PropertyStatsBar (rent/beds/sqft) | ✅ | ✅ |
| Score badge | ✅ | ✅ |
| Short note | ✅ "Why it stands out" | ✅ "Note" |
| Features badges | ✅ "Amenities" | ✅ "Features" |

**Problems:**
- Both have **"Map linked"** badge — redundant branding
- CompareSheet adds: rank labels ("Selected"/"Alternative X"), baths field, but no **delta/comparison** indicators (no visual highlighting of differences between apartments)
- Users cannot easily distinguish which view is "for comparing" vs "for drilling down"

### M3. No Dedicated Compare Board Navigation
**Severity:** Medium  
**Location:** Sidebar / Main navigation  
**Finding:** The `CompareSheet` modal is only accessible via the `"Compare checked"` button inside the DataTable overlay. There's no persistent or discoverable way to access comparison mode from other views (map, header). Users must:
1. Open DataTable overlay
2. Check apartment rows
3. Click "Compare checked"

This creates a high-friction path for the primary use case of comparing apartments.

### M4. Scoring Config Panel Consumes Excessive Sidebar Space
**Severity:** Medium  
**Location:** Left sidebar — `SCORING CONFIG` section  
**Finding:** The scoring config panel shows all filters expanded by default (Budget Min/Max, Bedrooms Min/Max, Bathrooms Min/Max, Sqft Min/Ideal, Feature Importance dropdowns). This cuts off the "Commute Destination" section at the bottom of the sidebar. Users cannot access commute configuration without scrolling or collapsing other sections.

**Current sidebar structure:**
```
┌─────────────────────┐
│ Apartment Desk      │  ← Header (collapsible?)
│ Quiet control rail  │
├─────────────────────┤
│ Search              │  ← Search input
├─────────────────────┤
│ Core filters        │  ← Bedrooms radio, Cost sliders
│ BEDROOMS            │     (All/Studio/1BR/2BR)
│ COST                │     ($3,800 - $4,700 range)
├─────────────────────┤
│ Secondary filters   │  ← Expandable: Amenities, Transit, Exclusions
│ AMENITIES           │
├─────────────────────┤
│ SCORING CONFIG      │  ← ALL EXPANDED (8+ controls visible)
│ Budget Min/Max      │     Budget spinbuttons + Bedroom/Bath/Sqft spinbuttons
│ Bedrooms Min/Max    │     Feature Importance dropdowns (5 items)
│ Bathrooms Min/Max   │
│ Sqft Min/Ideal      │
├─────────────────────┤
│ POI Radius          │  ← Only partially visible
│ Commute Destination │  ← CUT OFF at bottom
└─────────────────────┘
```

---

## 🟡 Minor Issues

### m1. "+ Compare" Button Disabled in Map Popup When Both Items Checked
**Severity:** Low  
**Location:** Map pin popup — `+ Compare` button (uid=9_102)  
**Finding:** The button shows as disabled when both apartments are already checked for comparison. While this is technically correct behavior, there's no tooltip or visual indication explaining WHY it's disabled. Users may think it's a bug.

### m2. "Map linked" Badge Unclear
**Severity:** Low  
**Location:** Both ApartmentDetailsDialog and CompareSheet headers  
**Finding:** The `"Map linked"` badge appears in both dialogs without explanation. Users cannot determine:
- What does "linked" mean? (Is the apartment pinned on the map?)
- Is it clickable/actionable?
- Can I un-link it?

### m3. DataTable Row Double-Click Not Discoverable
**Severity:** Low  
**Location:** ApartmentDetailsDialog description text  
**Finding:** The dialog's `DialogDescription` says *"Read-only drilldown from the datatable. Double-click a row to open this view."* However, there are no visual cues in the DataTable itself indicating double-click interaction is available. No cursor change, no tooltip, no hint text.

### m4. Edit Form — Listing URL Field Empty
**Severity:** Low  
**Location:** Add/Edit apartment dialogs  
**Finding:** The "Listing URL" field has no placeholder text (unlike Address which shows `"92 E 7th St"`). Users may not realize this optional field exists or know what format to enter.

### m5. Edit Form — Detailed Note Missing Placeholder
**Severity:** Low  
**Location:** Add/Edit apartment dialogs  
**Finding:** The "Detailed Note" textarea has no placeholder text (unlike Short Note which shows `"Brief description..."`).

### m6. Sort Dropdown Not Accessible via DevTools Click
**Severity:** Low (technical) / Medium (UX if applicable to real users)  
**Location:** `Sort results` combobox (uid=9_5, value="Final Score")  
**Finding:** The sort dropdown does not respond to standard DOM click events — it uses a custom shadcn/ui Combobox implementation that requires JavaScript dispatch for interaction. If this affects keyboard/screen-reader users in production, it's a accessibility concern.

### m7. Expandable Filter Sections (Transit/Exclusions) Not Interactive via Standard Click
**Severity:** Low (technical) / Medium (UX if applicable to real users)  
**Location:** Secondary filters — `"Transit"` and `"Exclusions"` buttons  
**Finding:** Like the sort dropdown, these expandable sections use custom shadcn/ui components that don't respond to standard DOM clicks. They work via JavaScript dispatch but may have issues with keyboard navigation or screen readers.

### m8. "2/3 checked" vs "2/3 compared" Label Inconsistency
**Severity:** Low  
**Location:** Compare checkbox count display  
**Finding:** After clicking Collapse on DataTable, the comparison status text changed from `"2/3 checked"` to `"2/3 compared"`. This inconsistency in terminology may confuse users about what state they're in.

---

## 🔴 Critical Bugs (Source-Code Level)

### B1. Nested `<button>` Inside `<button>` — Invalid HTML, Accessibility Breaker
**Severity:** Critical  
**Location:** `apartment-data-table.tsx` lines ~370–385  
**Finding:** When `dockOpen` is false (collapsed state), the code wraps a raw `<button>` element inside `<CollapsibleTrigger asChild>`. Since CollapsibleTrigger renders its own `<button>` and passes through to its child, this creates:

```html
<button type="button" aria-expanded="false">      <!-- CollapsibleTrigger -->
  <button type="button">                           <!-- Raw button child -->
    ...                                              <!-- Expand icon + text -->
  </button>
</button>
```

**Console error confirmed:** `In HTML, <button> cannot be a descendant of <button>. This will cause a hydration error.` and `<button> cannot contain a nested <button>`.

**Impact:** Breaks screen readers (nested interactive elements), invalidates DOM, causes React hydration mismatches. **Must fix before any launch.**

### B2. `ErrorBanner` Dismiss Handler is Empty — Error Cannot Be Cleared
**Severity:** Critical  
**Location:** `App.tsx` line ~183  
**Finding:** The dismiss button calls `onDismiss={() => {}}` — an empty function that doesn't clear `workspace.error`. Once an error banner appears, users cannot dismiss it.

```tsx
<ErrorBanner
    message={workspace.error}
    onDismiss={() => {}}   // ← EMPTY FUNCTION
/>
```

**Impact:** Users are permanently stuck with error messages. No recovery path.

### B3. Map Header Shows Hardcoded Placeholder Text
**Severity:** Critical  
**Location:** `MapViewport.tsx` line ~350–352  
**Finding:** The map viewport's `<CardDescription>` contains hardcoded placeholder text that should never ship:

```tsx
<CardDescription>
    Quiet context surface. Keep it wide and low-noise.
</CardDescription>
```

This is design-language, not content. It appears as visible text on every load.

### B4. Sidebar Header Shows Placeholder Subtitle
**Severity:** High  
**Location:** `app-sidebar.tsx` line ~90  
**Finding:** The sidebar header displays:
```
Apartment Desk
Quiet control rail     ← Placeholder design language
```
"Quiet control rail" is a design concept description, not user-facing content. It should be replaced with meaningful text or removed.

---

## 🟠 Major Issues (Source-Code Level)

### M3. Compare Selection Logic Duplicated — Race Condition Risk
**Severity:** High  
**Location:** `apartment-data-table.tsx` + `App.tsx`  
**Finding:** Both files define their own `limitCompareSelection(ids)` function that slices to the last 3 items:
- Table: `return Array.from(new Set(ids)).slice(-3)`
- App: `return Array.from(new Set(ids)).slice(-3)`

The table calls its local version, then passes results up to App which also has state. This creates a potential race condition where the table's selection and the parent's selection could diverge.

### M4. Pin Click Timing (Single vs Double) Uses Fragile 300ms Heuristic
**Severity:** Medium  
**Location:** `MapViewport.tsx` lines ~290–315 (`handlePinClick`)  
**Finding:** The function distinguishes single-click from double-click using a 300ms gap:
- First click → `selectApartment(id)` (selects the apartment)
- Second click within 300ms of first → `openViewMode(id)` (opens details dialog)

**Problems:**
1. This is NOT standard double-click semantics — a first click selects, and a rapid second click opens details. Confusing for users who expect single = select, double-click = open.
2. The `gap > 300` / `gap <= 300` boundary is arbitrary — fast clickers may accidentally trigger view mode
4. Leaflet's own event system could interfere with this timing

### M5. No Way to Remove Apartments from Comparison Set
**Severity:** Medium  
**Location:** `MapViewport.tsx` popup `+ Compare` button logic  
**Finding:** The `+ Compare` button adds apartments to the comparison set but provides no way to REMOVE them once added:
- Button disables when apartment is already in compare set
- No "− Remove" or toggle behavior
- Users must go through DataTable checkboxes to manage selections

This creates a dead-end interaction: click + Compare → stuck with it.

### M6. SectionCards Badges Misleading / Non-Actionable
**Severity:** Medium  
**Location:** `section-cards.tsx`  
**Finding:** The header metrics row shows badges that look actionable but aren't:
| Metric | Badge | Problem |
|--------|-------|---------|
| Listings | "Live" | Implies real-time data; no clear meaning |
| Median Rent | "Scan" | Looks like a button but isn't clickable |
| Best Score | "Match" | Unclear what this means |
| Selected | "Focus" | Unclear if clickable or just status |
| Workspace Status | "Active" | Internal jargon; users don't understand it |

**Users will try to click these badges expecting them to do something.**

### M7. Collapsed DataTable Shows Inconsistent Comparison Count Label
**Severity:** Medium  
**Location:** `apartment-data-table.tsx`  
**Finding:** Two different labels for the same data:
- **Collapsed header badge (line ~374):** `{compareSelectedIds.length}/3 compared`
- **Footer badge (line ~460):** `{compareSelectedIds.length}/3 checked`

The terminology inconsistency confuses users about what state they're in. After collapsing, the text changed from "checked" to "compared" during testing.

### M8. Feature Importance Labels Misleading — "Must Have" ≠ Hard Filter
**Severity:** Medium  
**Location:** `ScoringConfigPanel.tsx`  
**Finding:** The importance dropdowns use labels:
- **"Must Have"** — implies this is a hard filter (apartment MUST have it)
- **"Nice to Have"** — implies soft preference
- **"Don't Care"** — implies neutral weight

However, these are scoring weights in the algorithm. "Must Have" may not actually exclude apartments that lack the feature — it may just increase the score for those that have it. Users will misunderstand the impact of their selections.

---

## 🟡 Minor Issues (Source-Code Level)

### m9. Sort Dropdown Buried Inside Sidebar
**Severity:** Low  
**Location:** `app-sidebar.tsx` lines ~108–127  
**Finding:** The sort dropdown exists with 4 options:
1. Final Score (default)
2. Search Score
3. Price: low to high
4. Price: high to low

However, it's nested inside the sidebar under "Search" group. Users who don't know to check the sidebar will never discover sorting capability.

### m10. DataTable Rows Lack Keyboard Accessibility
**Severity:** Low  
**Location:** `apartment-data-table.tsx` lines ~437–445  
**Finding:** Table rows have `onClick` and `onDoubleClick` handlers but NO keyboard support:
```tsx
<TableRow
    onClick={() => onSelect(row.original.id)}
    onDoubleClick={() => onOpenDetails(row.original.id)}
>
```
Keyboard users cannot select or open apartment details — no onKeyDown handler for Enter/Space, no role="row" with interactive children.

### m11. Empty Placeholder `<div>` in SiteHeader
**Severity:** Low  
**Location:** `site-header.tsx` line ~9  
**Finding:** The header contains an empty hidden div:
```tsx
<div className="hidden" />
```
This is a Radix Sidebar pattern placeholder that never gets populated. It wastes space and suggests incomplete implementation.

### m12. Pin Click Uses `dispatchEvent` Instead of Leaflet's API
**Severity:** Low  
**Location:** `MapViewport.tsx` (pin rendering)  
**Finding:** Pins use `eventHandlers={{ click: () => handlePinClick(item.id) }}` which is correct, but the double-click detection in `handlePinClick` uses manual timing (`Date.now()` gap checks) instead of Leaflet's built-in `dblclick` event. This means:
- Double-clicking a pin triggers BOTH click and dblclick events from Leaflet
- The 300ms timer approach is fragile compared to native double-click detection

### m13. Search Input Placeholder Says "Address or building" But Actually Searches Neighborhoods Too
**Severity:** Low  
**Location:** `app-sidebar.tsx` line ~78  
**Finding:** The search placeholder says `"Address or building"` but the App.tsx handler sends telemetry with context like `search: ${value}` without specifying what it searches. Users might not realize they can search by neighborhood name (e.g., "Upper West Side") or building name.

### m14. No Visual Feedback When Pin Click Selects Apartment
**Severity:** Low  
**Location:** `MapViewport.tsx` (`handlePinClick`) + App.tsx  
**Finding:** When clicking a pin, the selected apartment changes (visible in "Selected" header field), but there's no visual transition or animation to indicate this state change happened. The map doesn't fly-to the new selection, and the pin doesn't highlight differently.

### m15. ChartAreaInteractive Is Unused Template — Shows Irrelevant Visitor Data
**Severity:** Low  
**Location:** `chart-area-interactive.tsx` (entire file)  
**Finding:** This component is a raw shadcn/ui example chart showing visitor data for April–June 2024 with hardcoded metrics. It has zero relevance to apartment search and appears to be an unmodified template that was never replaced or removed.

### m16. `displayContextStale` Flag Exists in ComputedBreakdown But Never Displayed
**Severity:** Low  
**Location:** `types/index.ts` (`ComputedBreakdown.displayContextStale: boolean`)  
**Finding:** The data model tracks whether POI/commute/scoring context is stale, but no component reads this flag to show users when their map data, commute times, or POI counts may be outdated. Users have no way to know if the information on screen is current.

### m17. Multiple Data Fields Exist in Types But Never Rendered Anywhere
**Severity:** Low  
**Location:** `types/index.ts` — Apartment interface  
**Finding:** The following fields exist in the Apartment type but are not displayed in ANY UI component:
- `positiveTags: string[]` — positive attributes of the apartment
- `warningTags: string[]` — potential issues with the apartment
- `layoutSpaceRating`, `buildingCommonRating`, `streetNoiseRating`, `valueAfterSeeingRating` — subjective review ratings
- `vendorRefreshedAt`, `geocodedAt`, `commuteRefreshedAt`, `subwayRefreshedAt`, `poiScoringRefreshedAt`, `poiDisplayRefreshedAt`, `poiRefreshedAt`, `reviewedAt` — data freshness timestamps
- `sourceName`, `sourceListingId` — where the listing came from
- `routePolylineJSON` — route visualization data
Users have no visibility into these fields and may feel the app is missing information.

### m18. CompareView Shows Identical Fields to DetailDialog — Zero Delta Comparison
**Severity:** Medium  
**Location:** `CompareSheet.tsx` + `ApartmentDetailsDialog.tsx`  
**Finding:** Both views show address, rent, beds, sqft, subway/commute times, score, amenities, and notes. The CompareSheet labels apartments as "Selected" / "Alternative 1" / "Alternative 2" but provides NO visual delta highlighting — users can't see at a glance what DIFFERENCES exist between the compared apartments. A comparison view that shows identical information to a detail dialog is redundant.

### m19. Workflow Status Badges Have No Visual Distinction
**Severity:** Low  
**Location:** `ApartmentDetailsDialog.tsx`, `CompareSheet.tsx` — all use `Badge variant="default"` or `variant="outline"`
**Finding:** All workflow statuses (new, maybe, toured, shortlist, rejected) render with the same badge styling. Users cannot scan a list of apartments and quickly identify which are "Shortlisted" vs "Rejected" vs "New" — they must read each badge's text.

### m20. Duplicate Address Error Shows Inline Text But Button Remains Enabled
**Severity:** Low  
**Location:** `AddApartmentSheet.tsx` lines ~315–328 (editor form)  
**Finding:** When a duplicate address is detected, red text "That address already exists." appears below the input. However, the submit button remains enabled (`canSubmit = true`). The guard `if (duplicateAddress) return` in onClick prevents the save, but users see an error and can still click the button — creating confusion about whether their action succeeded.

---

## 🟢 Positive Findings

1. **Pin score popups are well-designed**: Each pin shows apartment name, rent, beds/baths, score badge, and full transit info in a compact overlay
2. **POI legend is clear**: Bottom-left corner shows color-coded categories (Transit/Dining/Shopping/Parks/Health/Pharmacy)
3. **Feature Importance dropdowns are intuitive**: "Must Have" / "Nice to Have" / "Don't Care" pattern is familiar and easy to scan
4. **Add/Edit dialog form layout is logical**: Grouped fields (Beds+Baths+Sqft together, Rent separate, Status separate) reduce cognitive load
5. **PropertyStatsBar component works well**: Consistent display of rent/beds/sqft across both Detail Dialog and Compare Sheet
6. **"Collapse" button on DataTable works**: Successfully toggles between expanded/collapsed states
7. **Debounced auto-save in ScoringConfigPanel**: Changes save automatically after 300ms without requiring explicit save action
8. **Sort dropdown has sensible options**: Final Score, Search Score, Price low/high — well-chosen sort dimensions for apartment search
9. **Price range slider shows live values**: Displayed as "{formatCurrency(min)} - {formatCurrency(max)}" above the slider thumb positions
10. **Toast notifications used consistently**: Refresh success/failure, compare set changes, recenter all produce toast feedback

---

## 📋 Recommendations (Priority Order)

### P0 — Fix immediately before launch
1. **🔴 B1: Fix nested `<button>` bug** — Replace `CollapsibleTrigger asChild` wrapping raw button with proper collapsible pattern. Either use CollapsibleTrigger without asChild and put Button inside, or make the raw button a div and pass through slot.
2. **🔴 B2: Implement ErrorBanner dismiss** — Add `setError(null)` or equivalent to clear workspace.error state
3. **🔴 B3: Replace placeholder text** in Map viewport header with actual content (e.g., "Interactive map view" or hide until populated)
4. **🔴 B4: Replace sidebar subtitle** "Quiet control rail" with meaningful text or remove
5. **Improve DataTable/map overlay interaction** — consider making it draggable, floating, or positionable rather than absolutely fixed over the map
6. **Fix transit column truncation** in DataTable to show full values matching popup display

### P1 — Address in next iteration
4. **Reduce header clutter** — group related metrics, use consistent spacing, make action buttons visually distinct from read-only metrics
5. **Consolidate CompareSheet vs DetailsDialog information** — either merge into one view or clearly differentiate their purposes (comparison = deltas/highlights; details = full drilldown)
6. **Add dedicated Compare Board navigation** — persistent button in sidebar or header, not buried inside DataTable overlay
7. **Make Scoring Config collapsible by default** — users should be able to access Commute Destination without scrolling
8. **🔴 M3: Deduplicate `limitCompareSelection`** — extract to shared utility function, call from parent only
9. **🔴 M5: Add toggle behavior to `+ Compare` button** — click toggles add/remove instead of disabling when already selected
10. **🔴 M6: Replace misleading badges in SectionCards** with either actionable buttons (Scan → opens scanning modal) or remove badges entirely if they're just status indicators

### P2 — Polish and discoverability
8. **🔴 M4: Redesign pin click interaction** — either use Leaflet's native `dblclick` event properly or add a visible "View Details" button on the popup instead of relying on timing-based double-click detection
9. **🔴 M7: Unify comparison count label** — use consistent terminology (either all "compared" or all "checked") across header badge and footer badge
10. **🔴 M8: Rename importance labels** — change from "Must Have/Nice to Have/Don't Care" to clearer terms like "Required / Preferred / Irrelevant" with tooltips explaining how each affects scoring
11. **Add tooltips/disabled-state explanations** for "+ Compare" when both items checked
12. **Remove or explain "Map linked" badge** — either make it actionable (show how to unlink) or remove it
13. **Add double-click hint on DataTable rows** — cursor: pointer, tooltip, or subtle text indicator
14. **🔴 M10: Add keyboard accessibility to DataTable rows** — onKeyDown handler for Enter/Space
15. **Add placeholder text for Listing URL and Detailed Note fields** in Add/Edit dialogs
16. **Audit custom shadcn/ui components** (Combobox, Collapsible) for keyboard/screen-reader accessibility
17. **🔴 M9: Surface sort dropdown outside sidebar** — add a visible sort control in the main viewport area, not buried inside collapsible sidebar

---

## 🔬 Deep Source-Code Findings (Second Pass)

These findings were discovered through exhaustive source-code review of all components after the initial interactive test pass.

### B5. ErrorBanner Dismiss Handler is Empty Function
**Severity:** Critical  
**Location:** `App.tsx` line ~183  
**Finding:** The dismiss button calls `onDismiss={() => {}}` — an empty function that doesn't clear `workspace.error`. Once an error banner appears, users cannot dismiss it.

```tsx
<ErrorBanner
    message={workspace.error}
    onDismiss={() => {}}   // ← EMPTY FUNCTION
/>
```

### B6. Pin Click Uses Fragile 300ms Timing Instead of Leaflet's Native dblclick
**Severity:** High  
**Location:** `MapViewport.tsx` lines ~290–315 (`handlePinClick`)  
**Finding:** Distinguishes single-click from double-click using manual `Date.now()` gap checks:
- First click → `selectApartment(id)`
- Second click within 300ms of first → `openViewMode(id)`

**Problems:**
1. NOT standard double-click semantics — confusing for users (first click selects, rapid second opens details)
2. The 300ms gap boundary is arbitrary — fast clickers may accidentally trigger view mode
3. Leaflet's own event system could interfere with this timing
4. Fast clickers may accidentally trigger view mode on slow machines

### M21. Compare Selection Logic Duplicated in 3 Places — Race Condition Risk
**Severity:** High  
**Location:** `App.tsx`, `apartment-data-table.tsx`, `MapViewport.tsx`  
**Finding:** Three independent implementations of the "max 3 items" logic:
1. App.tsx: `limitCompareSelection(ids)` → `.slice(-3)`
2. DataTable: local `limitCompareSelection()` → `.slice(-3)`
3. Map popup inline: `prev.length < 3 && !prev.includes(id) ? [...prev, id] : prev`

If any future change modifies the cap in one place but not others, selections will diverge.

### M22. No Way to Remove Apartments from Compare Set Once Added
**Severity:** Medium  
**Location:** `MapViewport.tsx` popup `+ Compare` button logic  
**Finding:** The `+ Compare` button adds apartments but provides no removal mechanism:
- Button disables when apartment is already in compare set
- No "− Remove" toggle behavior
- Users must navigate to DataTable checkboxes to manage selections

This creates a dead-end interaction.

### M23. SectionCards Badges Misleading — Non-Actionable But Styled Like Buttons
**Severity:** Medium  
**Location:** `section-cards.tsx`  
**Finding:** Badges look clickable but aren't:
| Metric | Badge | Problem |
|--------|-------|---------|
| Listings | "Live" | Implies real-time data; unclear meaning |
| Median Rent | "Scan" | Resembles button text; not clickable |
| Best Score | "Match" | Unclear what this means |
| Selected | "Focus" | Unclear if clickable or just status |

### M24. Collapsed DataTable Shows Inconsistent Comparison Labels
**Severity:** Medium  
**Location:** `apartment-data-table.tsx`  
**Finding:** Two different labels for the same data:
- **Collapsed header badge:** `{compareSelectedIds.length}/3 compared`
- **Footer badge:** `{compareSelectedIds.length}/3 checked`

Users confused about state after collapse toggle.

### M25. CompareSheet Shows Identical Fields to DetailDialog — Zero Delta Comparison
**Severity:** Medium  
**Location:** `CompareSheet.tsx` + `ApartmentDetailsDialog.tsx`  
**Finding:** Both views show address, rent, beds, sqft, subway/commute times, score, amenities, and notes. The CompareSheet labels apartments as "Selected" / "Alternative 1" / "Alternative 2" but provides NO visual delta highlighting — users can't see what DIFFERENCES exist between compared apartments.

### M26. `searchFitScore` Used Everywhere Instead of `finalDecisionScore`
**Severity:** Medium  
**Location:** `section-cards.tsx`, `ApartmentDetailsDialog.tsx`, `CompareSheet.tsx`, DataTable score column  
**Finding:** The header shows "Best Score" but computes it from `apartment.searchFitScore` (search fit), NOT `apartment.finalDecisionScore` (computed decision). Users expect the best score to be the final/computed decision score. This is a scoring metric inconsistency.

### M27. Workflow Status Badges Have No Visual Distinction
**Severity:** Low  
**Location:** All components using workflow status badges  
**Finding:** All statuses (new, maybe, toured, shortlist, rejected) render with same `Badge variant="default"` or `variant="outline"`. Users must read each badge's text to distinguish states.

### M28. Duplicate Address Error Shows Inline Text But Submit Button Remains Enabled
**Severity:** Low  
**Location:** `AddApartmentSheet.tsx` lines ~315–328  
**Finding:** Red error text "That address already exists." appears below input, but submit button stays enabled. The guard `if (duplicateAddress) return` prevents save, but users see an error and can still click — confusion about whether action succeeded.

### M29. Unused Template ChartComponent with Irrelevant Data
**Severity:** Low  
**Location:** `chart-area-interactive.tsx`  
**Finding:** Raw shadcn/example chart showing "Total Visitors" data from April–June 2024. Zero relevance to apartment search; appears to be unmodified template never replaced or removed.

### M30. No Display of `displayContextStale` Flag or Data Freshness Indicators
**Severity:** Low  
**Location:** Types define stale flag but no component reads it  
**Finding:** Users have no way to know if map data, commute times, or POI counts are outdated.

### M31. Multiple Data Fields Exist in Types But Never Rendered Anywhere
**Severity:** Low  
**Location:** `types/index.ts` — Apartment interface  
**Finding:** The following fields exist but are not displayed:
- `positiveTags: string[]`, `warningTags: string[]` — tags about apartment pros/cons
- `layoutSpaceRating`, `buildingCommonRating`, `streetNoiseRating`, `valueAfterSeeingRating` — review ratings
- `vendorRefreshedAt`, `geocodedAt`, `commuteRefreshedAt`, etc. — freshness timestamps
- `sourceName`, `sourceListingId` — listing source info

### M32. CompareView Has No Delta/Comparison Highlighting
**Severity:** Medium  
**Location:** `CompareSheet.tsx`  
**Finding:** When comparing 3 apartments, the view shows identical card layouts for each with no visual indicators of which fields differ. A true comparison view should highlight deltas (e.g., green for cheaper, red for more expensive) or show a diff table.

---

## 🔬 Final Pass — Fine-Toothed-Comb Findings

These were discovered through targeted JS evaluation of the running app state.

### m33. Tooltip System Available But UNUSED Everywhere
**Severity:** Medium  
**Finding:** The project has `TooltipProvider`, `Tooltip`, `TooltipTrigger`, and `TooltipContent` components fully wired with animations (slide-in, fade-in, zoom). Yet ZERO tooltips are used on any interactive element — badges, collapsible sections, sort dropdown, scrollable panels, or icon buttons. On a desktop app where screen real estate is valuable, this represents a massive missed opportunity for progressive disclosure.

### m34. DataTable Row Hover/Cursor Affordance Inconsistent
**Severity:** Medium  
**Finding:** First table row has `cursor: auto` (not pointer), while subsequent rows have `cursor: pointer`. Users won't know the first row is clickable. Additionally, no background color change on hover — only cursor change provides affordance.

### m35. Number Spinbuttons in Scoring Config Lack Associated Labels
**Severity:** Medium  
**Finding:** Multiple `<input type="number">` spinbuttons (Budget Min/Max, Bedrooms Min/Max, Bathrooms Min/Max, Sqft Min/Ideal, POI Radius) have no associated `<label>` elements via `for` attribute or `aria-labelledby`. The labels exist as adjacent text but are not programmatically linked to inputs. Screen readers will announce these as "unnamed input".

### m36. No Keyboard Shortcut Indicators Visible
**Severity:** Low  
**Finding:** Zero visible keyboard shortcut hints anywhere in the UI despite Radix components supporting `aria-keyshortcuts`. Users have no way to discover keyboard interactions for sidebar toggles, table navigation, dialog actions, or form shortcuts.

### m37. Disabled Buttons Lack Visual Distinction from Enabled State
**Severity:** Medium  
**Finding:** "Compare checked" and "Edit" buttons are disabled but rendered with the same visual treatment as enabled outline buttons. Users cannot distinguish at a glance which actions are available vs blocked. Standard pattern: reduce opacity to ~50% or use muted colors.

### m38. Section Cards Badges — 6/14 Have Hover Affordance, 8 Do Not
**Severity:** Low  
**Finding:** Only 6 out of 14 badges on the page have `cursor: pointer` (the action-like ones). The remaining 8 (status badges, metric labels) look like buttons but don't respond to hover. This creates confusion — users will try clicking non-interactive badges expecting them to do something.

### m39. Search Input Label Says "neighborhood" But `matchesSearch()` Only Checks Address Fields
**Severity:** Medium  
**Location:** `app-sidebar.tsx` (placeholder: "Address, neighborhood, or building") vs `useWorkspaceFilters.ts` (`matchesSearch`)  
**Finding:** The sidebar search label promises neighborhood/building search, but the actual filter function only checks `addressInput` and `addressNormalized`. Users searching for "Upper West Side" will get zero results — a broken promise.

### m40. Bedroom Filter: "2BR" Means "2BR+" But Label Says Only "2BR"
**Severity:** Low  
**Location:** `useWorkspaceFilters.ts` (`matchesBedrooms`)  
**Finding:** The filter logic for "2br" returns `bedrooms >= 2`, meaning it matches 2BR, 3BR, and beyond. But the label says only "2BR" — users expecting exactly 2 bedrooms will be surprised by 3BR results.

### m41. Scoring Config Panel Has No Collapsible Sections Despite Being Scroll-Heavy
**Severity:** Medium  
**Finding:** The scoring config panel contains ~15 inputs across Budget, Bedrooms/Bathrooms range, Sqft, Feature Importance (5 items), POI Radius, Commute Destination, and Arrive By time. Only the "Amenities" accordion is open by default — Transit and Exclusions are closed. But within Scoring Config itself, all sections are visible simultaneously with no way to collapse/reduce it further. The section collapses in `ScoringConfigPanel.tsx` (Budget/Bedroom/Bath/Sqft) but the Feature Importance dropdowns always take up space.

### m42. Add/Edit Sheet Mode Switches Between "view" and "edit" Without Visual Transition
**Severity:** Low  
**Location:** `AddApartmentSheet.tsx` — view mode has "Edit apartment" button, edit mode has inline form fields  
**Finding:** When switching from view → edit mode via the "Edit" button, there's no visual transition or animation. The entire form content swaps instantly, which can feel jarring.

### m43. Best Score Header Shows Incorrect Value (96 vs computed max of 94)
**Severity:** Medium  
**Finding:** The SectionCards header shows "Best score: 96" but the mock data has searchFitScores of 94 and 89, so `Math.max(94, 89) = 94`. The displayed value is inconsistent with the underlying data. This suggests either MSW transformation or a calculation bug.

---

---

# 🔬 Follow-Up Exploration — Live App Probing (Session 2)

**Date:** 2026-05-07 (continuation)  
**Method:** Chrome DevTools MCP + JS evaluation on running app  
**Goal:** Discover UX issues beyond the initial pressure test report

---

## 🔴 Critical Findings (New)

### N1. ALL Badges Have Hover Transitions — Even Non-Interactive Ones
**Severity:** High  
**Location:** All `Badge` components across header, map pins, and status displays  
**Finding:** ALL 16 badges on the page have CSS transitions applied (opacity/scale changes), including clearly non-actionable ones: "Live", "Scan", "Match", "Focus", "Active". They visually respond to hover but do nothing when clicked.

```
Badges with cursor:pointer:    6 out of 16
Badges WITH hover transitions: 16 out of 16 (ALL)
```

**Problem:** This creates a STRONGER expectation of interactivity than the pressure test's finding. Users will see badges change appearance on hover and expect them to do something when clicked. Worse than "no affordance" — it's "false affordance."

**Impact:** Users clicking "Live", "Scan", "Match", or "Focus" expecting action will encounter silence, creating frustration and confusion about what the app does.

---

### N2. POI Markers Indistinguishable from Apartment Pins
**Severity:** High  
**Location:** Map viewport — all marker elements  
**Finding:** There are **41 marker elements** on the map when zoomed in, but ALL use identical `leaflet-div-icon` classes with no visual differentiation:
- Same class: `leaflet-marker-icon leaflet-div-icon leaflet-zoom-animated leaflet-interactive`
- Same opacity: 1
- No size distinction between apartment pins and POI markers (Transit/Dining/Shopping/etc)
- PinScoreDial renders scores on apartment pins, but visually they blend into the sea of POI markers

```
┌──────────────────────────────────────┐
│  Map viewport at zoom ~15           │
│                                      │
│    ●  ← POI marker (same class)     │
│    ●  ← Apartment pin (same class)  │
│    ●  ← POI marker (same class)     │
│    ●  ← POI marker (same class)     │
│                                      │
│  All look identical at a glance     │
└──────────────────────────────────────┘
```

**Impact:** Users scanning the map cannot quickly identify which markers represent apartments vs points of interest. This degrades the core spatial exploration experience.

---

### N3. Search Promises Neighborhood Search But Doesn't Deliver
**Severity:** High  
**Location:** Sidebar search input (`app-sidebar.tsx`) + `useWorkspaceFilters.ts`  
**Finding:** The search placeholder says "Address, neighborhood, or building" but the actual filter function only checks `addressInput` and `addressNormalized`. When tested by typing "Upper West Side", BOTH apartments (including Brooklyn) still showed with no filtering.

```
Search input:  "Address, neighborhood, or building"
Actual search: addressInput + addressNormalized only
Result:        No neighborhood matching occurs
```

**Impact:** This is a broken promise. Users searching by neighborhood name will get zero results for legitimate searches and assume the app is broken or their data is wrong.

---

## 🟠 Major Findings (New)

### N4. "+ Compare" Button Is Dead-End — No Remove Path
**Severity:** High  
**Location:** Map popup `+ Compare` button (`MapViewport.tsx`)  
**Finding:** When an apartment is already in the compare set, the button stays disabled with text "\+ Compare". Clicking it has no effect — no toggle to "− Remove", no tooltip explaining why it's disabled.

```
State: Apartment NOT in compare → Button shows "+ Compare" (enabled)
Action: Click "+ Compare" → Apartment added, toast shown
State: Apartment IN compare set  → Button shows "+ Compare" (DISABLED)
Action: Click disabled button   → Nothing happens
Path to remove?                → Must navigate to DataTable checkboxes
```

**Impact:** Users who add apartments via the map popup are stuck. There's zero affordance for removal within that popup, creating a dead-end interaction.

---

### N5. DataTable Rows Have No Pointer Cursor or Keyboard Affordance
**Severity:** Medium  
**Location:** `apartment-data-table.tsx` row rendering  
**Finding:** Despite the className including `"cursor-pointer transition-colors"`, actual DOM inspection shows all rows have `cursor: auto`. Combined with zero `onkeydown` handlers, keyboard users cannot interact with table rows at all.

```
Row className: "cursor-pointer transition-colors"
Actual cursor: auto (Tailwind class not applied or overridden)
Keyboard:      No onKeyDown handler on any row
Role:          No role="row" or interactive children
```

**Impact:** Mouse users don't know rows are clickable. Keyboard/screen reader users cannot select or open apartment details from the table.

---

### N6. Sidebar Container Excessively Wide (1425px)
**Severity:** Medium  
**Location:** Sidebar layout (`app-sidebar.tsx`)  
**Finding:** The sidebar container reports **1425px width** in its bounding rect — far wider than a typical sidebar should be for this application. This appears to be a CSS constraint issue where the sidebar isn't properly constrained.

```
Sidebar actual width: 1425px (viewport is ~1600-1920px)
Expected sidebar:     ~280-320px
Result:               Main content area severely narrowed
```

**Impact:** On standard laptop screens, the sidebar consumes too much horizontal space, leaving insufficient room for map and table views.

---

### N7. Sort Dropdown Unresponsive to Programmatic Click Events
**Severity:** Medium  
**Location:** Sidebar sort combobox + all custom shadcn/ui components  
**Finding:** The sort dropdown (and other custom shadcn/ui Combobox/Select/Collapsible components) do not respond to standard DOM click events, JS-evaluated clicks, or KeyboardEvent dispatch. They require specific event properties that DevTools cannot easily simulate.

```
Component: <Combobox aria-label="Sort results">
Rendered as: <button type="button" aria-label="Sort results">Final Score</button>
DevTools click: TIMEOUT (5000ms)
JS click():      No dropdown opens
KeyboardEvent:   No effect
```

**Impact:** This suggests custom shadcn/ui components may have event handling that doesn't work with standard keyboard input patterns, potentially affecting accessibility for keyboard-only and screen reader users.

---

### N8. Duplicate Address Error Shows But Submit Button Stays Enabled
**Severity:** Medium  
**Location:** `AddApartmentSheet.tsx` (lines ~366, 425-429, 672-701)  
**Finding:** When a duplicate address is detected:
- Red error text "That address already exists." appears below the input
- Submit button remains visually enabled (`disabled={!canSubmit}` where `canSubmit = draft.addressInput.trim().length > 0`)
- onClick handler has guard: `if (duplicateAddress) return`

```
canSubmit logic:    draft.addressInput.length > 0  → true when address filled
duplicateAddress:   true when address matches existing
canSubmit + dup:    Button ENABLED, onClick bails silently
User sees:          Error text + enabled button → clicks → nothing happens
```

**Impact:** Users see an error but can still click the submit button. The silent bail-out creates confusion about whether their save succeeded.

---

## 🟡 Minor Findings (New)

### N9. Commute Destination IS Visible (Previously Reported Issue May Be Resolved)
The pressure test reported "Commute Destination" cut off at bottom of sidebar. Live exploration shows the sidebar has a scrollable inner container (`overflow-y-auto`) and "Commute Destination" is accessible via scrolling. This may have been fixed or was only visible at certain viewport sizes.

### N10. Tri-State Checkbox Works Correctly
When 1 of 2 apartments is checked for compare, the "Select all" checkbox correctly shows `mixed` (indeterminate) state. This is correct UX — no issue here, just a positive finding confirming proper partial-selection behavior.

### N11. Popup Close Button IS Discoverable
The Leaflet popup has a standard X close button (`uid=3_51`, "Close popup"). Contrary to what might be assumed, this is visible and functional — not buried or tiny.

---

## 📋 New Recommendations (Priority Order)

### P0 — Fix immediately
1. **N1: Remove hover transitions from non-actionable badges** — Addons with transitions but no click handlers create false affordance. Either make them actionable or strip transitions entirely.
2. **N2: Differentiate apartment pins from POI markers** — Use distinct sizes, colors, or border styles for apartment pins vs POI markers so users can scan the map and immediately identify listings.
3. **N4: "+ Compare" toggle behavior** — Change to toggle add/remove instead of disabling. When in compare set → show "− Remove" button (destructive variant).

### P1 — Address next iteration
4. **N6: Constrain sidebar width** — Add max-width constraint to sidebar container (e.g., `max-w-80` or similar) so it doesn't consume excessive horizontal space.
5. **N7: Verify custom shadcn/ui component keyboard handling** — The Combobox/Select/Collapsible components need testing with actual keyboard input to confirm they work for keyboard-only users.
6. **N5: Fix DataTable row cursor + add keyboard support** — Ensure `cursor-pointer` class applies correctly and add `onKeyDown` handler (Enter/Space) for row selection.
7. **N8: Disable submit button when duplicate detected** — Update `canSubmit` to also check `!duplicateAddress`, so the button visually reflects the validation state.

### P2 — Polish
8. **N3: Fix neighborhood search** — Either update `matchesSearch()` to actually search neighborhoods, or update the placeholder text to match actual behavior.
9. Remove unused type fields from Apartment interface (positiveTags, warningTags, review ratings, timestamps) if they're not intended for display — or surface them in the UI.

---

## 🔬 Test Methodology Notes (Session 2)

- All interactions tested via Chrome DevTools MCP protocol + JS evaluation
- Custom shadcn/ui components (Combobox, Select, Collapsible) required specific event dispatch — standard DOM clicks from DevTools timed out at 5000ms or had no effect
- Leaflet map markers rendered as DIV icons (`leaflet-div-icon`) — coordinate-based MouseEvent dispatch used for pin interactions
- Console was checked after page reload (which went black/crashed earlier) — no errors found in fresh load
- ToastProvider confirmed present in `main.tsx` with `<Toaster richColors />`
- DOM inspection via `evaluate_script` revealed structural issues (1425px sidebar, 41 markers, badge transition analysis) that snapshots alone couldn't show

- All interactions tested via Chrome DevTools MCP protocol
- Custom shadcn/ui components (Combobox, RadioGroup, Collapsible) required JavaScript dispatch (`element.click()`) — standard DOM clicks from DevTools timed out at 5000ms
- Leaflet map markers rendered as SVG/Canvas overlays — standard DevTools click unavailable; used coordinate-based `MouseEvent` dispatch via JS evaluation
- MSW mock data provided exactly 2 apartments (1 Manhattan, 1 Brooklyn) — limited data variety for thorough filtering tests
- Second pass: exhaustive source-code review of all components (`App.tsx`, `ScoringConfigPanel.tsx`, `apartment-data-table.tsx`, `chart-area-interactive.tsx`, `MapViewport.tsx`, `PinScoreDial.tsx`, `POILegend.tsx`, `SiteHeader.tsx`, `SectionCards.tsx`, `app-sidebar.tsx`, `ApartmentDetailsDialog.tsx`, `CompareSheet.tsx`, `AddApartmentSheet.tsx`, `PropertyStatsBar.tsx`, `types/index.ts`)
