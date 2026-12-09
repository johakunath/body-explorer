import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30_000 });
});

test('loads the model and offers every body system', async ({ page }) => {
  const chips = page.getByRole('navigation').getByRole('button');
  await expect(chips).toHaveCount(8);
  await expect(chips.first()).toHaveText('Skelett');
  await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
});

test('tapping a part opens its card, hiding its system closes it', async ({ page }) => {
  // The skull sits at the top centre of the default view.
  await page.mouse.click(640, 75);
  const card = page.getByRole('complementary');
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading')).not.toBeEmpty();
  await expect(card).toContainText('Skelett');

  await page.getByRole('button', { name: 'Skelett' }).click();
  await expect(card).toBeHidden();
});

test('tapping empty space clears the selection', async ({ page }) => {
  await page.mouse.click(640, 75);
  await expect(page.getByRole('complementary')).toBeVisible();
  await page.mouse.click(1000, 500);
  await expect(page.getByRole('complementary')).toBeHidden();
});

test('switches the interface language', async ({ page }) => {
  await page.getByRole('button', { name: 'Switch to English' }).click();
  await expect(page.getByRole('navigation').getByRole('button').first()).toHaveText('Skeleton');
});

test('works offline after the first visit', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  // Give the service worker time to finish caching the models.
  await page.waitForFunction(async () => {
    const keys = await caches.keys();
    for (const key of keys) {
      const cache = await caches.open(key);
      const requests = await cache.keys();
      if (requests.some((r) => r.url.endsWith('skeleton.glb'))) return true;
    }
    return false;
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('navigation').getByRole('button')).toHaveCount(8, { timeout: 30_000 });
});

test.describe('without a service worker', () => {
  // A service worker would answer from its cache and hide the simulated network failure.
  test.use({ serviceWorkers: 'block' });

  test('retrying after a failed download does not duplicate parts', async ({ page }) => {
    let failed = false;
    await page.route('**/models/heart.glb', (route) => {
      if (failed) return route.continue();
      failed = true;
      return route.abort();
    });
    // Ignore the visit from beforeEach; start again with the failing route in place.
    await page.goto('/');
    await page.getByRole('button', { name: 'Erneut versuchen' }).click({ timeout: 30_000 });
    await expect(page.getByRole('navigation').getByRole('button')).toHaveCount(8, { timeout: 30_000 });

    const batches = await page.evaluate(() => {
      const { viewer } = (window as unknown as { bodyExplorer: { viewer: { model: { root: { children: unknown[] } } } } })
        .bodyExplorer;
      return viewer.model.root.children.length;
    });
    expect(batches).toBe(3);
  });
});
