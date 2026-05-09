## 1. Delete unused nav/shell files

- [ ] 1.1 Delete `src/components/data-table.tsx` (legacy, replaced by apartment-data-table)
- [ ] 1.2 Delete `src/components/summary-bar.tsx` (removed from App.tsx)
- [ ] 1.3 Delete `src/components/nav-documents.tsx`
- [ ] 1.4 Delete `src/components/nav-main.tsx`
- [ ] 1.5 Delete `src/components/nav-secondary.tsx`
- [ ] 1.6 Delete `src/components/nav-user.tsx`

## 2. Delete unused shadcn/ui components

- [ ] 2.1 Delete `src/components/ui/alert.tsx`
- [ ] 2.2 Delete `src/components/ui/animated-circular-progress-bar.tsx`
- [ ] 2.3 Delete `src/components/ui/avatar.tsx`
- [ ] 2.4 Delete `src/components/ui/breadcrumb.tsx`
- [ ] 2.5 Delete `src/components/ui/chart.tsx`
- [ ] 2.6 Delete `src/components/ui/collapsible.tsx`
- [ ] 2.7 Delete `src/components/ui/drawer.tsx`
- [ ] 2.8 Delete `src/components/ui/empty.tsx`
- [ ] 2.9 Delete `src/components/ui/radio-group.tsx`
- [ ] 2.10 Delete `src/components/ui/tabs.tsx`

## 3. Remove unused export

- [ ] 3.1 In `theme-provider.tsx`, remove `useTheme` export (all consumers use next-themes directly)

## 4. Format, type-check, verify

- [ ] 4.1 Run `npx biome check --write src/` in `frontend-v2/`
- [ ] 4.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [ ] 4.3 Run `npx vitest run`
- [ ] 4.4 Run react-doctor scan — verify dead code count reduced
