// Optional Chrome and WebKit journey tests. Every profile and entry is synthetic.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const { chromium, webkit } = createRequire(import.meta.url)('playwright');
const base = new URL(process.argv[2]);
assert.equal(base.hostname, '127.0.0.1');
const safari = process.argv[3] === 'webkit';
const offline = process.argv.includes('--offline');
const browser = safari ? await webkit.launch() : await chromium.launch({ channel: 'chrome' });
const issues = [];
const button = (page, name) => page.getByRole('button', { name, exact: true });
const tab = (page, name) => button(page.locator('.db-nav'), name).click();
const training = page => page.locator('[data-view=training] .training-pair').waitFor();
const movement = page => page.locator('[data-track=physical] input');
const prayer = page => page.locator('.prayer-check input');
const snapshot = page => page.evaluate(() => JSON.stringify(localStorage));

async function open(date, { context, width = 390, height = 844, motion = false, cache = false } = {}) {
  const profile = context ?? await browser.newContext({
    viewport: { width, height }, isMobile: true, hasTouch: true,
    serviceWorkers: cache ? 'allow' : 'block', reducedMotion: motion ? 'no-preference' : 'reduce',
  });
  const page = await profile.newPage();
  page.setDefaultTimeout(8500);
  page.on('pageerror', error => issues.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && response.url().includes('/images/')) issues.push(response.url());
  });
  await page.clock.setFixedTime(new Date(date + 'T14:00:00Z'));
  await page.goto(base.href + '#training');
  await training(page);
  return page;
}

async function checkImages(page) {
  const images = await page.locator('.training-pair img').evaluateAll(async entries =>
    Promise.all(entries.map(async img => { await img.decode(); return [img.naturalWidth,img.naturalHeight]; })));
  assert.ok(images.length >= 2);
  for (const [width,height] of images) assert.ok(width >= 600 && height >= 600);
}

async function layout(page) {
  const failures = await page.evaluate(() => {
    const dialog = document.querySelector('dialog[open]');
    const root = dialog || document.documentElement;
    const bad = [];
    if (root.scrollWidth > root.clientWidth + 1) bad.push('horizontal scrolling');
    for (const label of root.querySelectorAll('.training-week li button > span:nth-child(2), .training-link > span:nth-child(2)')) {
      if (label.getBoundingClientRect().width < 120) bad.push('squeezed text ' + label.textContent);
    }
    for (const control of root.querySelectorAll('button,.training-actions > label')) {
      const rect = control.getBoundingClientRect();
      if (!rect.width) continue;
      if (rect.left < -1 || rect.right > window.innerWidth + 1) bad.push('clipped control ' + control.textContent);
    }
    return bad;
  });
  assert.deepEqual(failures, []);
}

async function checkPair() {
  const p = await open('2026-12-13', { motion: true });
  const before = await snapshot(p);
  await checkImages(p);
  assert.equal(await p.locator('.db-challenge-check span').innerText(), 'I rested');
  await button(p, 'Movement ideas').click();
  await checkImages(p);
  assert.match(await p.locator('.movement-visit .prayer-words').innerText(), /day off/);
  await button(p, 'Back to Training').click();
  assert.equal(await snapshot(p), before);
  await button(p, 'Pray now').focus();
  await p.keyboard.press('Enter');
  await p.locator('.prayer-visit[open]').waitFor();
  assert.match(await p.locator('.prayer-reference').innerText(), /Advent.*Philippians/);
  await p.keyboard.press('Escape');
  await p.locator('dialog[open]').waitFor({ state: 'detached' });
  assert.ok(await button(p, 'Pray now').evaluate(e => e === document.activeElement));
  assert.equal(await snapshot(p), before);

  await button(p, 'Pray now').tap();
  await checkImages(p);
  await button(p, 'Amen · Mark complete').tap();
  await p.locator('.prayer-check input:checked').waitFor();
  assert.equal(await movement(p).isChecked(), false);
  assert.equal(await p.evaluate(() => localStorage.getItem('cadence.daybook.v1')), null);
  await button(p, 'Pray again').tap();
  await button(p, 'Amen').tap();
  await tab(p, 'Progress');
  await button(p, 'Review latest day').click();
  await p.locator('#journey-day-heading').waitFor();
  assert.match(await p.locator('.training-link').getAttribute('aria-label'), /Spiritual, A spark of joy, complete/);
  await p.locator('.training-link').click();
  await movement(p).click();
  await p.locator('.training-blessing p').waitFor();
  assert.equal(await p.locator('.db-challenge-check span').innerText(), 'Rest complete');
  await button(p, 'Back to Journey').click();
  await p.locator('.training-link').waitFor();
  assert.ok(await p.locator('.training-link').evaluate(e => e === document.activeElement));
  await tab(p, 'Today');
  assert.equal(await p.locator('.db-hero-action input').isChecked(), false);
  await p.locator('.training-link').click();
  const preview = p.locator('.training-week li button').nth(1);
  assert.match(await preview.getAttribute('aria-label'), /preview/);
  assert.doesNotMatch(await preview.getAttribute('aria-label'), /, open/);
  await preview.click();
  await button(p, 'Today’s training').click();
  assert.equal(await prayer(p).isChecked(), true);
  await button(p, 'Back to Today').click();
  await p.reload();
  await p.locator('.training-link').waitFor();
  assert.match(await p.locator('.training-link').innerText(), /Training complete/);
  await tab(p, 'Progress');
  const counts = p.locator('.training-progress dd');
  assert.deepEqual(await counts.allInnerTexts(), ['1 day','1 day','1 day']);
  await p.locator('.db-recent-journey summary').click();
  assert.match(await p.locator('.db-recent-journey').innerText(), /1 day of practice.*2 check-ins/);
  await button(p, 'Open Training').click();
  await movement(p).click();
  await p.locator('[data-track=physical] input:not(:checked)').waitFor();
  assert.equal(await prayer(p).isChecked(), true);
  await prayer(p).click();
  await tab(p, 'Progress');
  await p.getByRole('heading', { name: 'Start with today' }).waitFor();
  assert.equal(await p.locator('.training-progress').count(), 0);
  await p.context().close();
  console.log('Guide, keyboard exit, replay, two tracks, reload, history, return focus and undo');
}

