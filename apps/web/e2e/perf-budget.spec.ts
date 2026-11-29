import { expect, test } from '@playwright/test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// REQ-PERF-101, REQ-PERF-102: build-output checks on dist/web/browser (run after `npm run build`, like the smoke test).
const root = join(process.cwd(), 'dist', 'web', 'browser');
const BUDGET = 120_000;

function pages(dir = root): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? pages(join(dir, e.name))
      : e.name === 'index.html' || e.name === '404.html'
        ? [join(dir, e.name)]
        : [],
  );
}

const gz = (file: string) => gzipSync(readFileSync(join(root, file)), { level: 9 }).length;

/** main script plus every modulepreload, as a visitor to this page downloads before it can hydrate. */
function initialScripts(html: string): string[] {
  const main = [...html.matchAll(/<script[^>]*\bsrc="([^"]+\.js)"/g)].map((m) => m[1]);
  const pre = [...html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g)].map(
    (m) => m[1],
  );
  return [...new Set([...main, ...pre])].map((f) => f.replace(/^\//, ''));
}

test.describe('prerendered output', () => {
  test('REQ-PERF-101 every prerendered route downloads <= 120,000 B of gzip -9 JavaScript (main + modulepreloads)', () => {
    expect(existsSync(root), 'run npm run build first').toBe(true);
    const over: string[] = [];
    for (const page of pages()) {
      const files = initialScripts(readFileSync(page, 'utf8'));
      expect(files.length, `${page} has a main script`).toBeGreaterThan(0);
      const total = files.reduce((n, f) => n + gz(f), 0);
      if (total > BUDGET) over.push(`${page.slice(root.length)}: ${total} B`);
    }

    expect(over).toEqual([]);
  });

  test('REQ-PERF-102 the home page preloads IBM Plex Sans 400 and 500 woff2, and the files exist', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    const links = [...html.matchAll(/<link\b[^>]*>/g)]
      .map((m) => m[0])
      .filter((l) => /rel="preload"/.test(l));

    for (const weight of ['400', '500']) {
      const link = links.find((l) =>
        new RegExp(`ibm-plex-sans-latin-${weight}-normal-.*\.woff2`).test(l),
      );
      expect(link, `preload for Plex Sans ${weight}`).toBeDefined();
      expect(link).toMatch(/as="font"/);
      expect(link).toMatch(/type="font\/woff2"/);
      expect(link).toMatch(/crossorigin/);
      const href = /href="([^"]+)"/.exec(link!)![1].replace(/^\//, '');
      expect(existsSync(join(root, href)), `${href} exists in dist`).toBe(true);
    }
  });
});

// REQ-PERF-103: the prerendered prose is the LCP element; hydration must not replace it.
for (const route of ['/projects/payflow']) {
  test(`REQ-PERF-103 ${route} keeps its server-rendered .prose nodes through hydration`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __proseRemoved: string[] };
      w.__proseRemoved = [];
      new MutationObserver((records) => {
        for (const r of records) {
          const host = r.target instanceof Element ? r.target.closest('.prose') : null;
          if (host) for (const n of r.removedNodes) w.__proseRemoved.push(n.nodeName);
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto(route);
    await page.waitForFunction(() => document.querySelector('sf-root')?.hasAttribute('ng-version'));
    await page.waitForLoadState('networkidle');

    const removed = await page.evaluate(
      () => (window as unknown as { __proseRemoved: string[] }).__proseRemoved,
    );

    expect(removed).toEqual([]);
    expect(await page.locator('.prose p').count()).toBeGreaterThan(0);
  });
}
