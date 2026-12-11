import { expect, test } from '@playwright/test';

test('map boots with Rapier, post-processing, meshoptimizer, and thin outlines', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/map/index.html');
  await page.waitForFunction(() => {
    const state = window.__OPEN_RACE_DIAGNOSTICS__;
    return state?.rapierReady && state?.outlineReady && document.querySelector('#canvas-container canvas');
  }, null, { timeout: 30_000 });

  const diagnostics = await page.evaluate(() => ({
    canvasVisible: Boolean(document.querySelector('#canvas-container canvas')),
    ...window.__OPEN_RACE_DIAGNOSTICS__
  }));
  expect(diagnostics.canvasVisible).toBe(true);
  expect(diagnostics.postProcessingPasses).toBe(3);
  expect(diagnostics.meshOptimization.after).toBeLessThan(diagnostics.meshOptimization.before);
  expect(diagnostics.boundaryColliderCount).toBeGreaterThan(100);
  expect(diagnostics.outlinedMeshCount).toBeGreaterThan(100);

  await page.screenshot({ path: 'test-results/island-overview.png' });

  await page.getByRole('button', { name: 'Drive' }).click();
  await page.locator('#t-gas').dispatchEvent('pointerdown');
  await page.waitForTimeout(750);
  const driveState = await page.evaluate(() => window.__OPEN_RACE_DIAGNOSTICS__.getDriveState());
  await page.locator('#t-gas').dispatchEvent('pointerup');
  expect(driveState.mode).toBe('drive');
  expect(driveState.throttling).toBe(true);
  expect(driveState.speed).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
  await page.screenshot({ path: 'test-results/map-preview.png' });
});
