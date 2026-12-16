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

/** The female body is switched off for visitors; `?frau` shows it. */
async function openFemalePreview(page: Page, hash = '') {
  await page.goto(`/?frau${hash}`);
  await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30_000 });
}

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

test('switches the interface language, then to Latin names', async ({ page }) => {
  await page.getByRole('button', { name: 'Switch to English' }).click();
  await expect(chips(page).first()).toHaveText('Skeleton');

  await page.getByRole('button', { name: 'Show Latin names' }).click();
  // Latin names come with the German interface.
  await expect(chips(page).first()).toHaveText('Skelett');
  await page.evaluate(() => (window as unknown as { bodyExplorer: { select(id: string): void } }).bodyExplorer.select('liver'));
  await expect(page.getByRole('heading', { name: 'Hepar' })).toBeVisible();
  await expect(page.getByText('Leber', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Deutsche Namen zeigen' }).click();
  await expect(page.getByRole('heading', { name: 'Leber' })).toBeVisible();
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

test('the skin is solid on its own and see-through over other systems', async ({ page }) => {
  const shellSolid = () =>
    page.evaluate(
      () => (window as unknown as { bodyExplorer: { viewer: { model: { shellSolid: boolean } } } }).bodyExplorer.viewer.model.shellSolid,
    );
  await page.getByRole('button', { name: 'Haut', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Haut', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await shellSolid()).toBe(false);

  for (const chip of await chips(page).all()) {
    if ((await chip.textContent())?.trim() !== 'Haut' && (await chip.getAttribute('aria-pressed')) === 'true') await chip.click();
  }
  await expect.poll(shellSolid).toBe(true);

  await page.getByRole('button', { name: 'Skelett', exact: true }).click();
  await expect.poll(shellSolid).toBe(false);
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

  test('switching back before the other body has arrived keeps the first body, also after a reload', async ({ page }) => {
    await openFemalePreview(page);
    await page.route('**/models/female.glb', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    // Listen first: on a slow machine the file can arrive before the second click is done.
    const arrived = page.waitForResponse('**/models/female.glb');
    await page.getByRole('radio', { name: 'Frau' }).click();
    await page.getByRole('radio', { name: 'Mann' }).click();
    await arrived;
    await page.waitForTimeout(300);
    await expect(page.getByRole('radio', { name: 'Mann' })).toHaveAttribute('aria-checked', 'true');
    expect(await partVisible(page, 'prostate')).toBe(true);

    await page.unroute('**/models/female.glb');
    await page.reload();
    await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('radio', { name: 'Mann' })).toHaveAttribute('aria-checked', 'true');
  });

  test('a bone tapped while the other body is downloading becomes its twin', async ({ page }) => {
    await openFemalePreview(page);
    await page.route('**/models/female.glb', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.getByRole('radio', { name: 'Frau' }).click();
    // The male pelvis is still on screen and can be tapped.
    await page.evaluate(() =>
      (window as unknown as { bodyExplorer: { select: (id: string) => void } }).bodyExplorer.select('hip-bone-l'),
    );
    await expect(page.getByRole('complementary').getByRole('heading')).toHaveText('Hüftbein', { timeout: 30_000 });
    await expect(page).toHaveURL(/#female-hip-bone-l$/);
    expect(await partVisible(page, 'hip-bone-l')).toBe(false);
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

function ghosted(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const { viewer } = (window as unknown as { bodyExplorer: { viewer: { model: { ghost: boolean } } } }).bodyExplorer;
    return viewer.model.ghost;
  });
}

/** A tap on the body, as the viewer reports it. */
function tapPart(page: Page, id: string): Promise<void> {
  return page.evaluate((partId) => {
    const { viewer } = (window as unknown as { bodyExplorer: { viewer: { onPick: (id: string) => void } } })
      .bodyExplorer;
    viewer.onPick(partId);
  }, id);
}

test('isolating a part fades the rest of the body until the selection is cleared', async ({ page }) => {
  await page.getByRole('combobox').fill('milz');
  await page.getByRole('option').first().click();
  const card = page.getByRole('complementary');
  expect(await ghosted(page)).toBe(false);

  await card.getByRole('button', { name: 'Freistellen' }).click();
  await expect(card.getByRole('button', { name: 'Freistellen' })).toHaveAttribute('aria-pressed', 'true');
  expect(await ghosted(page)).toBe(true);

  // The mode stays on for the next part, and the body is solid while nothing is selected.
  await card.getByRole('button', { name: 'Schließen' }).click();
  expect(await ghosted(page)).toBe(false);
  await tapPart(page, 'liver');
  expect(await ghosted(page)).toBe(true);
});

test('a link opens the app on its part, by id or by name', async ({ page }) => {
  await page.goto('/#spleen');
  await expect(page.getByRole('complementary').getByRole('heading')).toHaveText('Milz');

  // A name works as well; the address then settles on the id.
  await page.goto('/#leber');
  await page.reload();
  await expect(page.getByRole('complementary').getByRole('heading')).toHaveText('Leber');
  await expect(page).toHaveURL(/#liver$/);

  // Closing the card takes the part out of the address again.
  await page.getByRole('complementary').getByRole('button', { name: 'Schließen' }).click();
  await expect(page).not.toHaveURL(/#/);
});

test('sharing a part copies its link where the device has no share sheet', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }));
  await tapPart(page, 'stomach');
  await page.getByRole('complementary').getByRole('button', { name: 'Link teilen' }).click();
  await expect(page.getByRole('alert')).toHaveText('Link kopiert');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/#stomach$/);
});

test('a tour walks through its parts and puts the body back afterwards', async ({ page }) => {
  await page.getByRole('button', { name: 'Spielen und entdecken' }).click();
  await page.getByRole('menuitem', { name: 'Der Weg der Luft' }).click();
  const bar = page.getByRole('region', { name: 'Der Weg der Luft' });
  await expect(bar.getByRole('heading')).toHaveText('Nase');
  await expect(bar).toContainText('1 von 6');
  expect(await ghosted(page)).toBe(true);
  await expect(bar.getByRole('button', { name: 'Zurück' })).toBeDisabled();

  // The last step is the diaphragm, a muscle: its system is fetched and switched on for it.
  for (let step = 2; step <= 6; step++) await bar.getByRole('button', { name: 'Weiter' }).click();
  await expect(bar.getByRole('heading')).toHaveText('Zwerchfell');
  const muscles = page.getByRole('button', { name: 'Muskeln', exact: true });
  await expect(muscles).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => partVisible(page, 'diaphragm')).toBe(true);

  await bar.getByRole('button', { name: 'Fertig' }).click();
  await expect(bar).toBeHidden();
  await expect(muscles).toHaveAttribute('aria-pressed', 'false');
  expect(await ghosted(page)).toBe(false);
  await expect(page.getByRole('complementary')).toBeHidden();
});

test('the game judges a tap, shows the answer on request and counts what was found', async ({ page }) => {
  await page.getByRole('button', { name: 'Spielen und entdecken' }).click();
  await page.getByRole('menuitem', { name: 'Suchspiel' }).click();
  const bar = page.getByRole('region', { name: 'Suchspiel' });
  await expect(bar).toContainText('0 gefunden');
  await expect(bar.getByRole('heading')).toContainText('Wo ist');

  // A wrong tap names what was tapped; no card opens during the game.
  const target = (await bar.getAttribute('data-target'))!;
  await tapPart(page, target === 'mandible' ? 'liver' : 'mandible');
  await expect(bar.getByRole('status')).toContainText(target === 'mandible' ? 'Leber' : 'Unterkiefer');
  await expect(page.getByRole('complementary')).toBeHidden();

  await tapPart(page, target);
  await expect(bar.getByRole('status')).toHaveText('Richtig!');
  await expect(bar).toContainText('1 gefunden');
  await expect.poll(() => ghosted(page)).toBe(true);

  // The next round can be given up; that does not count.
  await bar.getByRole('button', { name: 'Weiter' }).click();
  await expect(bar.getByRole('heading')).toContainText('Wo ist');
  await bar.getByRole('button', { name: 'Zeig es mir' }).click();
  await expect(bar.getByRole('status')).toHaveText('Hier ist es.');
  await expect(bar).toContainText('1 gefunden');

  // Ending the game brings back the systems it switched off.
  await bar.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.getByRole('button', { name: 'Skelett', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await ghosted(page)).toBe(false);
});

test('the female body swaps the pelvis and the reproductive organs', async ({ page }) => {
  await openFemalePreview(page);
  const woman = page.getByRole('radio', { name: 'Frau' });
  await expect(page.getByRole('radio', { name: 'Mann' })).toHaveAttribute('aria-checked', 'true');
  expect(await partVisible(page, 'prostate')).toBe(true);
  expect(await partVisible(page, 'uterus')).toBe(false);

  await woman.click();
  await expect(woman).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => partVisible(page, 'uterus')).toBe(true);
  expect(await partVisible(page, 'female-hip-bone-l')).toBe(true);
  expect(await partVisible(page, 'hip-bone-l')).toBe(false);
  expect(await partVisible(page, 'prostate')).toBe(false);
  expect(await partVisible(page, 'liver')).toBe(true);
  // The female body has no skin of its own yet.
  await expect(chips(page)).toHaveCount(SYSTEM_COUNT - 1);

  // The choice is kept for the next visit.
  await page.reload();
  await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('radio', { name: 'Frau' })).toHaveAttribute('aria-checked', 'true');
  expect(await partVisible(page, 'uterus')).toBe(true);

  await page.getByRole('radio', { name: 'Mann' }).click();
  await expect.poll(() => partVisible(page, 'prostate')).toBe(true);
  expect(await partVisible(page, 'uterus')).toBe(false);
  expect(await partVisible(page, 'hip-bone-l')).toBe(true);
  await expect(chips(page)).toHaveCount(SYSTEM_COUNT);
});

test('a selected bone stays selected as its twin when the body changes', async ({ page }) => {
  await openFemalePreview(page);
  await page.evaluate(() => (window as unknown as { bodyExplorer: { reveal: (id: string) => Promise<void> } }).bodyExplorer.reveal('sacrum'));
  const heading = page.getByRole('complementary').getByRole('heading');
  await expect(heading).toHaveText('Kreuzbein');
  await page.getByRole('radio', { name: 'Frau' }).click();
  await expect(heading).toHaveText('Kreuzbein');
  await expect(page).toHaveURL(/#female-sacrum$/);
  // The card changes at once; the bone itself appears when its file has arrived.
  await expect.poll(() => partVisible(page, 'female-sacrum')).toBe(true);
});

test('searching for a part of the other body switches over', async ({ page }) => {
  await openFemalePreview(page);
  const search = page.getByRole('combobox', { name: 'Suchen' });
  await search.fill('gebärmutter');
  await expect(page.getByRole('option').first()).toHaveText(/^Gebärmutter\s*Fortpflanzung$/);
  await search.press('Enter');

  await expect(page.getByRole('complementary').getByRole('heading')).toHaveText('Gebärmutter', { timeout: 30_000 });
  await expect(page.getByRole('radio', { name: 'Frau' })).toHaveAttribute('aria-checked', 'true');

  // The hip bone exists in both bodies; the search offers only the one on screen, left and right.
  await search.fill('hüftbein');
  await expect(page.getByRole('option')).toHaveCount(2);
});

test('a link to a part of the female body opens the female body', async ({ page }) => {
  await openFemalePreview(page, '#eierstock');
  await expect(page.getByRole('complementary').getByRole('heading')).toHaveText('Eierstock', { timeout: 30_000 });
  await expect(page.getByRole('radio', { name: 'Frau' })).toHaveAttribute('aria-checked', 'true');
});

test('the body cannot be changed during a game', async ({ page }) => {
  await openFemalePreview(page);
  await page.getByRole('button', { name: 'Spielen und entdecken' }).click();
  await page.getByRole('menuitem', { name: 'Suchspiel' }).click();
  await expect(page.getByRole('radio', { name: 'Frau' })).toBeDisabled();
});

test('a part with a text shows the short one first and the longer one on request', async ({ page }) => {
  await page.goto('/#liver');
  const card = page.getByRole('complementary');
  await expect(card).toContainText('Chemielabor');
  await expect(card).not.toContainText('Glykogen');

  await card.getByRole('button', { name: 'Mehr wissen' }).click();
  await expect(card).toContainText('Glykogen');

  // It stays unfolded for the next part, and parts without a text have no button.
  await page.goto('/#spleen');
  await expect(card.getByRole('heading')).toHaveText('Milz');
  await expect(card).toContainText('Infektionen');
  await card.getByRole('button', { name: 'Weniger' }).click();
  await expect(card).not.toContainText('Infektionen');

  await page.goto('/#atlas-c1');
  await expect(card.getByRole('heading')).not.toHaveText('Milz');
  await expect(card.getByRole('button', { name: 'Mehr wissen' })).toHaveCount(0);
});

test('the female body is switched off for visitors', async ({ page }) => {
  await expect(page.getByRole('radio', { name: 'Frau' })).toHaveCount(0);

  // Its parts cannot be found, and a body remembered from before is ignored.
  const search = page.getByRole('combobox', { name: 'Suchen' });
  await search.fill('gebärmutter');
  await expect(page.getByRole('option', { name: /^Gebärmutter/ })).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('body-explorer.body', 'female'));
  await page.goto('/#eierstock');
  await page.reload();
  await expect(page.getByRole('navigation')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('complementary')).toHaveCount(0);
  expect(await partVisible(page, 'prostate')).toBe(true);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some((entry) => entry.name.includes('female')))).toBe(false);
});
