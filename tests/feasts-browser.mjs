// Optional Playwright walkthrough. Run against an isolated production preview.
// Tests use only synthetic browser profiles and never change the system date.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium, webkit } = createRequire(import.meta.url)('playwright');
const base = new URL(process.argv[2]);
assert.equal(base.hostname, '127.0.0.1');
const safari = process.argv[3] === 'webkit';
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const errors = [];
const snapshot = page => page.evaluate(() => JSON.stringify(localStorage));
const button = (page, name) => page.getByRole('button', { name, exact: true });
const tab = (page, name) => page.locator('.db-nav').getByRole('button', { name }).click();

async function open(date, { hash = '', width = 390, height = 844, motion = false, offline = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true,
    reducedMotion: motion ? 'no-preference' : 'reduce', serviceWorkers: offline ? 'allow' : 'block' });
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && response.url().includes('/images/')) errors.push(response.url());
  });
  await page.clock.setFixedTime(new Date(date + 'T14:00:00Z'));
  await page.goto(base.href + hash);
  if (!hash) await page.locator('time[datetime="' + date + '"]').first().waitFor();
  return page;
}

async function checkFrame(page) {
  const bad = await page.evaluate(() => {
    const viewport = document.documentElement;
    const bounds = document.querySelector('dialog[open]') || viewport;
    return bounds.scrollWidth - bounds.clientWidth > 1 || viewport.scrollWidth > viewport.clientWidth;
  });
  assert.equal(bad, false, 'Horizontal page overflow');
}

