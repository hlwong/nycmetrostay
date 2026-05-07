## Context

shadcn/ui provides `TooltipProvider`, `Tooltip`, `TooltipTrigger`, and `TooltipContent` components. They're already imported and wired in the project. Adding tooltips is a matter of wrapping target elements with the components and providing tooltip text.

Disabled buttons currently render with the same visual weight as enabled buttons. shadcn provides built-in disabled styles via `opacity-50` on the `Button` component, but custom button wrappers may not inherit this.

Keyboard shortcuts: Radix components support `aria-keyshortcuts` attribute. Adding visible hints requires rendering `<kbd>` elements or text indicators.

## Goals / Non-Goals

**Goals:**
- Add tooltips to all major interactive elements (collapsible sections, sort dropdown, action buttons, spinbuttons)
- Make disabled vs enabled buttons visually distinct
- Add visible keyboard shortcut hints for sidebar toggle and dialog close
- Add `aria-keyshortcuts` to keyboard-accessible elements

**Non-Goals:**
- Implementing a full keyboard shortcut system with global listeners (too complex for this change)
- Tooltip on every single element — focus on elements identified in the pressure test
- Redesigning the tooltip styling (use shadcn defaults)

## Decisions

### D1: Tooltip priority list

Where tooltips add the most value:
1. **Sidebar collapsible sections** — tooltip explains what each section controls
2. **Sort dropdown** — tooltip on the combobox: "Sort apartments by..."
3. **Map popup buttons** — "Maps" tooltip: "Open in Google Maps", "Commute" tooltip: "Get directions"
4. **Scoring config spinbuttons** — tooltip explains impact: "Higher budget increases match pool"
5. **Status badges** — tooltip explains workflow status meaning
6. **Disabled "Compare" button** — tooltip: "Select exactly 2–3 apartments to compare"

### D2: Disabled button styling — CSS override

Add a global CSS rule or use Tailwind variants: disabled buttons get `opacity-50 cursor-not-allowed`. Override the outline variant's disabled state to ensure visual distinction.

### D3: Keyboard shortcut hints — limited set

Start with just two visible shortcuts:
- `⌘K` or `Ctrl+K` — toggle sidebar
- `Esc` — close active dialog

These are the most universally expected desktop app shortcuts. The hints render as `<kbd>` elements in the sidebar header or near the sidebar toggle.

## Risks / Trade-offs

- **Tooltip proliferation**: Too many tooltips become noise. Mitigation: only add tooltips identified in this change, not every element. Future additions go through separate changes.
- **Disabled button styling**: The outline variant currently has identical disabled/enabled appearance. Override could affect other outline buttons unintentionally. Mitigation: scope to `.btn-outline:disabled` specifically.
