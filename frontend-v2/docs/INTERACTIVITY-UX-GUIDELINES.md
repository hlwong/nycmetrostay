# Interactivity & UX Guidelines — NYC Metro Stay Frontend

**Scope:** Desktop-only (1440×900+ viewport). Mobile/responsive is out of scope.  
**Foundation:** All UI components built from shadcn/ui + Radix primitives — do not re-invent wheel, compose existing components.

---

## 1. Interaction Principles

### 1.1 Progressive Disclosure
- **Never show everything at once.** Use collapsible sections (`Collapsible`, `Accordion`) to hide secondary content behind explicit user action.
- Default-open only the section most likely needed first (e.g., Amenities, not Transit).
- Collapsed state must be visually obvious: chevron icon direction, subtle background change, or label text ("Expand" / "Collapse").

### 1.2 Surface Affordance
Every interactive element MUST communicate its interactivity through at least one of these signals:

| Signal | When to Use | Example |
|--------|-------------|---------|
| **Cursor change** (`cursor: pointer`) | All clickable elements — buttons, links, rows, badges that trigger actions | DataTable rows, map pin popups |
| **Hover state** (background/opacity shift) | Elements users will interact with repeatedly | Sidebar items, filter toggles |
| **Icon + text label** | Actions where meaning is unclear from text alone | "Open in Google Maps" with MapPin icon |
| **Color change on hover** | Standard button hover via CVA `hover:` variants | All shadcn Button components |
| **Tooltip** | Elements whose purpose isn't self-evident from label alone | Icon-only buttons, abbreviated badges |

**Rule of thumb:** If a user has to click an element and *then* discover it does something, the affordance is insufficient.

### 1.3 No Silent Actions
Every user-initiated action that changes state MUST produce visible feedback:

| Action Type | Required Feedback | Implementation |
|-------------|-------------------|----------------|
| **State change** (filter toggle, sort change) | Immediate visual update + toast if meaningful | React state → UI re-renders instantly; `toast.success()` for notable changes |
| **Async operation** (API call, save) | Loading spinner/indicator during wait | `useRef` + conditional rendering; show "Saving..." text |
| **Success** (save completed, refresh done) | Toast notification or inline success message | `toast.success("Apartment added.")` |
| **Failure** (save failed, API error) | Error toast + persistent error banner if critical | `toast.error()` + `setError(message)` with dismissible `ErrorBanner` |

### 1.4 Consistent Terminology
Use the same label for the same concept everywhere:

- ✅ **"compared"** — used consistently in header badge, footer badge, and compare set management
- ❌ **"/3 checked" vs "/3 compared"** — never mix these terms for the same state
- ❌ **"Must Have" / "Nice to Have" / "Don't Care"** → rename to **"Required / Preferred / Irrelevant"** with tooltips explaining scoring impact

---

## 2. Feedback Standards

### 2.1 Toast Notifications
- Use `sonner` (already wired via `toast` import) for all user-facing notifications.
- **Success toasts:** Brief, positive, confirm the action completed. `"Apartment added."` not `"Operation successful."`
- **Error toasts:** Specific about what failed. `"Failed to save: address already exists."` not `"Save failed."`
- **Info toasts:** For state changes that don't require acknowledgment. `"Pins hidden."`
- Do NOT use toasts for errors that need persistent attention — use `ErrorBanner` instead (with working dismiss).

### 2.2 Error Banners
- Must have a WORKING dismiss handler (`setError(null)` or equivalent) — never pass empty function.
- Position: top of content area, below header, above main content.
- Style: red border/background with clear error message and dismiss button.

### 2.3 Loading States
- Show `LoadingBanner` during initial data fetch (idle → loading → loaded transitions).
- For per-item operations (refresh single apartment), show inline spinner in the affected row/cell only — not full-page overlay.
- Never leave a blank/empty state without either content or a "No results" message.

### 2.4 Empty States
When filtered data produces zero results:
1. Show a friendly message: `"No apartments match your filters."`
2. Suggest an action: `"Try widening your price range or clearing some filters."`
3. Optionally provide a "Clear all filters" button.