async function familyAndTabs() {
  const p = await open('2026-12-13');
  const saved = JSON.stringify({version:1,days:{'2026-12-13':{checks:{examen:true, movement:true},lifts:{},note:'Test note'}}});
  await p.evaluate(raw => localStorage.setItem('cadence.daybook.v1', raw), saved);
  await p.reload();
  await p.locator('.db-groups').waitFor();
  await tab(p,'Training');
  assert.ok(await movement(p).isChecked());
  const q = await open('2026-12-13', {context:p.context()});
  await prayer(p).click();
  await q.locator('.training-blessing p').waitFor();
  assert.equal(await q.evaluate(() => localStorage.getItem('cadence.daybook.v1')), saved);
  await movement(q).click();
  await p.locator('[data-track=physical] input:not(:checked)').waitFor();
  await tab(p,'Today');
  await p.getByRole('button',{name:/^Physical/}).click();
  const familyCheck = p.locator('#db-group-physical input').last();
  assert.equal(await familyCheck.isChecked(), false);
  await familyCheck.click();
  await q.locator('.training-blessing p').waitFor();
  assert.equal(await p.locator('.db-reflection textarea').inputValue(), 'Test note');
  await prayer(q).click();
  await p.locator('.training-link .training-marks > span:nth-child(2)[data-done=false]').waitFor();
  assert.equal(await familyCheck.isChecked(), true);
  await p.context().close();
  console.log('Existing family program, cross-tab prayer and shared movement');
}

async function failure() {
  const p = await open('2027-03-28');
  await p.evaluate(() => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('cadence.prayer')) throw new DOMException('Test quota','QuotaExceededError');
      return real.call(this, key, value);
    };
    window.restoreStorage = () => { Storage.prototype.setItem = real; };
  });
  await button(p,'Pray now').click();
  await button(p,'Amen · Mark complete').click();
  await p.locator('.prayer-visit [role=alert]').waitFor();
  assert.equal(await prayer(p).isChecked(), false);
  await p.evaluate(() => window.restoreStorage());
  await button(p,'Retry saving prayer').click();
  await p.locator('.prayer-check input:checked').waitFor();
  await tab(p,'Today');
  assert.equal(await p.locator('.db-feast-action input').isChecked(), false);
  await p.context().close();
  console.log('Recovery from failed storage without a false check or a changed Easter invitation');
}

async function dateChanges() {
  const p = await open('2026-12-17');
  await button(p,'Next week').click();
  await p.locator('time[datetime="2026-12-25"]').click();
  assert.equal(await p.locator('#prayer-challenge').innerText(), 'Prayer coming soon');
  assert.ok(await movement(p).isDisabled() && await prayer(p).isDisabled());
  assert.equal(await p.locator('.pray-now').count(), 0);
  await p.clock.setFixedTime(new Date('2026-12-18T05:00:01Z'));
  await p.evaluate(() => window.dispatchEvent(new Event('focus')));
  await p.getByRole('heading',{name:'Welcome, Jesus'}).waitFor();
  assert.ok(await prayer(p).isDisabled());
  await button(p,'Jump to today').click();
  await p.locator('.db-header-date time[datetime="2026-12-18"]').waitFor();
  await button(p,'Pray now').click();
  await p.clock.setFixedTime(new Date('2026-12-19T05:00:01Z'));
  await p.evaluate(() => window.dispatchEvent(new Event('focus')));
  await p.locator('.db-header-date time[datetime="2026-12-19"]').waitFor();
  assert.equal(await p.locator('dialog[open]').count(), 0);
  assert.equal(await prayer(p).isChecked(), false);
  await button(p,'Previous week').click();
  await movement(p).click();
  await p.locator('[data-track=physical] input:checked').waitFor();
  await button(p, 'Jump to today').click();
  await p.locator('.db-header-date time[datetime="2026-12-19"]').waitFor();
  assert.equal(await movement(p).isChecked(), false);
  await p.context().close();
  console.log('Prayer release, future lock, past edits and Eastern rollover with an open guide');
}

