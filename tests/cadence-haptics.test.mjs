import assert from 'node:assert/strict';
import test from 'node:test';
import { cadenceHaptic } from '../lib/cadence-haptics.ts';

test('one gesture uses one feedback channel and respects live Reduce Motion changes', (t) => {
  const pulses = [];
  const messages = [];
  let reduce = false;
  const host = {
    navigator: { vibrate: value => pulses.push(value) },
    matchMedia: () => ({ matches: reduce }),
    webkit: { messageHandlers: { cadenceHaptic: { postMessage: value => messages.push(value) } } },
  };
  Object.defineProperty(globalThis, 'window', { value: host, configurable: true });
  t.after(() => { delete globalThis.window; });

  cadenceHaptic('selection');
  cadenceHaptic('success');
  reduce = true;
  cadenceHaptic('success');
  delete host.webkit;
  cadenceHaptic('selection');
  assert.deepEqual(messages, ['selection', 'success']);
  assert.deepEqual(pulses, []);

  reduce = false;
  cadenceHaptic('selection');
  cadenceHaptic('success');
  assert.equal(pulses.length, 2);
  assert.equal(typeof pulses[0], 'number');
  assert.ok(Array.isArray(pulses[1]));
  delete host.navigator.vibrate;
  assert.doesNotThrow(() => cadenceHaptic('selection'));
});
