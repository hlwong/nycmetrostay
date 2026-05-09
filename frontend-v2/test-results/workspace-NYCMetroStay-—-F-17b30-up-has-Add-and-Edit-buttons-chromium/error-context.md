# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: workspace.spec.ts >> NYCMetroStay — Full Stack E2E (Real Backend, Mock Data) >> toolbar button group has Add and Edit buttons
- Location: e2e/workspace.spec.ts:54:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-slot="button-group"]').getByRole('button', { name: 'Add' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('[data-slot="button-group"]').getByRole('button', { name: 'Add' })

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e3]:
    - generic [ref=e6]:
      - generic [ref=e8]:
        - img [ref=e9]
        - generic [ref=e13]: NYCMetroStay
      - generic [ref=e15]:
        - generic [ref=e16]: Navigation
        - list [ref=e18]:
          - listitem [ref=e19]:
            - button "Filters" [ref=e20]:
              - img [ref=e21]
              - generic [ref=e23]: Filters
          - listitem [ref=e24]:
            - button "Scoring" [ref=e25]:
              - img [ref=e26]
              - generic [ref=e27]: Scoring
      - generic [ref=e30]:
        - generic [ref=e31]: Local Cache
        - generic [ref=e32]: Disabled
    - main [ref=e33]:
      - generic [ref=e35]:
        - button "Toggle Sidebar" [ref=e36]:
          - img
          - generic [ref=e37]: Toggle Sidebar
        - generic [ref=e38]:
          - generic [ref=e39]: Apartment search
          - generic [ref=e40]: 2 listings
      - generic [ref=e43]:
        - generic [ref=e47]:
          - generic [ref=e49]:
            - generic:
              - generic:
                - button "49" [ref=e50] [cursor=pointer]:
                  - generic [ref=e52]: "49"
                - button "24" [ref=e53] [cursor=pointer]:
                  - generic [ref=e55]: "24"
            - button "Enter fullscreen" [ref=e57]:
              - img
            - group "Zoom controls" [ref=e59]:
              - button "Zoom in" [ref=e60]:
                - img
              - button "Zoom out" [ref=e61]:
                - img
          - generic [ref=e63]:
            - generic [ref=e66]: Transit
            - generic [ref=e69]: Dining
            - generic [ref=e72]: Shopping
            - generic [ref=e75]: Parks
            - generic [ref=e78]: Health
            - generic [ref=e81]: Pharmacy
          - button "Recenter" [ref=e83]
        - separator [ref=e84]
        - generic [ref=e88]:
          - generic [ref=e89]:
            - generic [ref=e90]:
              - generic [ref=e91]: 2 listings
              - generic [ref=e92]: "Median: $4,650"
              - generic [ref=e93]: "Best: 49"
            - generic [ref=e94]:
              - generic [ref=e95]: 0/3 compared
              - button "Columns" [ref=e96]:
                - img
                - text: Columns
              - generic [ref=e97]:
                - button "Compare" [disabled]
                - button "Add" [ref=e98]:
                  - img
                  - text: Add
                - button "Edit" [disabled]:
                  - img
                  - text: Edit
          - table [ref=e102]:
            - rowgroup [ref=e103]:
              - row "Select all apartments for compare Apartment Status Rent Beds Baths Sqft Transit Score" [ref=e104]:
                - columnheader "Select all apartments for compare" [ref=e105]:
                  - checkbox "Select all apartments for compare" [ref=e106]
                - columnheader "Apartment" [ref=e107]
                - columnheader "Status" [ref=e108] [cursor=pointer]:
                  - generic [ref=e109]:
                    - text: Status
                    - img [ref=e110]
                - columnheader "Rent" [ref=e112] [cursor=pointer]:
                  - generic [ref=e113]:
                    - text: Rent
                    - img [ref=e114]
                - columnheader "Beds" [ref=e116] [cursor=pointer]:
                  - generic [ref=e117]:
                    - text: Beds
                    - img [ref=e118]
                - columnheader "Baths" [ref=e120] [cursor=pointer]:
                  - generic [ref=e121]:
                    - text: Baths
                    - img [ref=e122]
                - columnheader "Sqft" [ref=e124] [cursor=pointer]:
                  - generic [ref=e125]:
                    - text: Sqft
                    - img [ref=e126]
                - columnheader "Transit" [ref=e128]
                - columnheader "Score" [ref=e129] [cursor=pointer]:
                  - generic [ref=e130]:
                    - text: Score
                    - img [ref=e131]
            - rowgroup [ref=e133]:
              - row "Select 145 Bergen St, Brooklyn, NY for compare 145 Bergen St, Brooklyn, NY Toured $3,950 2BR 1.5 980 0m subway / 0m commute 49" [ref=e134] [cursor=pointer]:
                - cell "Select 145 Bergen St, Brooklyn, NY for compare" [ref=e135]:
                  - checkbox "Select 145 Bergen St, Brooklyn, NY for compare" [ref=e136]
                - cell "145 Bergen St, Brooklyn, NY" [ref=e137]:
                  - generic [ref=e139]: 145 Bergen St, Brooklyn, NY
                - cell "Toured" [ref=e140]:
                  - generic [ref=e141]: Toured
                - cell "$3,950" [ref=e142]
                - cell "2BR" [ref=e143]
                - cell "1.5" [ref=e144]
                - cell "980" [ref=e145]
                - cell "0m subway / 0m commute" [ref=e146]
                - cell "49" [ref=e147]:
                  - generic [ref=e148]: "49"
              - row "Select 201 W 72nd St for compare 201 W 72nd St Shortlist $4,650 1BR 1 720 0m subway / 0m commute 24" [ref=e149] [cursor=pointer]:
                - cell "Select 201 W 72nd St for compare" [ref=e150]:
                  - checkbox "Select 201 W 72nd St for compare" [ref=e151]
                - cell "201 W 72nd St" [ref=e152]:
                  - generic [ref=e154]: 201 W 72nd St
                - cell "Shortlist" [ref=e155]:
                  - generic [ref=e156]: Shortlist
                - cell "$4,650" [ref=e157]
                - cell "1BR" [ref=e158]
                - cell "1" [ref=e159]
                - cell "720" [ref=e160]
                - cell "0m subway / 0m commute" [ref=e161]
                - cell "24" [ref=e162]:
                  - generic [ref=e163]: "24"
          - generic [ref=e166]:
            - button "Previous" [disabled]
            - generic [ref=e167]: 1/1
            - button "Next" [disabled]
  - region "Notifications alt+T"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('NYCMetroStay — Full Stack E2E (Real Backend, Mock Data)', () => {
  4  |   test.beforeEach(async ({ page }) => {
  5  |     await page.goto('/');
  6  |     await page.waitForLoadState('networkidle');
  7  |   });
  8  | 
  9  |   // --- Backend health ---
  10 | 
  11 |   test('backend returns health check', async ({ request }) => {
  12 |     const res = await request.get('http://localhost:8000/api/health');
  13 |     expect(res.status()).toBe(200);
  14 |   });
  15 | 
  16 |   // --- Data loading ---
  17 | 
  18 |   test('apartments load from backend into table', async ({ page }) => {
  19 |     const rows = page.locator('table tbody tr');
  20 |     await expect(rows.first()).toBeVisible({ timeout: 10000 });
  21 |     expect(await rows.count()).toBeGreaterThan(0);
  22 |   });
  23 | 
  24 |   test('apartment pins render on map from backend data', async ({ page }) => {
  25 |     const pins = page.locator('.apartment-pin-icon');
  26 |     await expect(pins.first()).toBeVisible({ timeout: 10000 });
  27 |   });
  28 | 
  29 |   test('app loads without console errors', async ({ page }) => {
  30 |     const errors: string[] = [];
  31 |     page.on('console', msg => {
  32 |       if (msg.type() === 'error') errors.push(msg.text());
  33 |     });
  34 |     await page.reload();
  35 |     await page.waitForLoadState('networkidle');
  36 |     expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  37 |   });
  38 | 
  39 |   // --- UI state ---
  40 | 
  41 |   test('POI legend is always visible', async ({ page }) => {
  42 |     await expect(page.locator('text=Parks')).toBeVisible({ timeout: 5000 });
  43 |   });
  44 | 
  45 |   test('no SectionCards or SummaryBar remnants', async ({ page }) => {
  46 |     await expect(page.locator('text=Median rent')).not.toBeVisible();
  47 |   });
  48 | 
  49 |   test('sidebar shows Local Cache with Enabled badge', async ({ page }) => {
  50 |     await expect(page.locator('text=Local Cache')).toBeVisible({ timeout: 5000 });
  51 |     await expect(page.locator('text=Enabled')).toBeVisible();
  52 |   });
  53 | 
  54 |   test('toolbar button group has Add and Edit buttons', async ({ page }) => {
  55 |     const group = page.locator('[data-slot="button-group"]');
  56 |     await expect(group).toBeVisible();
> 57 |     await expect(group.getByRole('button', { name: 'Add' })).toBeVisible();
     |                                                              ^ Error: expect(locator).toBeVisible() failed
  58 |     await expect(group.getByRole('button', { name: 'Edit' })).toBeVisible();
  59 |   });
  60 | 
  61 |   test('Recenter button visible with solid background', async ({ page }) => {
  62 |     const recenter = page.getByRole('button', { name: 'Recenter' });
  63 |     await expect(recenter).toBeVisible();
  64 |     const bg = await recenter.evaluate(el => getComputedStyle(el).backgroundColor);
  65 |     expect(bg).not.toBe('rgba(0, 0, 0, 0)');
  66 |   });
  67 | 
  68 |   test('resizable handle visible with row-resize cursor', async ({ page }) => {
  69 |     const handle = page.locator('[data-slot="resizable-handle"]');
  70 |     await expect(handle).toBeVisible();
  71 |     const cursor = await handle.evaluate(el => getComputedStyle(el).cursor);
  72 |     expect(cursor).toBe('row-resize');
  73 |   });
  74 | 
  75 |   // --- Interactions ---
  76 | 
  77 |   test('select apartment shows popup with data', async ({ page }) => {
  78 |     const firstRow = page.locator('table tbody tr').first();
  79 |     await firstRow.click();
  80 |     await expect(firstRow).toHaveClass(/bg-muted/);
  81 |     await expect(page.locator('.leaflet-popup')).toBeVisible({ timeout: 5000 });
  82 |   });
  83 | 
  84 |   test('double-click on map zooms, no dialog opens', async ({ page }) => {
  85 |     const map = page.locator('.leaflet-container');
  86 |     const box = await map.boundingBox();
  87 |     if (box) {
  88 |       await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  89 |     }
  90 |     await expect(page.locator('[role="dialog"]')).not.toBeVisible();
  91 |   });
  92 | 
  93 |   test('compare button disabled with fewer than 2 selected', async ({ page }) => {
  94 |     const compareBadge = page.locator('text=0/3 compared');
  95 |     await expect(compareBadge).toBeVisible();
  96 |   });
  97 | });
  98 | 
```