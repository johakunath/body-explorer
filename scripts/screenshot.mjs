/**
 * Capture the README screenshots from the production build.
 * Usage: npm run build && npm run screenshot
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

async function capture(name, { colorScheme, width = 1280, height = 800 }, prepare) {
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
    await page.getByRole('button', { name: 'Skelett' }).click();
    await page.evaluate(() => {
      window.bodyExplorer.select('liver');
      window.bodyExplorer.viewer.focus('liver');
    });
  });
  await capture('overview-dark', { colorScheme: 'dark' });
  await capture('phone', { colorScheme: 'light', width: 390, height: 780 }, async (page) => {
    await page.mouse.click(195, 250);
  });
} finally {
  await browser.close();
  await server.close();
}
