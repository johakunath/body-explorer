import { expect, test, type Page } from '@playwright/test';

const SYSTEM_COUNT = 12;
/** Model files of the systems that are visible at the start: skeleton, organs, heart, vessels, lymph. */
const INITIAL_BATCHES = 5;

function batches(page: Page): Promise<number> {
  return page.evaluate(() => {
    const { viewer } = (window as unknown as { bodyExplorer: { viewer: { model: { root: { children: unknown[] } } } } })
      .bodyExplorer;
    return viewer.model.root.children.length;
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30_000 });
});

/** The on/off buttons of the systems (each may have a second button that opens its list of parts). */
function chips(page: Page) {
  return page.getByRole('navigation').locator('button[aria-pressed]');
}

function partVisible(page: Page, id: string): Promise<boolean> {
  return page.evaluate((partId) => {
    const { viewer } = (
      window as unknown as { bodyExplorer: { viewer: { model: { isVisible: (id: string) => boolean } } } }
    ).bodyExplorer;
    return viewer.model.isVisible(partId);
  }, id);
}

test('loads the model and offers every body system', async ({ page }) => {
  await expect(chips(page)).toHaveCount(SYSTEM_COUNT);
  const chips_ = chips(page);
  await expect(chips_.first()).toHaveText('Skelett');
  await expect(chips_.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Muskeln', exact: true })).toHaveAttribute('aria-pressed', 'false');
});

test('tapping a part opens its card, hiding its system closes it', async ({ page }) => {
  // The skull sits at the top centre of the default view.
  await page.mouse.click(640, 75);
  const card = page.getByRole('complementary');
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading')).not.toBeEmpty();
  await expect(card).toContainText('Skelett');

  await page.getByRole('button', { name: 'Skelett', exact: true }).click();
  await expect(card).toBeHidden();
});

test('tapping empty space clears the selection', async ({ page }) => {
  await page.mouse.click(640, 75);
  await expect(page.getByRole('complementary')).toBeVisible();
  await page.mouse.click(1000, 500);
  await expect(page.getByRole('complementary')).toBeHidden();
});

test('the mouse wheel zooms towards the pointer', async ({ page }) => {
  const view = () =>
    page.evaluate(() => {
      const { viewer } = (
        window as unknown as {
          bodyExplorer: {
            viewer: {
              camera: { position: { distanceTo: (v: unknown) => number } };
              controls: { target: { x: number; y: number } };
            };
          };
        }
      ).bodyExplorer;
      return { distance: viewer.camera.position.distanceTo(viewer.controls.target), x: viewer.controls.target.x };
    });
  const before = await view();
  // Over the body's left hand, to the right of the centre of the screen.
  await page.mouse.move(775, 440);
  await page.mouse.wheel(0, -600);
  await expect.poll(async () => (await view()).distance).toBeLessThan(before.distance * 0.8);
  // The view moved towards the pointer instead of only towards the centre.
  expect((await view()).x).toBeGreaterThan(before.x + 0.05);
});

test('switches the interface language', async ({ page }) => {
  await page.getByRole('button', { name: 'Switch to English' }).click();
  await expect(chips(page).first()).toHaveText('Skeleton');
});

test('a system that starts hidden is downloaded when it is switched on', async ({ page }) => {
  expect(await batches(page)).toBe(INITIAL_BATCHES);
  const muscles = page.getByRole('button', { name: 'Muskeln', exact: true });
  await muscles.click();
  await expect(muscles).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => batches(page), { timeout: 30_000 }).toBe(INITIAL_BATCHES + 1);

  // Switching it off and on again reuses the download.
  await muscles.click();
  await muscles.click();
  await expect(muscles).not.toHaveAttribute('aria-busy', 'true');
  expect(await batches(page)).toBe(INITIAL_BATCHES + 1);
});

test('the parts of a system can be listed, hidden one by one and shown again', async ({ page }) => {
  await page.getByRole('button', { name: 'Verdauung: Teile anzeigen' }).click();
  const list = page.getByRole('region', { name: 'Verdauung' });
  await expect(list.getByRole('listitem')).toHaveCount(26);
  await expect(page.getByRole('navigation')).toBeHidden();

  // Hide one organ.
  await list.getByRole('button', { name: 'Leber: Ausblenden' }).click();
  expect(await partVisible(page, 'liver')).toBe(false);
  expect(await partVisible(page, 'stomach')).toBe(true);

  // Hide everything, then bring one organ back by tapping its name.
  await list.getByRole('button', { name: 'Alle ausblenden' }).click();
  expect(await partVisible(page, 'stomach')).toBe(false);
  await list.getByRole('button', { name: 'Magen', exact: true }).click();
  await expect(page.getByRole('complementary').getByRole('heading')).toHaveText('Magen');
  expect(await partVisible(page, 'stomach')).toBe(true);
  expect(await partVisible(page, 'liver')).toBe(false);

  // Hiding the selected part closes its card.
  await list.getByRole('button', { name: 'Magen: Ausblenden' }).click();
  await expect(page.getByRole('complementary')).toBeHidden();

  await list.getByRole('button', { name: 'Alle einblenden' }).click();
  expect(await partVisible(page, 'liver')).toBe(true);

  await list.getByRole('button', { name: 'Zurück' }).click();
  await expect(chips(page)).toHaveCount(SYSTEM_COUNT);
});

