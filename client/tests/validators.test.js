import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAge, parseSkillList } from '../src/utils/validators.js';

test('parseAge: empty means "not provided" and is valid', () => {
  for (const empty of ['', null, undefined]) assert.deepEqual(parseAge(empty), { valid: true, value: null });
});

test('parseAge: accepts whole numbers between 16 and 100 (numbers or numeric strings)', () => {
  assert.deepEqual(parseAge('16'), { valid: true, value: 16 });
  assert.deepEqual(parseAge(21), { valid: true, value: 21 });
  assert.deepEqual(parseAge('100'), { valid: true, value: 100 });
});

test('parseAge: rejects out of range, decimals and non-numbers', () => {
  for (const bad of ['15', '101', '20.5', 'abc', -3, NaN]) assert.equal(parseAge(bad).valid, false, String(bad));
});

test('parseSkillList splits on commas, trims and drops empties', () => {
  assert.deepEqual(parseSkillList(' Photoshop, UI Design ,, Excel '), ['Photoshop', 'UI Design', 'Excel']);
  assert.deepEqual(parseSkillList(''), []);
  assert.deepEqual(parseSkillList(undefined), []);
});
