## 1. Add localStorage probe in App.tsx

- [x] 1.1 In `App.tsx`, add a `useState` initializer that probes localStorage availability (write-then-delete `'__probe__'` key in try/catch) and stores `cacheAvailable: boolean`
- [x] 1.2 Pass `cacheAvailable` as a new prop to `AppSidebar`

## 2. Conditional badge in app-sidebar.tsx

- [x] 2.1 Add `cacheAvailable?: boolean` to `AppSidebarProps` interface
- [x] 2.2 Replace hardcoded `Badge` with conditional: green "Enabled" (`bg-emerald-500`) when true, amber "Disabled" (`bg-amber-500 text-white`) when false or undefined
- [x] 2.3 Remove (already done in fix-map-footer-cleanup) unused `workspaceStatus` prop from AppSidebarProps (if not already done)

## 3. Format, type-check, verify

- [x] 3.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 3.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 3.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 3.4 Verify on `localhost:5173`: sidebar footer shows "Local Cache" + green "Enabled" badge under normal conditions
