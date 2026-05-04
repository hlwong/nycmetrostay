# QA Validation Task Template — Chrome DevTools MCP

**Last updated:** 2026-05-04 (Unix: 1746400920)  
**Scope:** Desktop-only testing. No mobile viewport emulation needed.  
**Full tool inventory:** openspec/QA-mcp-tool-survey.md (25 tools surveyed against NYCMetroStay frontend)

---

## Purpose
This template generates a Chrome DevTools MCP-based QA validation task list from any OpenSpec change's spec files. It should be created automatically when an `openspec-propose` skill runs for changes that affect frontend user interactions or end-to-end flows.

---

## When to Generate QA Tasks

Create `qa-validation-tasks.md` for ANY change where:
- Spec requirements mention **user-facing UI elements** (click, tap, drag, hover, keyboard input)
- Spec requirements describe **state transitions** triggered by user actions
- Spec requirements involve **end-to-end flows** spanning multiple components/tabs/views
- Proposal or design mentions **frontend components**, **workspace shells**, or **interaction patterns**

Do NOT generate for:
- Backend-only changes (API endpoints, database migrations)
- Type-only changes with no interaction scenarios
- Documentation/config-only changes

---

## Chrome DevTools MCP Tool Inventory (25 Tools)

### Navigation & Page Management (5 tools)
| Tool | Purpose | Use Case |
|------|---------|----------|
| `navigate_page` | Go to URL, back/forward/reload | Load spec target page; reload before test run |
| `list_pages` | List open browser pages | Verify correct tab is active |
| `select_page` | Select a page as context for future calls | Switch between tabs/pages |
| `close_page` | Close a page (last page protected) | Clean up test artifacts |
| `new_page` | Open new tab with URL | Open spec-specific pages (dialogs, detail views) |

### Page Inspection & Capture (2 tools)
| Tool | Purpose | Use Case |
|------|---------|----------|
| `take_snapshot` | Full a11y tree with unique uids for every element | Baseline state; post-interaction comparison; find click targets |
| `take_screenshot` | Screenshot page or specific element (png/jpg/webp) | Visual evidence for spec verification; before/after diffs |

### DOM Interaction (8 tools)
| Tool | Purpose | Use Case |
|------|---------|----------|
| `click` | Click element by uid (supports dblClick=true) | Single/double-click interactions; checkbox toggles; button presses |
| `hover` | Hover over element by uid | Verify hover states, tooltips, expanded regions |
| `drag` | Drag uid-to-uid via pointer events | DOM-based drag-and-drop (not canvas/SVG — see note below) |
| `fill` | Type text into input/select/combobox | Fill form fields, search inputs, dropdown selections |
| `type_text` | Type text into focused element | Append to existing values (keyboard-style typing) |
| `press_key` | Press key or key combination | Keyboard shortcuts, Enter submission, arrow keys |
| `fill_form` | Batch-fill multiple elements at once | Reset/clear multiple fields simultaneously |
| `wait_for` | Wait for text to appear on page | Handle async state changes; debounce wait times |

### Console & Network (4 tools)
| Tool | Purpose | Use Case |
|------|---------|----------|
| `list_console_messages` | List console messages with filtering | Runtime error detection during spec execution |
| `get_console_message` | Get specific message by msgid | Deep-dive into console issues; get fix suggestions |
| `list_network_requests` | List all network requests with status codes | Verify API calls, tile loading, resource integrity |
| `get_network_request` | Inspect request/response headers and body | Check request details for network-related specs |

### Dialog Handling (1 tool)
| Tool | Purpose | Use Case |
|------|---------|----------|
| `handle_dialog` | Accept or dismiss browser dialogs | Close spec-triggered modals, alerts, confirmations |

### Emulation (6 parameter groups in 1 tool)
| Parameter | Values | Use Case |
|-----------|--------|----------|
| `colorScheme` | dark / light / auto | Dark theme verification; visual spec testing |
| `networkConditions` | Offline / Slow 3G / Fast 3G / Slow 4G / Fast 4G | Network throttling for degraded experience testing |
| `cpuThrottlingRate` | 1-20 (rate multiplier) | CPU slowdown simulation; performance stress testing |
| `viewport` | `<width>x<height>x<dpr>[,mobile][,touch][,landscape]` | Responsive layout testing (**out of scope** per project — desktop only) |
| `geolocation` | `N40.712W-73.998` format | Location spoofing (**format parsing issue** — use evaluate_script workaround) |
| `userAgent` | Custom UA string | Browser fingerprint testing |