test('a pair shares one row; tapping it again goes to the other side', async ({ page }) => {
  await page.getByRole('button', { name: 'Nieren und Blase: Teile anzeigen' }).click();
  const kidney = page.getByRole('region', { name: 'Nieren und Blase' }).getByRole('button', { name: 'Niere', exact: true });
  const card = page.getByRole('complementary');
  await kidney.click();
  await expect(card).toContainText('links');
  await kidney.click();
  await expect(card).toContainText('rechts');
});

test('opening the list of a hidden system switches it on', async ({ page }) => {
  await page.getByRole('button', { name: 'Muskeln: Teile anzeigen' }).click();
  const list = page.getByRole('region', { name: 'Muskeln' });
  await expect(list.getByRole('button', { name: 'Schneidermuskel', exact: true })).toBeVisible();
  await expect.poll(() => batches(page), { timeout: 30_000 }).toBe(INITIAL_BATCHES + 1);
  await list.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('button', { name: 'Muskeln', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('searching for a part that was hidden shows it again', async ({ page }) => {
  await page.getByRole('button', { name: 'Abwehr: Teile anzeigen' }).click();
  await page.getByRole('button', { name: 'Milz: Ausblenden' }).click();
  expect(await partVisible(page, 'spleen')).toBe(false);

  const search = page.getByRole('combobox', { name: 'Suchen' });
  await search.fill('milz');
  await search.press('Enter');
  await expect(page.getByRole('complementary').getByRole('heading')).toHaveText('Milz');
  expect(await partVisible(page, 'spleen')).toBe(true);
});

test('search finds a part by its German name and shows it', async ({ page }) => {
  const search = page.getByRole('combobox', { name: 'Suchen' });
  await search.fill('milz');
  await expect(page.getByRole('option').first()).toContainText('Milz');
  await search.press('Enter');

  const card = page.getByRole('complementary');
  await expect(card.getByRole('heading')).toHaveText('Milz');
  await expect(card).toContainText('Lien');
  await expect(search).toHaveValue('');
});

test('choosing a search result switches its system on', async ({ page }) => {
  const muscles = page.getByRole('button', { name: 'Muskeln', exact: true });
  await expect(muscles).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('combobox', { name: 'Suchen' }).fill('schneidermuskel');
  await page.getByRole('option').first().click();

  await expect(page.getByRole('complementary').getByRole('heading')).toHaveText('Schneidermuskel', { timeout: 30_000 });
  await expect(muscles).toHaveAttribute('aria-pressed', 'true');
});

test('search says so when nothing matches', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Suchen' }).fill('xyzzy');
  await expect(page.getByText('Nichts gefunden')).toBeVisible();
});

test('works offline after the first visit, including systems not opened yet', async ({ page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  // Give the service worker time to finish caching every model file.
  await page.waitForFunction(
    async () => {
      let models = 0;
      for (const key of await caches.keys()) {
        const requests = await (await caches.open(key)).keys();
        models += requests.filter((r) => new URL(r.url).pathname.endsWith('.glb')).length;
      }
      return models >= 9;
    },
    undefined,
    { timeout: 45_000 },
  );
  await context.setOffline(true);
  await page.reload();
  await expect(chips(page)).toHaveCount(SYSTEM_COUNT, { timeout: 30_000 });

  const nerves = page.getByRole('button', { name: 'Gehirn und Nerven', exact: true });
  await nerves.click();
  await expect.poll(() => batches(page), { timeout: 30_000 }).toBe(INITIAL_BATCHES + 1);
  await expect(nerves).toHaveAttribute('aria-pressed', 'true');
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
    await expect(chips(page)).toHaveCount(SYSTEM_COUNT, { timeout: 30_000 });
    expect(await batches(page)).toBe(INITIAL_BATCHES);
  });

  test('a search result chosen while its system is still downloading is highlighted', async ({ page }) => {
    await page.route('**/models/muscles.glb', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });
    const muscles = page.getByRole('button', { name: 'Muskeln', exact: true });
    await muscles.click();
    await expect(muscles).toHaveAttribute('aria-busy', 'true');

    await page.getByRole('combobox', { name: 'Suchen' }).fill('schneidermuskel');
    await page.getByRole('option').first().click();

    await expect(page.getByRole('complementary').getByRole('heading')).toHaveText('Schneidermuskel', { timeout: 30_000 });
    const highlights = await page.evaluate(() => {
      const { viewer } = (window as unknown as { bodyExplorer: { viewer: { highlight: unknown[] } } }).bodyExplorer;
      return viewer.highlight.length;
    });
    expect(highlights).toBe(2);
  });

  test('a system that fails to download switches back off and can be tried again', async ({ page }) => {
    let failed = false;
    await page.route('**/models/joints.glb', (route) => {
      if (failed) return route.continue();
      failed = true;
      return route.abort();
    });
    const joints = page.getByRole('button', { name: 'Gelenke und Bänder', exact: true });
    await joints.click();
    await expect(page.getByText('Das konnte nicht geladen werden')).toBeVisible();
    await expect(joints).toHaveAttribute('aria-pressed', 'false');
    expect(await batches(page)).toBe(INITIAL_BATCHES);

    await joints.click();
    await expect.poll(() => batches(page), { timeout: 30_000 }).toBe(INITIAL_BATCHES + 1);
    await expect(joints).toHaveAttribute('aria-pressed', 'true');
  });
});
