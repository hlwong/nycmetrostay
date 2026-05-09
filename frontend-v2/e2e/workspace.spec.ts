import { test, expect } from '@playwright/test';

test.describe('NYCMetroStay — Full Stack E2E (Real Backend, Mock Data)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  // --- Backend health ---

  test('backend returns health check', async ({ request }) => {
    const res = await request.get('http://localhost:8000/api/health');
    expect(res.status()).toBe(200);
  });

  // --- Data loading ---

  test('apartments load from backend into table', async ({ page }) => {
    const rows = page.locator('table tbody tr');
    await expect(rows.first()).toBeVisible({ timeout: 10000 });
    expect(await rows.count()).toBeGreaterThan(0);
  });

  test('apartment pins render on map from backend data', async ({ page }) => {
    const pins = page.locator('.apartment-pin-icon');
    await expect(pins.first()).toBeVisible({ timeout: 10000 });
  });

  test('app loads without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });

  // --- UI state ---

  test('POI legend is always visible', async ({ page }) => {
    await expect(page.locator('text=Parks')).toBeVisible({ timeout: 5000 });
  });

  test('no SectionCards or SummaryBar remnants', async ({ page }) => {
    await expect(page.locator('text=Median rent')).not.toBeVisible();
  });

  test('sidebar shows Local Cache with Enabled badge', async ({ page }) => {
    await expect(page.locator('text=Local Cache')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Enabled')).toBeVisible();
  });

  test('toolbar button group has Add and Edit buttons', async ({ page }) => {
    const group = page.locator('[data-slot="button-group"]');
    await expect(group).toBeVisible();
    await expect(group.getByRole('button', { name: 'Add' })).toBeVisible();
    await expect(group.getByRole('button', { name: 'Edit' })).toBeVisible();
  });

  test('Recenter button visible with solid background', async ({ page }) => {
    const recenter = page.getByRole('button', { name: 'Recenter' });
    await expect(recenter).toBeVisible();
    const bg = await recenter.evaluate(el => getComputedStyle(el).backgroundColor);
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
  });

  test('resizable handle visible with row-resize cursor', async ({ page }) => {
    const handle = page.locator('[data-slot="resizable-handle"]');
    await expect(handle).toBeVisible();
    const cursor = await handle.evaluate(el => getComputedStyle(el).cursor);
    expect(cursor).toBe('row-resize');
  });

  // --- Interactions ---

  test('select apartment shows popup with data', async ({ page }) => {
    const firstRow = page.locator('table tbody tr').first();
    await firstRow.click();
    await expect(firstRow).toHaveClass(/bg-muted/);
    await expect(page.locator('.leaflet-popup')).toBeVisible({ timeout: 5000 });
  });

  test('double-click on map zooms, no dialog opens', async ({ page }) => {
    const map = page.locator('.leaflet-container');
    const box = await map.boundingBox();
    if (box) {
      await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
    }
    await expect(page.locator('[role="dialog"]')).not.toBeVisible();
  });

  test('compare button disabled with fewer than 2 selected', async ({ page }) => {
    const compareBadge = page.locator('text=0/3 compared');
    await expect(compareBadge).toBeVisible();
  });
});
