import test from 'node:test';
import assert from 'node:assert/strict';
import { fitFor } from './fit.js';

test('phones, tablets and small laptops keep their normal size', () => {
  for (const [w, h] of [[360, 740], [820, 1100], [1024, 700], [1366, 650], [1440, 760]]) assert.equal(fitFor(w, h), 1);
});
test('big screens grow, limited by the shorter side', () => {
  assert.equal(fitFor(1920, 950), 1.25);
  assert.equal(fitFor(3000, 1545), 2.03);
  assert.equal(fitFor(3440, 760), 1);
  assert.equal(fitFor(9000, 9000), 3);
});