async function story(page, live = false, gift = 0) {
  const dialog = page.locator('.feast-story[open]');
  await dialog.waitFor();
  const action = dialog.locator('.story-go');
  for (let i = 0; i < 3; i++) {
    await checkFrame(page);
    assert.ok(await dialog.locator('img').evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
    await dialog.locator('.story-art').tap();
    await dialog.locator('.story-burst i').first().waitFor();
    if (i !== 2) await action.click();
  }
  await dialog.locator('fieldset button').nth(gift).click();
  assert.equal(await action.innerText(), live ? 'Add to Today' : 'Finish demo');
  await action.click();
  await dialog.waitFor({ state: 'detached' });
}

async function demos() {
  const p = await open('2026-12-13', { width: 320, height: 568 });
  await p.locator('#today-action').waitFor();
  await p.locator('.db-hero-action input').click();
  await p.waitForFunction(() => localStorage.getItem('cadence.daybook.v1'));
  assert.equal(await p.locator('.db-groups').count(), 0);
  const before = await snapshot(p);
  for (const name of ['Christmas','Easter']) {
    await button(p, 'Demos').click();
    await button(p, 'Preview ' + name).click();
    const sound = button(p, 'Bell sounds');
    assert.equal(await sound.getAttribute('aria-pressed'), 'false');
    await sound.click();
    assert.equal(await sound.getAttribute('aria-pressed'), 'true');
    await sound.click();
    await p.locator('.story-go').click();
    await button(p, 'Previous scene').click();
    await story(p);
    assert.equal(await snapshot(p), before);
  }
  await p.goto(base.href + '#demo/easter');
  await p.locator('.feast-story[data-feast=easter]').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('.feast-story').waitFor({ state: 'detached' });
  assert.equal(await snapshot(p), before);
  await p.close();
  console.log('Both demos, previous, bells, direct link, Escape, preserved check-in');
}

async function map() {
  const p = await open('2026-12-13', { hash: '#journey' });
  const stops = p.locator('.journey-trail button');
  await stops.first().waitFor();
  assert.equal(await stops.count(), 9);
  for (let i = 0; i < 9; i++) {
    const stop = stops.nth(i);
    const part = await stop.getAttribute('data-stop');
    await stop.tap();
    await p.locator('.journey-arrival[data-part=' + part + ']').waitFor();
    await p.locator('.journey-arrival-print img[data-loaded=true]').waitFor();
    assert.ok(await p.locator('.journey-theater').evaluate(el => el.inert && getComputedStyle(el).visibility === 'hidden'));
    await checkFrame(p);
    if (part === 'christmas' || part === 'easter') {
      assert.equal(await p.locator('.journey-plan').count(), 0);
      await p.locator('.journey-celebrate').click();
      await story(p);
    }
    await button(p, 'Back to map').click();
    assert.ok(await stop.evaluate(el => document.activeElement === el));
  }
  await button(p, 'Show season list').click();
  await p.locator('.journey-index button').nth(3).click();
  await button(p, 'Back to season list').click();
  await button(p, 'Show map').click();
  await button(p, 'Next liturgical year').click();
  await button(p, 'Previous liturgical year').click();
  assert.equal(await p.locator('.journey-trail [aria-pressed=true]').getAttribute('data-stop'), 'advent');
  await p.locator('.journey-browse summary').click();
  await p.locator('.journey-links input').fill('2026-12-25');
  await p.locator('.journey-trail [data-stop=christmas][aria-pressed=true]').waitFor();
  assert.equal(await p.locator('.db-feast-action').count(), 0);
  await p.close();
  const motion = await open('2026-12-13', { hash: '#journey', motion: true });
  // Capture the first frame of the reveal. Hiding the map before the iris
  // opens used to leave one completely blank frame on the way to each stop.
  await motion.locator('.journey-theater').evaluate(overview => {
    const observer = new MutationObserver(() => {
      if (!overview.inert) return;
      const style = getComputedStyle(overview);
      overview.dataset.firstFrame = String(style.visibility === 'visible' && Number(style.opacity) > 0);
      observer.disconnect();
    });
    observer.observe(overview, { attributes: true, attributeFilter: ['inert'] });
  });
  await motion.locator('[data-stop=advent]').click();
  await motion.locator('.journey-arrival').waitFor();
  assert.equal(await motion.locator('.journey-theater').getAttribute('data-first-frame'), 'true');
  await button(motion, 'Back to map').click();
  await motion.locator('[data-stop=easter]').click();
  await motion.locator('[data-stop=christmas]').click();
  await motion.locator('.journey-arrival[data-part=christmas]').waitFor();
  await button(motion, 'Next stop').click();
  await motion.locator('.journey-arrival[data-part=winter]').waitFor();
  await motion.close();
  const wide = await open('2027-01-10', { hash: '#journey', width: 1140, height: 860 });
  await wide.locator('.journey-index').waitFor();
  await wide.locator('.journey-trail').waitFor();
  await wide.locator('.journey-index button').nth(5).click();
  await wide.locator('.journey-arrival[data-part=easter]').waitFor();
  await button(wide, 'Back to map').click();
  await checkFrame(wide);
  await wide.close();
  console.log('Nine stops, list, year, date, practice release, reduced motion and interrupted travel');
}

async function enlargedText() {
  const p = await open('2026-11-29', { width: 320, height: 568 });
  for (const percent of [100, 125, 150, 200]) {
    await p.evaluate(size => { document.documentElement.style.fontSize = size + '%'; }, percent);
    await checkFrame(p);
    assert.ok(await p.evaluate(() => {
      const button = document.querySelector('.db-demo-shortcut').getBoundingClientRect();
      return button.bottom <= document.querySelector('.db-header h1').getBoundingClientRect().top;
    }));
  }
  await tab(p, 'Journey');
  await p.locator('.journey-trail').waitFor();
  await p.locator('.journey-index').waitFor();
  await checkFrame(p);
  const overlaps = await p.evaluate(() => {
    const collisions = selector => {
      const boxes = [...document.querySelectorAll(selector)].map(e => e.getBoundingClientRect());
      return boxes.some((a, i) => boxes.slice(i + 1).some(b =>
        a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
    };
    return collisions('.journey-trail button span') || collisions('.db-nav button span');
  });
  assert.equal(overlaps, false);
  await p.locator('.journey-index button').nth(1).click();
  await button(p, 'Preview Christmas').click();
  await story(p);
  await p.close();
  console.log('Large text, map key and reachable story controls at 320 px');
}

async function live(date) {
  const p = await open(date);
  const play = p.locator('.live-celebration button');
  await p.locator('.db-feast-action input').click();
  await p.waitForFunction(day => localStorage.getItem('cadence.feast.v1.' + day), date);
  await tab(p, 'Training');
  await p.locator('.db-challenge-check input').click();
  await p.waitForFunction(day => localStorage.getItem('cadence.movement.v1.' + day), date);
  await tab(p, 'Today');
  for (let i = 0; i < 2; i++) {
    await play.click();
    await story(p, true, 1);
    assert.equal(await p.locator('.db-season-checks input').count(), 1);
  }
  await p.locator('.db-season-checks input').click();
  await p.waitForFunction(day => JSON.parse(localStorage.getItem('cadence.seasonal.v1')).routines[0].checked.includes(day), date);
  await p.reload();
  await p.locator('.db-feast-action input:checked').waitFor();
  await p.locator('.db-season-checks input:checked').waitFor();
  await tab(p, 'Progress');
  await button(p, 'Review latest day').click();
  await p.locator('#journey-day-heading').waitFor();
  await p.locator('.db-feast-action input').click();
  await p.waitForFunction(day => !localStorage.getItem('cadence.feast.v1.' + day), date);
  assert.equal(await p.evaluate(day => localStorage.getItem('cadence.movement.v1.' + day), date), '1');
  assert.ok(await p.locator('.db-season-checks input').isChecked());
  await p.close();
  console.log(date, 'live choice, replay, check-ins, reload, history and undo');
}

async function seasons() {
  const p = await open('2026-12-18');
  await p.locator('.db-plan-tools summary').filter({ hasText: 'Prepare for Christmas' }).click();
  await button(p, 'Prepare Christmas').click();
  await p.getByText(/Christmas ready/).waitFor();
  await p.clock.setFixedTime(new Date('2026-12-25T05:00:01Z'));
  await p.evaluate(() => window.dispatchEvent(new Event('focus')));
  await p.locator('.live-celebration').waitFor();
  assert.equal(await p.locator('.db-season-checks input').count(), 2);
  await p.close();
  const q = await open('2027-06-05');
  await button(q, 'Edit practices').click();
  await button(q, 'Edit spiritual practice').click();
  await q.locator('.journey-plan textarea').fill('Pray with a friend');
  await button(q, 'Save practice').click();
  await button(q, 'Begin Ordinary Time').click();
  await q.getByText('Pray with a friend').first().waitFor();
  await tab(q, 'Training');
  await button(q, 'Next week').click();
  assert.ok(await q.locator('.db-challenge-check input').isDisabled());
  await button(q, 'Jump to today').click();
  assert.ok(await q.locator('.db-challenge-check input').isEnabled());
  await q.close();
  console.log('Advance setup, Eastern date rollover, editing, future training and return');
}

async function advent() {
  const p = await open('2026-12-01');
  const routine = p.locator('.db-family summary');
  const primary = p.locator('#today-action');
  assert.equal(await p.locator('.db-groups').count(), 0);
  assert.match(await primary.innerText(), /someone you love/);
  assert.equal(await snapshot(p), '{}');
  await routine.click();
  await button(p, 'Use family routine').click();
  await p.locator('.db-groups').waitFor();
  assert.match(await primary.innerText(), /wife and boys/);
  assert.equal(await p.locator('.db-groups input').count(), 13);
  await p.locator('.db-hero-action input').click();
  await p.waitForFunction(() => localStorage.getItem('cadence.daybook.v1'));
  await routine.click();
  await button(p, 'Turn off family routine tomorrow').click();
  await routine.filter({ hasText: 'Ends today' }).waitFor();
  await p.reload();
  await p.locator('.db-hero-action input:checked').waitFor();
  assert.match(await primary.innerText(), /wife and boys/);
  await p.clock.setFixedTime(new Date('2026-12-02T14:00:00Z'));
  await p.evaluate(() => window.dispatchEvent(new Event('focus')));
  await primary.filter({ hasText: 'someone else' }).waitFor();
  assert.equal(await p.locator('.db-groups').count(), 0);
  await p.locator('.db-reflection summary').click();
  await p.locator('.db-reflection textarea').fill('A quiet moment.');
  await p.locator('.db-reflection summary').filter({ hasText: 'Saved' }).waitFor();
  assert.equal(await p.locator('.db-groups').count(), 0);
  await p.locator('.db-reflection textarea').fill('');
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('cadence.daybook.v1')).days['2026-12-02'].note === '');
  await tab(p, 'Progress');
  await button(p, 'Review latest day').click();
  await p.locator('.db-calendar-day').getByText(/wife and boys/).waitFor();
  await p.close();

  const old = await open('2026-12-01');
  await old.evaluate(() => localStorage.setItem('cadence.daybook.v1', JSON.stringify({ version: 1, days: {
    '2026-12-01': { checks: { hallow: true }, note: 'Original entry.', lifts: {} },
  } })));
  await old.reload();
  await old.locator('.db-groups').waitFor();
  await old.locator('.db-group-toggle').filter({ hasText: 'Spiritual' }).click();
  assert.equal(await old.locator('.db-groups input:checked').count(), 1);
  await old.locator('.db-reflection summary').click();
  assert.equal(await old.locator('.db-reflection textarea').inputValue(), 'Original entry.');
  await old.close();
  console.log('One-action Advent, full family routine, saved-day wording, legacy data and next-day switch');
}

async function reflection() {
  const p = await open('2027-03-28');
  await p.locator('.db-reflection summary').click();
  const area = p.locator('.db-reflection textarea');
  await area.fill('A quiet moment at the table.');
  await p.waitForFunction(() => localStorage.getItem('cadence.reflection.v1.2027-03-28'));
  await p.reload();
  await tab(p, 'Progress');
  await button(p, 'Review latest day').click();
  await p.locator('.db-reflection summary').click();
  assert.equal(await area.inputValue(), 'A quiet moment at the table.');
  await area.fill('');
  await p.waitForFunction(() => !localStorage.getItem('cadence.reflection.v1.2027-03-28'));
  await tab(p, 'Progress');
  await button(p, 'Open Today').click();
  await p.locator('.db-reflection summary').click();
  await p.evaluate(() => {
    const setter = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith('cadence.reflection.')) {
        Storage.prototype.setItem = setter;
        throw new DOMException('Test write failure', 'QuotaExceededError');
      }
      setter.call(this, key, value);
    };
  });
  await area.fill('Saved after retry.');
  await button(p, 'Retry saving').waitFor();
  await tab(p, 'Training');
  await tab(p, 'Today');
  await p.locator('.db-reflection summary').click();
  assert.equal(await area.inputValue(), 'Saved after retry.');
  await button(p, 'Retry saving').click();
  await p.waitForFunction(() => localStorage.getItem('cadence.reflection.v1.2027-03-28') === 'Saved after retry.');
  await p.close();
  console.log('Private reflection, history, clearing, write failure, retry and navigation');
}

async function offline() {
  const p = await open('2026-12-13', { offline: true });
  await p.waitForFunction(() => navigator.serviceWorker.controller, undefined, { timeout: 30000 });
  await p.context().setOffline(true);
  await p.reload();
  await p.locator('#today-action').waitFor();
  await button(p, 'Demos').click();
  await button(p, 'Preview Christmas').click();
  await story(p);
  await tab(p, 'Journey');
  await p.locator('[data-stop=easter]').click();
  await button(p, 'Preview Easter').click();
  await story(p);
  for (const path of ['journal', 'journal/']) {
    await p.goto(base.href + path);
    await p.locator('.app-shell').waitFor();
  }
  await p.close();
  console.log('Offline Today, Journey, six paintings, both journal URL forms');
}

try {
  await demos();
  await map();
  await enlargedText();
  await live('2026-12-25');
  await live('2027-03-28');
  await seasons();
  await advent();
  await reflection();
  if (!safari) await offline();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