### Performance & Auditing (4 tools)
| Tool | Purpose | Use Case |
|------|---------|----------|
| `lighthouse_audit` | Accessibility, Best Practices, SEO scores (snapshot or navigation mode) | Visual/perf baseline for UI specs; accessibility compliance |
| `performance_start_trace` | Record performance trace with auto-stop | LCP/CLS/resource timing analysis for spec-critical paths |
| `performance_stop_trace` | Stop active performance trace | End trace recording |
| `performance_analyze_insight` | Analyze specific insight from trace (LCPBreakdown, CLSCulprits, etc.) | Deep-dive into performance bottlenecks identified by Lighthouse/traces |

### JavaScript Execution (1 tool)
| Tool | Purpose | Use Case |
|------|---------|----------|
| `evaluate_script` | Execute JS function in page context with optional args | Synthetic event dispatching; DOM/CSS var inspection; React state inference via rendered output |

---

## How to Generate Tasks from Spec Files

### Step 1: Read all spec.md files in the change's `specs/` directory

### Step 2: Extract scenarios using interaction keyword detection

For each requirement block, look for these **interaction keywords** in requirements and scenarios:
- `click`, `double-click`, `right-click`, `tap`, `hover`, `drag`, `swipe`
- `keyboard`, `press`, `type`, `input`, `enter key`, focus
- `switch tab`, `toggle`, `checkbox`, `select row/pin/item`
- `open`, `close`, `slide-over`, `drawer`, `dialog`, `sheet`
- `toast`, `notification`, `badge`, `label`, `render`, `display`
- `filter`, `search`, `sort`, `expand`, `collapse`

Each matched scenario becomes one QA task.

### Step 3: Map each scenario to specific MCP tools

| Interaction Type | Primary Tool(s) | Fallback/Supplement |
|------------------|-----------------|--------------------|
| Click/tap (DOM) | `click(uid)` + `take_snapshot` diff | `evaluate_script` with MouseEvent for canvas elements |
| Double-click | `click(uid, dblClick=true)` | Same as click |
| Keyboard input | `press_key`, `type_text` | `fill` for immediate value set (bypasses debounce) |
| Form entry | `fill_form(uids)` batch or `fill(uid, val)` | `evaluate_script` for validation after fill |
| Hover state | `hover(uid)` + `take_snapshot` before/after | — |
| Drag (DOM elements) | `drag(from_uid, to_uid)` | — |
| Drag (canvas/SVG like Leaflet) | `evaluate_script` with synthetic MouseEvent dispatching | `click` → wait → screenshot for verification |
| Tab/page switching | `navigate_page(url/type=reload)` | `select_page(pageId)`, `list_pages()` |
| State verification | `take_snapshot` (a11y tree diff), `evaluate_script` | DOM/CSS var inspection; rendered value changes |
| Visual evidence | `take_screenshot` | `lighthouse_audit` for perf/accessibility baseline |
| Network verification | `list_network_requests`, `get_network_request(reqid)` | — |
| Console/error detection | `list_console_messages(types=[error,warn])`, `get_console_message(msgid)` | — |
| Dialog/modal handling | `handle_dialog(action=dismiss/accept)` | `evaluate_script` to trigger alert/dialog first |
| Dark theme test | `emulate(colorScheme='dark')` → take_screenshot | Compare light vs dark visual rendering |

### Canvas/SVG Drag Note
The `chrome_devtools_drag` tool requires uids from the a11y tree. Canvas-rendered elements (Leaflet map tiles, SVG markers) are **not** in the a11y tree. For these cases:
```javascript
// Use evaluate_script with synthetic pointer events
container.dispatchEvent(new MouseEvent('mousedown', { clientX, clientY }));
for (let i = 1; i <= N; i++) container.dispatchEvent(
  new MouseEvent('mousemove', { clientX: cx + i*3, clientY: cy + i*2 })
);
container.dispatchEvent(new MouseEvent('mouseup', { clientX: endX, clientY: endY }));
```

---

### Step 4: Generate task structure

```markdown
### QA-XX: [Short description matching scenario]
  Source: <spec-file-path> → "<requirement name>" → "<scenario name>"
  Interaction type: click/drag/input/keyboard/mouse/visual/emulation/perf
  MCP tools: <list specific tools, e.g., "take_snapshot, click(uid), evaluate_script, take_screenshot">
  Steps:
    1. Navigate to localhost:5173 (or reload if already loaded)
    2. [Specific interaction step using MCP tool]
    3. Wait [N ms for animation/debounce — use wait_for with reasonable timeout]
    4. <verification_tool> → verify state change (snapshot diff, evaluate_script JS check)
    5. take_screenshot → capture evidence
  Expected: [Exact spec requirement text]
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL
```

### Step 5: Group into phases

Group tasks by the logical user flow, not by spec file order:
1. **Phase N — [Capability name]**: All interactions for a single feature area
2. Tasks numbered sequentially within each phase (QA-01, QA-02, ...)
3. Total count across all phases at end of file

---

## Standard MCP Execution Patterns

