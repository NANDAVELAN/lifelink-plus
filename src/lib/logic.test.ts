import { test } from 'node:test';
import assert from 'node:assert/strict';
import { badgeProgress, isApprovedNgo, isPast, matchScore, parseList, resolutionRate, spotsLeft, todayISO, validateEvent, countBy } from './logic.ts';

test('parseList trims, drops blanks and duplicates', () => {
  assert.deepEqual(parseList(' Teaching, art ,, Art, first aid '), ['Teaching', 'art', 'first aid']);
});

test('matchScore counts skills found in the event text', () => {
  const event = { title: 'Art class for elders', description: 'Teach painting at the care home', generatedCard: null };
  assert.equal(matchScore(event, ['Art', 'Driving']), 50);
  assert.equal(matchScore(event, ['art', 'painting']), 100);
  assert.equal(matchScore(event, []), 0);
  assert.equal(matchScore(event, ['first aid']), 0);
});

test('matchScore uses AI card hashtags and multi-word skills', () => {
  const event = { title: 'Beach drive', description: 'Cleanup', generatedCard: { title: '', summary: 'Bring gloves', cta: '', posterCopy: '', socialCaption: '', hashtags: ['#OceanCare', '#first', '#aid'] } };
  assert.equal(matchScore(event, ['first aid']), 100);
});

test('isApprovedNgo needs approval and no rejection', () => {
  assert.equal(isApprovedNgo({ verified: true }), true);
  assert.equal(isApprovedNgo({ verified: true, rejected: false }), true);
  assert.equal(isApprovedNgo({ verified: false }), false);
  assert.equal(isApprovedNgo({ verified: true, rejected: true }), false);
  assert.equal(isApprovedNgo(null), false);
});

test('spotsLeft never goes below zero', () => {
  assert.equal(spotsLeft({ requiredVolunteers: 3, joinedUsers: ['a'] }), 2);
  assert.equal(spotsLeft({ requiredVolunteers: 1, joinedUsers: ['a', 'b'] }), 0);
});

test('isPast compares ISO dates', () => {
  assert.equal(isPast({ date: '2026-01-01' }, '2026-01-02'), true);
  assert.equal(isPast({ date: '2026-01-02' }, '2026-01-02'), false);
});

test('todayISO is a local date', () => {
  assert.match(todayISO(), /^\d{4}-\d{2}-\d{2}$/);
});

test('badgeProgress', () => {
  assert.deepEqual(badgeProgress(0), { earned: [], next: { name: 'First Step', events: 1 }, remaining: 1, percent: 0 });
  const p = badgeProgress(7);
  assert.deepEqual(p.earned, ['First Step', 'Helping Hand']);
  assert.equal(p.next?.name, 'Community Hero');
  assert.equal(p.remaining, 3);
  assert.equal(p.percent, 40);
  assert.equal(badgeProgress(30).next, null);
});

test('resolutionRate', () => {
  assert.equal(resolutionRate(0, 0), '—');
  assert.equal(resolutionRate(3, 4), '75%');
});

test('countBy', () => {
  assert.deepEqual(countBy(['a', 'b', 'a'], (x) => x), { a: 2, b: 1 });
});

test('validateEvent', () => {
  const ok = { title: 'Drive', description: 'Help', date: '2030-01-01', location: 'Chennai', requiredVolunteers: 5 };
  assert.equal(validateEvent(ok, '2026-01-01'), null);
  assert.match(validateEvent({ ...ok, date: '2025-01-01' }, '2026-01-01')!, /past/);
  assert.match(validateEvent({ ...ok, requiredVolunteers: 0 }, '2026-01-01')!, /between/);
  assert.match(validateEvent({ ...ok, location: ' ' }, '2026-01-01')!, /location/);
});