async function smallScreen() {
  const p = await open('2027-03-24', {width:320,height:568});
  for (const size of [100,125,150,175,200]) {
    await p.evaluate(percent => {document.documentElement.style.fontSize=percent+'%';},size);
    await layout(p);
    await button(p,'Movement ideas').click();
    await checkImages(p);
    await layout(p);
    await button(p,'Close ideas').click();
    await button(p,'Pray now').click();
    await checkImages(p);
    await layout(p);
    assert.equal(await p.locator('.prayer-image span').count(), 0);
    await button(p,'Close prayer').click();
  }
  await movement(p).click();
  await button(p,'Pray now').click();
  await button(p,'Amen · Mark complete').click();
  await p.locator('.training-blessing p').waitFor();
  await layout(p);
  assert.equal(await p.locator('.training-glints i').first().evaluate(el => getComputedStyle(el).animationName), 'none');
  await p.context().close();
  console.log('320 px, up to 200 percent text, reduced motion and reachable prayer controls');
}

// Optional full artwork pass. Select a real occurrence of each prayer,
// including the ones that move with Easter, and exercise the rendered guides.
async function illustratedYear() {
  const { journeyChapters } = await import('../lib/journey.ts');
  const { trainingDay } = await import('../lib/training.ts');
  const visits = new Map();
  for (const year of [2027, 2028, 2029]) {
    for (const { days } of journeyChapters(year)) {
      for (const date of days) {
        const day = trainingDay({ days: {} }, date);
        if (!visits.has(day.prayer.title)) visits.set(day.prayer.title, { date, day });
      }
    }
  }
  const movements = new Set();
  const page = await open('2026-12-13', { width: safari ? 320 : 390, height: safari ? 568 : 844 });
  const before = await snapshot(page);
  for (const { date, day } of visits.values()) {
    await page.clock.setFixedTime(new Date(date + 'T14:00:00Z'));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.locator('.db-header-date time[datetime="' + date + '"]').waitFor();
    assert.equal(await page.locator('#prayer-challenge').innerText(), day.prayer.title);
    await checkImages(page);
    await layout(page);
    if (!movements.has(day.art)) {
      await button(page, 'Movement ideas').click();
      assert.equal(await page.locator('.movement-visit img').getAttribute('alt'), day.ideas.alt);
      assert.equal(await page.locator('.movement-visit .prayer-words').innerText(), day.ideas.intention);
      await checkImages(page);
      await layout(page);
      await button(page, 'Close ideas').click();
      movements.add(day.art);
    }
    await button(page, 'Pray now').click();
    const image = page.locator('.prayer-image img');
    assert.equal(await image.getAttribute('src'), '/images/' + day.prayer.art + '.webp');
    assert.ok((await image.getAttribute('alt')).length > 15);
    assert.equal(await page.locator('.prayer-words').innerText(), day.prayer.words);
    await checkImages(page);
    await layout(page);
    await button(page, 'Close prayer').click();
  }
  assert.equal(visits.size, 72);
  assert.equal(movements.size, 7);
  assert.equal(await snapshot(page), before);
  await page.context().close();
  console.log('All 72 prayers and seven movement guides opened without writing to the daybook');
}

async function disconnected() {
  const p = await open('2027-04-03',{cache:true});
  await p.waitForFunction(() => navigator.serviceWorker.controller, undefined, { timeout:30000 });
  await p.context().setOffline(true);
  await p.reload();
  await tab(p,'Training');
  for (let i=0; i<7; i++) {
    await p.locator('.training-week li button').nth(i).click();
    await p.locator('.training-week li button').nth(i).locator('xpath=self::*[@aria-current]').waitFor();
    await checkImages(p);
    await p.locator('.pray-now').click();
    await checkImages(p);
    await p.locator('.prayer-amen').click();
  }
  await p.reload();
  await tab(p,'Training');
  assert.match(await p.locator('.training-week-total').innerText(), /Spiritual 7\/7/);
  assert.equal(await movement(p).isChecked(), false);
  await p.context().close();
  console.log('Offline illustrated Easter week, seven prayers saved and recovered');
}

try {
  await checkPair();
  await familyAndTabs();
  await failure();
  await dateChanges();
  await smallScreen();
  if (process.argv.includes('--art')) await illustratedYear();
  if (offline && !safari) await disconnected();
  assert.deepEqual(issues,[]);
  console.log(safari ? 'WebKit passed' : 'Chrome passed');
} finally {
  await browser.close();
}
