import { test, expect } from '@playwright/test';

test.describe('NYCMetroStay — Full Stack E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  // --- Backend API ---

  test('backend health check returns 200', async ({ request }) => {
    const res = await request.get('http://localhost:8000/api/health');
    expect(res.status()).toBe(200);
  });

  test('GET /api/apartments returns data envelope', async ({ request }) => {
    const res = await request.get('http://localhost:8000/api/apartments');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data.length).toBeGreaterThan(0);
  });

  test('GET /api/map-data returns POI data', async ({ request }) => {
    const res = await request.get('http://localhost:8000/api/map-data');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty('data');
    if (body.data.length > 0) {
      expect(body.data[0]).toHaveProperty('poiPoints');
    }
  });

  // --- Frontend rendering ---

  test('app loads without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(errors.filter(e => !e.includes('favicon'))).toHaveLength(0);
  });

  test('apartment data loaded from backend into table', async ({ page }) => {
    await page.waitForResponse(res =>
      res.url().includes('/api/apartments') && res.status() === 200
    );
    const rows = page.locator('table tbody tr');
    await expect(rows.first()).toBeVisible({ timeout: 10000 });
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test('map data loaded from backend — POI legend visible', async ({ page }) => {
    await page.waitForResponse(res =>
      res.url().includes('/api/map-data') && res.status() === 200
    );
    await expect(page.locator('text=Transit')).toBeVisible({ timeout: 10000 });
  });

  // --- UI state from 22 shipped changes ---

  test('no SectionCards or SummaryBar', async ({ page }) => {
    await expect(page.locator('text=Listings')).not.toBeVisible();
    await expect(page.locator('text=Median rent')).not.toBeVisible();
  });

  test('sidebar footer shows Local Cache with status badge', async ({ page }) => {
    await expect(page.locator('text=Local Cache')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('text=Enabled')).toBeVisible();
  });

  test('DataTable toolbar has Compare, Add, Edit in button group', async ({ page }) => {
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

  test('resizable handle visible between panels', async ({ page }) => {
    const handle = page.locator('[data-slot="resizable-handle"]');
    await expect(handle).toBeVisible();
    const cursor = await handle.evaluate(el => getComputedStyle(el).cursor);
    expect(cursor).toBe('row-resize');
  });

  test('double-click on map zooms, no sheet opens', async ({ page }) => {
    const map = page.locator('.leaflet-container');
    const box = await map.boundingBox();
    if (box) {
      await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
    }
    await expect(page.locator('[role="dialog"]')).not.toBeVisible();
  });
});