---

## 3. Component Usage Guidelines (shadcn/ui)

### 3.1 Buttons (`@shadcn/button`)
- **Primary actions** (save, add, submit): `variant="default"` — fills container, draws attention.
- **Secondary/tertiary actions** (cancel, close, secondary navigation): `variant="outline"`.
- **Non-destructive destructive** (delete, remove): `variant="destructive"`.
- **Icon-only buttons**: Always include `<span className="sr-only">description</span>` for screen readers.
- **Disabled state**: Use native `disabled` prop — shadcn applies opacity-50 automatically via CVA.

### 3.2 Tooltips (`@shadcn/tooltip`)
**MUST be used on:**
- Icon-only buttons (no text label)
- Abbreviated badges ("Scan", "Match", "Focus" without explanation)
- Collapsible section headers that explain what's hidden inside
- Sort dropdown trigger explaining available options
- Any element whose purpose isn't self-evident from its visible label

**Not used on:**
- Elements with clear text labels (e.g., "Save filter set")
- Form inputs with associated `<label>` elements

### 3.3 Badges (`@shadcn/badge`)
- **Status badges**: Use color-coded variants to distinguish states at a glance:
  - `new` → blue outline
  - `maybe` → yellow/warning
  - `toured` → green
  - `shortlist` → purple/emphasis  
  - `rejected` → red/destructive
- **Metric badges** ("Live", "Scan"): If they're not actionable, remove the button-like styling. Use plain `<span>` with muted text color instead.
- Never use badge as a clickable element without cursor:pointer and hover state — if it looks like a button, make it one.

### 3.4 Tables (`@shadcn/table`)
- All interactive rows: `cursor: pointer` on every row (not just some).
- Hover background change for all rows (consistent opacity shift).
- Keyboard support: Enter/Space to select/open details on focused rows.
- Empty state message when no data matches filters.

### 3.5 Dialogs/Sheets (`@shadcn/dialog`, `@shadcn/sheet`)
- **Detail dialogs** (read-only): Show full drilldown with all available fields.
- **Compare sheets**: Must show delta highlighting between compared items — NOT identical card layouts side-by-side. Highlight differences in green/red.
- **Add/Edit sheets**: Mode transition (view → edit) should have a subtle animation or at minimum not feel jarring.

### 3.6 Accordions (`@shadcn/accordion`)
- Default-open only the most relevant section.
- Each trigger must be clearly clickable with visible affordance.
- Collapsed state should show chevron direction change (▼ → ▲).

---

## 4. Accessibility Requirements (Desktop)

### 4.1 Keyboard Navigation
- **All interactive elements** must be reachable via Tab key in logical order.
- **DataTable rows**: Enter to select, double-click or Shift+Enter to open details.
- **Sidebar controls**: All filters accessible via Tab + Enter/Space.
- **Dialogs**: Escape to close, focus trapped within dialog while open.

### 4.2 Screen Reader Support
- Every form input MUST have an associated `<label>` (via `for` attribute or wrapping `<label>`).
- Icon-only buttons MUST have `<span className="sr-only">description</span>`.
- Dynamic state changes (selected apartment changed, filter applied) should announce via `aria-live="polite"` region.

### 4.3 Focus Management
- Opening a dialog/sheet: focus moves to first interactive element inside.
- Closing a dialog/sheet: focus returns to the trigger element that opened it.
- After form submission: focus stays on relevant element, not lost to body.

---

## 5. Visual Affordance Standards

### 5.1 Hover States
All components must define hover states via CVA or explicit CSS:

```tsx
// Button — handled by shadcn CVA automatically ✅
<Button variant="outline">Hover me</Button>

// Custom interactive element — MUST add hover state explicitly ❌→✅
<div className="hover:bg-muted/50 cursor-pointer transition-colors">Clickable row</div>
```

### 5.2 Active/Pressed States
- Buttons: `active:not-aria-[haspopup]:translate-y-px` (shadcn provides this).
- Table rows: subtle background darkening on click press.
- Map pins: ring highlight when selected (`ring-2 ring-primary`).