### Click interaction test
```
chrome_devtools_take_snapshot → identify element uid
chrome_devtools_click(uid) → perform click
Wait 500ms (animation/debounce)
chrome_devtools_evaluate_script → verify state change via DOM/CSS inspection
chrome_devtools_take_screenshot → capture evidence
```

### Double-click test
```
chrome_devtools_take_snapshot → identify element uid
chrome_devtools_click(uid, dblClick=true) → double-click
Wait 500ms (sheet animation time)
chrome_devtools_take_snapshot → verify new dialog/modal appeared in tree
chrome_devtools_take_screenshot → capture evidence
```

### Form input test
```
chrome_devtools_take_snapshot → find input element uid
chrome_devtools_fill(uid, value) → type into field
Wait 300ms (debounce time for search/filter) OR use reload to bypass
chrome_devtools_evaluate_script → verify filtered result count in DOM
chrome_devtools_take_screenshot → capture evidence
```

### Tab switch test
```
chrome_devtools_take_snapshot → find tab element uid
chrome_devtools_click(uid) → click target tab
Wait 1000ms (map initialization time)
chrome_devtools_evaluate_script → verify new content loaded (e.g., Leaflet container exists)
chrome_devtools_take_screenshot → capture evidence
```

### Canvas/SVG drag test (Leaflet map pan)
```
chrome_devtools_take_snapshot → baseline state
chrome_devtools_evaluate_script → dispatch mousedown→mousemove×N→mouseup on leaflet-container
Wait 500ms (map rendering time)
chrome_devtools_take_screenshot → compare before/after visual position change
chrome_devtools_take_snapshot → verify any associated state preserved
```

### Hover test
```
chrome_devtools_take_snapshot → baseline state with uid
chrome_devtools_hover(uid) → hover target element
Wait 100ms (hover animation time)
chrome_devtools_take_snapshot → verify tooltip/expanded region appeared
chrome_devtools_take_screenshot → capture evidence
```

### Dark theme test
```
chrome_devtools_emulate(colorScheme='dark')
chrome_devtools_take_screenshot → dark mode visual evidence
chrome_devtools_take_snapshot → verify text contrast, element visibility in tree
chrome_devtools_emulate() → clear emulation for next tests
```

---

## Failure Tracking Format

For any FAIL verdict, record:

1. **Spec says:** _(exact text from spec requirement or scenario)_
2. **What happened:** _(description of actual behavior observed via DOM snapshot + screenshot)_
3. **Evidence:** screenshot file path + relevant DOM snapshot excerpt
4. **Console errors:** list of `chrome_devtools_list_console_messages` output if any errors present
5. **Root cause hypothesis:** (if identifiable from console/DOM state)

---

## Summary Report Template

After executing all tasks, produce:

```markdown
=== QA VALIDATION REPORT ===
Write time (Unix): [timestamp]
Date: [YYYY-MM-DD]
Change: <change-name>
Frontend URL: http://localhost:5173/
Viewport: Desktop only

Phase 1 — [capability name]: X/N PASS
Phase 2 — [capability name]: X/N PASS
...

TOTAL: X/Y scenarios passed, Z failed, W NOT TESTED/BLOCKED

=== FAILURES ===
[QA-XX] Scenario description:
  Spec says: <exact spec text>
  What happened: <actual behavior>
  Evidence: screenshot path + DOM snapshot excerpt
  Console errors: [list if any]
  Root cause hypothesis: <if identifiable>
  MCP tools used: <list of tools that were attempted>

=== RECOMMENDATIONS ===
1. Fix QA-XX by addressing root cause...
2. Consider updating spec to match actual behavior if intentional...
3. Add Playwright/Vitest smoke test for recurring failure patterns...
```

---

## Tool Usage Best Practices

### Snapshot Diffing Over Direct State Inspection
React fiber internals (`__reactFiber$*`) are not accessible from `evaluate_script`. Always infer state changes by comparing before/after snapshots (DOM attribute values, CSS variables like `--percent-to-deg`, checked states).

### Debounce Handling
`wait_for` can timeout on debounced inputs. Workarounds:
1. Reload page between interactions (`navigate_page(type=reload)`)
2. Use `fill(uid, '')` to clear and let user retype (bypasses debounce if input triggers on change event)
3. Set reasonable timeout (5000-10000ms for search filters)

### Canvas/SVG Elements
Leaflet map canvas/SVG, custom SVG charts, and similar rendered content are NOT in the a11y tree. Use `evaluate_script` with synthetic pointer events instead of `chrome_devtools_drag`.

### Screenshot Naming Convention
Use spec-scenario IDs for traceability: `qa-XX-before.png`, `qa-XX-after.png`.

---

**Template version:** 2026-05-04 (enhanced with full MCP tool inventory)  
**Tool survey reference:** openspec/QA-mcp-tool-survey.md (all 25 tools tested against NYCMetroStay frontend)
