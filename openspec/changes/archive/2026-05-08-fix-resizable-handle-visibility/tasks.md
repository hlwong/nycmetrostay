## 1. Fix ResizableHandle visibility

- [ ] 1.1 In `ui/resizable.tsx`, change the handle div from `h-6 w-1 rounded-lg bg-border` to `h-8 w-2 rounded-full bg-muted-foreground/30`
- [ ] 1.2 Add `cursor-row-resize` to the separator className for explicit cursor feedback

## 2. Format, type-check, verify

- [ ] 2.1 Run `npx biome check --write src/` in `frontend-v2/`
- [ ] 2.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [ ] 2.3 Verify on `localhost:5173`: resizable handle visible as a thicker bar between map and table, cursor changes to row-resize on hover