### 5.3 Disabled States
- Native `disabled` prop on buttons → shadcn applies opacity-50 automatically ✅
- Custom interactive elements (table rows, cards): must explicitly handle disabled state with reduced opacity or muted colors ❌→✅
- Never leave a disabled button visually identical to an enabled one.

---

## 6. Progressive Disclosure Patterns

### 6.1 Tooltips (Primary Pattern)
Use tooltips for:
- Explaining abbreviated labels ("Scan", "Match" → tooltip explains what they mean)
- Showing keyboard shortcuts (`aria-keyshortcuts` on Radix components)
- Providing context for icon-only actions
- Revealing truncated text on hover

```tsx
<TooltipProvider delayDuration={200}>
  <Tooltip>
    <TooltipTrigger asChild>
      <Badge variant="outline">Scan</Badge>
    </TooltipTrigger>
    <TooltipContent>Click to refresh all apartment data</TooltipContent>
  </Tooltip>
</TooltipProvider>
```

### 6.2 Collapsible Sections
Use for:
- Scoring config sub-sections (Budget, Bedrooms/Bathrooms, Sqft)
- Secondary filters (Amenities, Transit, Exclusions)
- Detail sections in dialogs that aren't always needed

**Rule:** Always have a visible collapse indicator (chevron icon or "Collapse"/"Expand" text).

### 6.3 Expandable Panels
Use for:
- DataTable row detail expansion (click row → show full info below)
- Map pin popups (compact score badge → expanded apartment details)
- Card sections that reveal more on click/hover

---

## 7. Data Display Rules

### 7.1 Consistent Score Display
**CRITICAL:** All score displays must use the SAME metric:
- Header "Best Score" → `finalDecisionScore` (computed decision), NOT `searchFitScore` (intermediate)
- DataTable score column → same as header
- Detail dialog score badge → same as header
- Compare sheet score badge → same as header

If `finalDecisionScore` is unavailable, show fallback chain: `(score ?? "—")`.

### 7.2 Empty/Null Values
- Show em dash (`"—"`) for null/undefined numeric values — never blank or `0`.
- Never show raw JSON strings (e.g., `"{}"` for empty vendorPayloadJSON).
- For arrays that might be empty: show "None" instead of blank space.

### 7.3 Truncation
- Long text fields (addresses, notes): truncate with ellipsis + tooltip showing full text.
- Never silently truncate important data without a way to view the full content.

### 7.4 Formatting Consistency
| Data Type | Format | Example |
|-----------|--------|---------|
| Rent | `Intl.NumberFormat("USD", { maximumFractionDigits: 0 })` | `$4,650` |
| Score numbers | Plain integer, badge styling | `71` (badge) |
| Transit times | `"Xm subway / Ym commute"` format | `"4m subway / 28m commute"` |
| Dates/timestamps | ISO 8601 or relative ("Updated 5 min ago") | — |

### 7.5 Data Freshness Indicators
- If `displayContextStale` is true: show a subtle indicator (e.g., orange dot, "stale" badge).
- Show last-refresh timestamps for critical data (commute, subway, POI) with relative time ("Updated 2h ago").

---

## 8. Animation Guidelines

### 8.1 When to Animate
| Transition | Duration | Easing | Use |
|------------|----------|--------|-----|
| Collapsible open/close | 150ms | ease-out | Accordion, collapsible sections |
| Dialog/sheet enter/exit | 200ms | ease-in-out | Add/Edit sheets, detail dialogs |
| Toast appear/disappear | 300ms | ease-out | Notification toasts |
| Hover state change | 150ms | ease | Button hovers, card hovers |
| Tooltip show/hide | 100ms | linear | Tooltip content fade-in/out |

### 8.2 When NOT to Animate
- Data table row selection (instant)
- Filter application (instant re-render)
- Sort order change (instant re-render)
- Number value changes (instant)

