/**
 * Capture the README screenshots from the production build.
 * Usage: npm run build && npm run screenshot [-- name ...]   (no names = all)
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'docs', 'screenshots');

const server = await preview({ root, preview: { port: 4174, strictPort: true } });
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});

const only = new Set(process.argv.slice(2));

async function capture(name, { colorScheme, width = 1280, height = 800 }, prepare) {
  if (only.size && !only.has(name)) return;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    locale: 'de-DE',
    colorScheme,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  await page.goto('http://localhost:4174/');
  await page.getByRole('navigation').waitFor({ timeout: 30_000 });
  if (prepare) await prepare(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(outDir, `${name}.png`) });
  await context.close();
  console.log(`wrote docs/screenshots/${name}.png`);
}

try {
  await capture('overview', { colorScheme: 'light' });
  await capture('liver', { colorScheme: 'light' }, async (page) => {
    await page.getByRole('button', { name: 'Skelett', exact: true }).click();
    await page.evaluate(() => {
      window.bodyExplorer.select('liver');
      window.bodyExplorer.viewer.focus('liver');
    });
  });
  await capture('search', { colorScheme: 'light' }, async (page) => {
    await page.getByRole('combobox').fill('nier');
  });
  await capture('organ-list', { colorScheme: 'light' }, async (page) => {
    await page.getByRole('button', { name: 'Skelett', exact: true }).click();
    await page.getByRole('button', { name: 'Verdauung: Teile anzeigen' }).click();
    await page.getByRole('button', { name: 'Leber: Ausblenden' }).click();
    await page.getByRole('button', { name: 'Magen', exact: true }).click();
  });
  await capture('muscles', { colorScheme: 'light' }, async (page) => {
    await page.evaluate(() => window.bodyExplorer.setSystem('muscles', true));
  });
  await capture('brain', { colorScheme: 'light' }, async (page) => {
    await page.evaluate(async () => {
      const app = window.bodyExplorer;
      await app.setSystem('skeleton', false);
      await app.setSystem('cardiovascular', false);
      await app.reveal('frontal-lobe-l');
    });
  });
  await capture('skin', { colorScheme: 'light' }, async (page) => {
    await page.evaluate(() => window.bodyExplorer.setSystem('skin', true));
  });
  await capture('focus', { colorScheme: 'light' }, async (page) => {
    await page.evaluate(async () => {
      window.bodyExplorer.setFocusMode(true);
      await window.bodyExplorer.reveal('spleen');
    });
  });
  await capture('tour', { colorScheme: 'light' }, async (page) => {
    await page.getByRole('button', { name: 'Spielen und entdecken' }).click();
    await page.getByRole('menuitem', { name: 'Der Weg des Essens' }).click();
    for (let step = 2; step <= 5; step++) await page.getByRole('button', { name: 'Weiter' }).click();
  });
  await capture('game', { colorScheme: 'light' }, async (page) => {
    await page.getByRole('button', { name: 'Spielen und entdecken' }).click();
    await page.getByRole('menuitem', { name: 'Suchspiel' }).click();
  });
  await capture('female', { colorScheme: 'light' }, async (page) => {
    await page.getByRole('radio', { name: 'Frau' }).click();
    await page.evaluate(async () => {
      const app = window.bodyExplorer;
      for (const system of ['cardiovascular', 'digestive', 'immune', 'urinary']) await app.setSystem(system, false);
      await app.reveal('uterus');
    });
  });
  await capture('overview-dark', { colorScheme: 'dark' });
  await capture('phone', { colorScheme: 'light', width: 390, height: 780 }, async (page) => {
    await page.evaluate(() => window.bodyExplorer.reveal('left-ventricle'));
  });
} finally {
  await browser.close();
  await server.close();
}
