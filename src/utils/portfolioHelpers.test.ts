import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampSlider,
  filterByCategory,
  validateContactForm,
  wrapIndex,
} from './portfolioHelpers';

test('filterByCategory returns all items for ALL and filters case-insensitively', () => {
  const sample = [
    { id: '1', category: 'GRAPHIC DESIGN' },
    { id: '2', category: 'PHOTOGRAPHY' },
    { id: '3', category: 'VIDEOGRAPHY' },
  ];
  assert.equal(filterByCategory(sample, 'ALL').length, 3);
  assert.deepEqual(
    filterByCategory(sample, 'photography').map((i) => i.id),
    ['2']
  );
  assert.equal(filterByCategory(sample, 'UNKNOWN').length, 0);
});

test('wrapIndex cycles cleanly forward and backward', () => {
  assert.equal(wrapIndex(0, 5), 0);
  assert.equal(wrapIndex(-1, 5), 4);
  assert.equal(wrapIndex(5, 5), 0);
  assert.equal(wrapIndex(7, 5), 2);
  assert.equal(wrapIndex(3, 0), 0);
});

test('clampSlider handles boundaries and NaN', () => {
  assert.equal(clampSlider(50), 50);
  assert.equal(clampSlider(-20), 0);
  assert.equal(clampSlider(150), 100);
  assert.equal(clampSlider(Number.NaN), 0);
});

test('validateContactForm validates required fields accurately', () => {
  const invalid = validateContactForm({
    name: 'A',
    email: 'bademail',
    message: 'short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.message);

  const valid = validateContactForm({
    name: 'Raka Pratama',
    email: 'raka@studio.id',
    message: 'Halo, kami ingin berkolaborasi untuk kampanye visual.',
  });
  assert.equal(valid.valid, true);
  assert.equal(Object.keys(valid.errors).length, 0);
});
