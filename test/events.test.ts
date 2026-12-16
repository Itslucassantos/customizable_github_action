import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isEnabled, parseEvents } from '../src/events.js';

test('parses the list, ignoring spaces and case', () => {
  assert.deepEqual(parseEvents(' Opened, rejected ,'), ['opened', 'rejected']);
});

test('rejects unknown or empty lists', () => {
  assert.throws(() => parseEvents('opened,aproved'), /Invalid "events"/);
  assert.throws(() => parseEvents(' , '), /Invalid "events"/);
});

test('"closed" includes merged, but "merged" does not include closed', () => {
  assert.ok(isEnabled('merged', ['closed']));
  assert.ok(!isEnabled('closed', ['merged']));
  assert.ok(!isEnabled('opened', ['closed']));
});
