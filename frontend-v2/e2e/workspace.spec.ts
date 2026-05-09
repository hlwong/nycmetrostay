import { test, expect } from '@playwright/test';

test.describe('NYCMetroStay — Workspace Smoke Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('app loads without errors', async ({ page }) => {
    await expect(page.locator('text=NYCMetroStay')).toBeVisible();
  });

  test('map and table panels render with correct split', async ({ page }) => {
    const mapPanel = page.locator('[data-slot="resizable-panel"]').first();
    const tablePanel = page.locator('[data-slot="resizable-panel"]').last();

    await expect(mapPanel).toBeVisible();
    await expect(tablePanel).toBeVisible();

    const mapHeight = await mapPanel.boundingBox();
    const tableHeight = await tablePanel.boundingBox();
    expect(mapHeight?.height).toBeGreaterThan(200);
    expect(tableHeight?.height).toBeGreaterThan(100);
  });

  test('apartment pins render on map', async ({ page }) => {
    const pins = page.locator('.apartment-pin-icon');
    await expect(pins.first()).toBeVisible({ timeout: 10000 });
  });

  test('select apartment updates table and map', async ({ page }) => {
    const firstRow = page.locator('table tbody tr').first();
    await firstRow.click();
    await expect(firstRow).toHaveClass(/bg-muted/);

    const popup = page.locator('.leaflet-popup');
    await expect(popup).toBeVisible({ timeout: 5000 });
  });

  test('POI legend is always visible', async ({ page }) => {
    const legend = page.locator('text=Transit');
    await expect(legend).toBeVisible({ timeout: 5000 });
  });

  test('resizable handle is visible between panels', async ({ page }) => {
    const handle = page.locator('[data-slot="resizable-handle"]');
    await expect(handle).toBeVisible();
  });

  test('sidebar footer shows Local Cache with status', async ({ page }) => {
    const footer = page.locator('text=Local Cache');
    await expect(footer).toBeVisible({ timeout: 5000 });
  });

  test('DataTable toolbar has Compare, Add, Edit buttons', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Add' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit' })).toBeVisible();
    await expect(page.locator('text=compared')).toBeVisible();
  });

  test('no SectionCards or SummaryBar visible', async ({ page }) => {
    await expect(page.locator('text=Listings')).not.toBeVisible();
    await expect(page.locator('text=Median rent')).not.toBeVisible();
  });

  test('Recenter button visible on map', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Recenter' })).toBeVisible();
  });

  test('double-click on map zooms without opening sheet', async ({ page }) => {
    const map = page.locator('.leaflet-container');
    const box = await map.boundingBox();
    if (box) {
      await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
    }
    await expect(page.locator('[role="dialog"]')).not.toBeVisible();
  });
});
