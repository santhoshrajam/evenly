import test from 'node:test';
import assert from 'node:assert/strict';
import { greetingFor } from './greeting.js';

test('greeting follows the time of day', () => {
  const at = (h) => greetingFor(h).text;
  assert.deepEqual([5, 11].map(at), ['Good morning', 'Good morning']);
  assert.deepEqual([12, 16].map(at), ['Good afternoon', 'Good afternoon']);
  assert.deepEqual([17, 20].map(at), ['Good evening', 'Good evening']);
  assert.deepEqual([21, 23, 0, 4].map(at), ['Good night', 'Good night', 'Good night', 'Good night']);
});
