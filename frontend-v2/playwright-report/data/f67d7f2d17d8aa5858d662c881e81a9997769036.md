# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: workspace.spec.ts >> NYCMetroStay — Workspace Smoke Tests >> no SectionCards or SummaryBar visible
- Location: e2e/workspace.spec.ts:61:3

# Error details

```
Error: expect(locator).not.toBeVisible() failed

Locator: locator('text=Listings')
Expected: not visible
Error: strict mode violation: locator('text=Listings') resolved to 2 elements:
    1) <div class="text-muted-foreground text-xs">2 listings</div> aka locator('header').getByText('listings')
    2) <span data-slot="badge" data-variant="secondary" class="group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-3xl border border-transparent px-2 py-0.5 font-medium text-xs transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 […>2 listings</span> aka getByTestId('_r_d_').getByText('listings')

Call log:
  - Expect "not toBeVisible" with timeout 5000ms
  - waiting for locator('text=Listings')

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
            - button "Enter fullscreen" [ref=e51]:
              - img
            - group "Zoom controls" [ref=e53]:
              - button "Zoom in" [ref=e54]:
                - img
              - button "Zoom out" [ref=e55]:
                - img
          - generic [ref=e57]:
            - generic [ref=e60]: Transit
            - generic [ref=e63]: Dining
            - generic [ref=e66]: Shopping
            - generic [ref=e69]: Parks
            - generic [ref=e72]: Health
            - generic [ref=e75]: Pharmacy
          - button "Recenter" [ref=e77]
        - separator [ref=e78]
        - generic [ref=e82]:
          - generic [ref=e83]:
            - generic [ref=e84]:
              - generic [ref=e85]: 2 listings
              - generic [ref=e86]: "Median: $4,650"
              - generic [ref=e87]: "Best: 96"
            - generic [ref=e88]:
              - generic [ref=e89]: 0/3 compared
              - button "Columns" [ref=e90]:
                - img
                - text: Columns
              - generic [ref=e91]:
                - button "Compare" [disabled]
                - button "Add" [ref=e92]:
                  - img
                  - text: Add
                - button "Edit" [disabled]:
                  - img
                  - text: Edit
          - table [ref=e96]:
            - rowgroup [ref=e97]:
              - row "Select all apartments for compare Apartment Status Rent Beds Baths Sqft Transit Score" [ref=e98]:
                - columnheader "Select all apartments for compare" [ref=e99]:
                  - checkbox "Select all apartments for compare" [ref=e100]
                - columnheader "Apartment" [ref=e101]
                - columnheader "Status" [ref=e102] [cursor=pointer]:
                  - generic [ref=e103]:
                    - text: Status
                    - img [ref=e104]
                - columnheader "Rent" [ref=e106] [cursor=pointer]:
                  - generic [ref=e107]:
                    - text: Rent
                    - img [ref=e108]
                - columnheader "Beds" [ref=e110] [cursor=pointer]:
                  - generic [ref=e111]:
                    - text: Beds
                    - img [ref=e112]
                - columnheader "Baths" [ref=e114] [cursor=pointer]:
                  - generic [ref=e115]:
                    - text: Baths
                    - img [ref=e116]
                - columnheader "Sqft" [ref=e118] [cursor=pointer]:
                  - generic [ref=e119]:
                    - text: Sqft
                    - img [ref=e120]
                - columnheader "Transit" [ref=e122]
                - columnheader "Score" [ref=e123] [cursor=pointer]:
                  - generic [ref=e124]:
                    - text: Score
                    - img [ref=e125]
            - rowgroup [ref=e127]:
              - row "Select 145 Bergen St, Brooklyn, NY for compare 145 Bergen St, Brooklyn, NY Brooklyn Toured $3,950 2BR 1.5 980 4m subway / 28m commute 96" [ref=e128] [cursor=pointer]:
                - cell "Select 145 Bergen St, Brooklyn, NY for compare" [ref=e129]:
                  - checkbox "Select 145 Bergen St, Brooklyn, NY for compare" [ref=e130]
                - cell "145 Bergen St, Brooklyn, NY Brooklyn" [ref=e131]:
                  - generic [ref=e132]:
                    - generic [ref=e133]: 145 Bergen St, Brooklyn, NY
                    - generic [ref=e134]: Brooklyn
                - cell "Toured" [ref=e135]:
                  - generic [ref=e136]: Toured
                - cell "$3,950" [ref=e137]
                - cell "2BR" [ref=e138]
                - cell "1.5" [ref=e139]
                - cell "980" [ref=e140]
                - cell "4m subway / 28m commute" [ref=e141]
                - cell "96" [ref=e142]:
                  - generic [ref=e143]: "96"
              - row "Select 201 W 72nd St for compare 201 W 72nd St Shortlist $4,650 1BR 1 720 1m subway / 15m commute 71" [ref=e144] [cursor=pointer]:
                - cell "Select 201 W 72nd St for compare" [ref=e145]:
                  - checkbox "Select 201 W 72nd St for compare" [ref=e146]
                - cell "201 W 72nd St" [ref=e147]:
                  - generic [ref=e149]: 201 W 72nd St
                - cell "Shortlist" [ref=e150]:
                  - generic [ref=e151]: Shortlist
                - cell "$4,650" [ref=e152]
                - cell "1BR" [ref=e153]
                - cell "1" [ref=e154]
                - cell "720" [ref=e155]
                - cell "1m subway / 15m commute" [ref=e156]
                - cell "71" [ref=e157]:
                  - generic [ref=e158]: "71"
          - generic [ref=e161]:
            - button "Previous" [disabled]
            - generic [ref=e162]: 1/1
            - button "Next" [disabled]
  - region "Notifications alt+T"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('NYCMetroStay — Workspace Smoke Tests', () => {
  4  |   test.beforeEach(async ({ page }) => {
  5  |     await page.goto('/');
  6  |     await page.waitForLoadState('networkidle');
  7  |   });
  8  | 
  9  |   test('app loads without errors', async ({ page }) => {
  10 |     await expect(page.locator('text=NYCMetroStay')).toBeVisible();
  11 |   });
  12 | 
  13 |   test('map and table panels render with correct split', async ({ page }) => {
  14 |     const mapPanel = page.locator('[data-slot="resizable-panel"]').first();
  15 |     const tablePanel = page.locator('[data-slot="resizable-panel"]').last();
  16 | 
  17 |     await expect(mapPanel).toBeVisible();
  18 |     await expect(tablePanel).toBeVisible();
  19 | 
  20 |     const mapHeight = await mapPanel.boundingBox();
  21 |     const tableHeight = await tablePanel.boundingBox();
  22 |     expect(mapHeight?.height).toBeGreaterThan(200);
  23 |     expect(tableHeight?.height).toBeGreaterThan(100);
  24 |   });
  25 | 
  26 |   test('apartment pins render on map', async ({ page }) => {
  27 |     const pins = page.locator('.apartment-pin-icon');
  28 |     await expect(pins.first()).toBeVisible({ timeout: 10000 });
  29 |   });
  30 | 
  31 |   test('select apartment updates table and map', async ({ page }) => {
  32 |     const firstRow = page.locator('table tbody tr').first();
  33 |     await firstRow.click();
  34 |     await expect(firstRow).toHaveClass(/bg-muted/);
  35 | 
  36 |     const popup = page.locator('.leaflet-popup');
  37 |     await expect(popup).toBeVisible({ timeout: 5000 });
  38 |   });
  39 | 
  40 |   test('POI legend is always visible', async ({ page }) => {
  41 |     const legend = page.locator('text=Transit');
  42 |     await expect(legend).toBeVisible({ timeout: 5000 });
  43 |   });
  44 | 
  45 |   test('resizable handle is visible between panels', async ({ page }) => {
  46 |     const handle = page.locator('[data-slot="resizable-handle"]');
  47 |     await expect(handle).toBeVisible();
  48 |   });
  49 | 
  50 |   test('sidebar footer shows Local Cache with status', async ({ page }) => {
  51 |     const footer = page.locator('text=Local Cache');
  52 |     await expect(footer).toBeVisible({ timeout: 5000 });
  53 |   });
  54 | 
  55 |   test('DataTable toolbar has Compare, Add, Edit buttons', async ({ page }) => {
  56 |     await expect(page.getByRole('button', { name: 'Add' })).toBeVisible();
  57 |     await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible();
  58 |     await expect(page.locator('text=compared')).toBeVisible();
  59 |   });
  60 | 
  61 |   test('no SectionCards or SummaryBar visible', async ({ page }) => {
> 62 |     await expect(page.locator('text=Listings')).not.toBeVisible();
     |                                                     ^ Error: expect(locator).not.toBeVisible() failed
  63 |     await expect(page.locator('text=Median rent')).not.toBeVisible();
  64 |   });
  65 | 
  66 |   test('Recenter button visible on map', async ({ page }) => {
  67 |     await expect(page.getByRole('button', { name: 'Recenter' })).toBeVisible();
  68 |   });
  69 | 
  70 |   test('double-click on map zooms without opening sheet', async ({ page }) => {
  71 |     const map = page.locator('.leaflet-container');
  72 |     const box = await map.boundingBox();
  73 |     if (box) {
  74 |       await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  75 |     }
  76 |     await expect(page.locator('[role="dialog"]')).not.toBeVisible();
  77 |   });
  78 | });
  79 | 
```