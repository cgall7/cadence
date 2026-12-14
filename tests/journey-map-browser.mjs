// Run against the production build with an isolated browser profile.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium, webkit } = createRequire(import.meta.url)('playwright');
const base = new URL(process.argv[2]);
assert.equal(base.hostname, '127.0.0.1');
const safari = process.argv[3] === 'webkit';
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function checkTapArea(control) {
  const visible = await control.evaluate(el => {
    const r = el.getBoundingClientRect();
    return r.width >= 44 && r.height >= 44 && [r.top + 1, r.bottom - 1].every(y =>
      el.contains(document.elementFromPoint(r.left + r.width / 2, y)));
  });
  assert.ok(visible, 'An action is partially obscured or smaller than 44 points');
}

async function checkOverview(page) {
  await page.locator('.journey-painting').evaluate(image => image.decode());
  // Check before Playwright has a chance to scroll a partially hidden button into view.
  const result = await page.evaluate(() => {
    const image = document.querySelector('.journey-painting');
    const rect = image.getBoundingClientRect();
    const dock = document.querySelector('.db-nav').getBoundingClientRect();
    const bottom = Math.min(dock.top, document.querySelector('.db-journey').getBoundingClientRect().bottom);
    const stops = [...document.querySelectorAll('.journey-trail button')];
    const blocked = [...stops, ...document.querySelectorAll('.journey-landing button:not(:disabled)')].filter(el => {
      const r = el.getBoundingClientRect();
      if (r.width < 44 || r.height < 44 || r.top < 0 || r.bottom > bottom + .5) return true;
      return [r.top + 1, r.bottom - 1].some(y => !el.contains(document.elementFromPoint(r.left + r.width / 2, y)));
    });
    const boxes = stops.map(el => el.getBoundingClientRect());
    const overlap = boxes.some((a, i) => boxes.slice(i + 1).some(b =>
      a.right > b.left && a.left < b.right && a.top < b.bottom && a.bottom > b.top));
    return {
      count: stops.length, overlap, blocked: blocked.map(el => el.getAttribute('aria-label') || el.innerText),
      error: Math.abs(rect.height - rect.width * 1.5), src: image.currentSrc,
      needed: rect.width * window.devicePixelRatio,
    };
  });
  assert.equal(result.count, 9);
  assert.equal(result.overlap, false);
  assert.deepEqual(result.blocked, []);
  assert.ok(result.error < 1);
  const width = Number(result.src.match(/year-(\d+)\.webp/)?.[1] || 3000);
  assert.ok(width >= result.needed, result.src);
  return result.src.split('/').at(-1);
}

async function explore(page) {
  await page.locator('[data-stop=advent][aria-current=location][aria-pressed=true]').waitFor();
  const source = await checkOverview(page);
  await button(page, 'Show season list').tap();
  // A new visitor only needs the visible word Easter, with no knowledge of the map coordinates.
  const row = page.locator('.journey-index button').filter({ has: page.getByText('Easter', { exact: true }) });
  assert.equal(await row.count(), 1);
  // Safari can expose an offscreen row in the accessibility tree. Ensure both
  // Easter and the preceding Triduum are on screen before the tap can scroll.
  await checkTapArea(page.locator('.journey-index button')
    .filter({ has: page.getByText('Easter Triduum', { exact: true }) }));
  await checkTapArea(row);
  await row.tap();
  await page.locator('.journey-arrival[data-part=easter] img[data-loaded=true]').waitFor();
  assert.equal(await page.locator('.journey-arrival-dates').innerText(), 'Mar 28 – May 16');
  await checkTapArea(button(page, 'Preview Easter'));
  await checkTapArea(button(page, 'Return to today'));
  await button(page, 'Return to today').tap();
  await page.locator('[data-stop=advent][aria-current=location][aria-pressed=true]').waitFor();
  await button(page, 'Easter').focus();
  await page.keyboard.press('Enter');
  await page.locator('.journey-arrival[data-part=easter]').waitFor();
  assert.equal(await page.locator('.journey-arrival').evaluate(el => getComputedStyle(el).animationName), 'none');
  await page.keyboard.press('Escape');
  assert.ok(await button(page, 'Easter').evaluate(el => el === document.activeElement));
  assert.equal(await button(page, 'Advent').getAttribute('aria-current'), 'location');
  assert.equal(await button(page, 'Easter').getAttribute('aria-pressed'), 'true');
  const description = await button(page, 'Easter').getAttribute('aria-describedby');
  assert.equal(await page.locator('#' + description).textContent(), 'Mar 28 – May 16');
  assert.match(await page.locator('.journey-details-link').innerText(), /Mar 28 – May 16/);
  await checkOverview(page);
  await button(page, 'Return to today').tap();
  assert.ok(await button(page, 'Advent').evaluate(el => el === document.activeElement));
  return source;
}

try {
  for (const [width, height, scale] of [[320, 568, 2], [375, 548, 2], [375, 667, 2], [440, 956, 3]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true,
      deviceScaleFactor: scale, reducedMotion: 'reduce', serviceWorkers: safari ? 'block' : 'allow' });
    page.setDefaultTimeout(12000);
    await page.clock.setFixedTime(new Date('2026-12-14T16:00:00Z'));
    await page.goto(base.href + '#journey');
    const src = await explore(page);
    console.log(width, height, scale, src, 'online');
    if (!safari) {
      await page.waitForFunction(() => navigator.serviceWorker.controller, undefined, { timeout: 30000 });
      await page.context().setOffline(true);
      await page.reload();
      await page.locator('.db-nav').getByRole('button', { name: 'Journey' }).tap();
      assert.equal(await explore(page), src);
      for (const stop of await page.locator('.journey-trail button').all()) {
        await stop.tap();
        await page.locator('.journey-arrival-print img[data-loaded=true]').waitFor();
        await button(page, 'Back to map').tap();
      }
      console.log(width, 'all nine arrivals offline');
    }
    await page.close();
  }
} finally {
  await browser.close();
}