### 8.3 Performance Constraints
- Avoid animating layout properties (width, height, margin). Use `transform` and `opacity` only.
- Keep animation frame budget under 16ms for smooth 60fps.
- No animations during loading state — skip transitions entirely.

---

## 9. Desktop-Specific Patterns

### 9.1 Keyboard Shortcuts (Discovery)
Since this is a desktop app, keyboard shortcuts are valuable:
- **Escape**: Close any open dialog/sheet/popover
- **Enter**: Confirm/submit focused form element
- **Shift+Enter**: Open detail view from table row
- **Ctrl+F / Cmd+F**: Focus search input
- **?** or `/`: Show available keyboard shortcuts overlay

**Discovery:** Never hide keyboard shortcuts without a way to discover them. Show at least one visible hint (e.g., `[⌘F]` in button tooltip).

### 9.2 Hover Interactions
Desktop users expect hover feedback:
- All interactive cards/buttons should change appearance on hover
- Map pins should slightly enlarge or brighten on hover over their area
- Table rows should highlight on hover for row identification

### 9.3 Right-Click / Context Menu
Consider adding context menus for common actions on map pins and table rows:
- Pin right-click → "Add to compare", "Open in Maps"
- Row right-click → "Edit apartment", "Add to compare"

---

## 10. Anti-Patterns (Never Do These)

### ❌ Never
| Pattern | Why | Fix |
|---------|-----|-----|
| Empty dismiss handlers (`() => {}`) | Error banners become permanent blockers | Always clear state: `setError(null)` |
| Placeholder text in production | "Quiet control rail" leaks design language to users | Replace with real content or hide until populated |
| Duplicate logic across components | Race conditions when one copy updates | Extract shared utility function |
| Inconsistent terminology for same concept | Confuses users about state | Audit all labels, unify naming |
| Non-actionable badges styled like buttons | Users click expecting action | Either make them actionable or remove button styling |
| Using wrong score metric across views | "Best Score" shows intermediate instead of final | Use `finalDecisionScore` everywhere consistently |
| Comparing identical card layouts side-by-side | Zero delta value in compare view | Add visual diff highlighting (green/red) for differences |
| Missing label associations on inputs | Screen readers can't announce fields | Always use `<label htmlFor="id">` or `aria-label` |

---

## 11. Quick Reference: Component Decision Tree

```
Need a button? → shadcn/button ✅
Need a dialog? → shadcn/dialog ✅ (full-screen)
Need a slide-out panel? → shadcn/sheet ✅ (side panel)
Need a collapsible section? → shadcn/accordion or @radix-ui/collapsible ✅
Need a tooltip? → shadcn/tooltip ✅ (ALWAYS use on icon-only or abbreviated elements)
Need a dropdown menu? → shadcn/dropdown-menu ✅
Need a select/filter? → shadcn/select ✅
Need a table? → shadcn/table + tanstack-table ✅
Need a slider? → shadcn/slider ✅
Need a badge/tag? → shadcn/badge ✅ (but ensure consistent variant usage)
Need a toast notification? → sonner/toast ✅ (already wired)

NEVER build custom: buttons, dialogs, tooltips, selects, tables, sliders, badges.
ALWAYS compose from existing components.
```

---

## 12. Review Checklist Before Shipping UI Changes

- [ ] All interactive elements have visible affordance (cursor:pointer, hover state, or icon+label)
- [ ] Tooltips used on all icon-only buttons and abbreviated labels
- [ ] Error banners have working dismiss handlers (not empty functions)
- [ ] Score metrics are consistent everywhere (all use `finalDecisionScore`)
- [ ] Terminology is unified across views (no "checked" vs "compared")
- [ ] Disabled elements are visually distinct from enabled ones
- [ ] All form inputs have associated labels (`for` attribute or `aria-label`)
- [ ] Loading states show meaningful content, never blank space
- [ ] Empty filter results show friendly message with suggested action
- [ ] No placeholder/design language text visible in production UI
- [ ] Compare view shows delta highlighting, not identical card layouts
- [ ] Keyboard navigation works for all interactive elements
- [ ] Toast notifications provide specific messages (not generic "Done")
