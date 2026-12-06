const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateMatch, findMatches } = require('../src/matching/matchingEngine');

const sara = { id: 'usr_1', name: 'Sara Mohamed', faculty: 'Engineering', skillsToTeach: ['photoshop', 'ui design'], skillsToLearn: ['english', 'excel'] };
const ahmed = { id: 'usr_2', name: 'Ahmed Ali', faculty: 'Business', skillsToTeach: ['english', 'presentation'], skillsToLearn: ['photoshop'] };
const omar = { id: 'usr_3', name: 'Omar Khaled', faculty: 'Science', skillsToTeach: ['excel'], skillsToLearn: ['python'] };
const nour = { id: 'usr_4', name: 'Nour', faculty: 'Arts', skillsToTeach: ['guitar'], skillsToLearn: ['piano'] };

test('detects a FULL_MATCH when both sides can teach each other', () => {
  const m = calculateMatch(sara, ahmed);
  assert.equal(m.matchType, 'FULL_MATCH');
  assert.deepEqual(m.whatYouTeachThem, ['photoshop']);
  assert.deepEqual(m.whatTheyTeachYou, ['english']);
  assert.equal(m.partnerId, 'usr_2');
});

test('detects a PARTIAL_MATCH when only one side can teach', () => {
  const m = calculateMatch(sara, omar);
  assert.equal(m.matchType, 'PARTIAL_MATCH');
  assert.deepEqual(m.whatYouTeachThem, []);
  assert.deepEqual(m.whatTheyTeachYou, ['excel']);
});

test('returns null when there is no overlap', () => {
  assert.equal(calculateMatch(sara, nour), null);
});

test('matching is case-insensitive and trims whitespace', () => {
  const a = { id: 'a', skillsToTeach: [' Photoshop '], skillsToLearn: ['ENGLISH'] };
  const b = { id: 'b', skillsToTeach: ['english'], skillsToLearn: ['photoshop'] };
  assert.equal(calculateMatch(a, b).matchType, 'FULL_MATCH');
});

test('findMatches ranks full matches first and excludes the student themself', () => {
  const results = findMatches(sara, [sara, omar, nour, ahmed]);
  assert.equal(results.length, 2);
  assert.equal(results[0].partnerName, 'Ahmed Ali');
  assert.equal(results[0].matchType, 'FULL_MATCH');
  assert.equal(results[1].partnerName, 'Omar Khaled');
  assert.ok(results[0].score > results[1].score);
});

test('findMatches is defensive about bad input', () => {
  assert.deepEqual(findMatches(null, [sara]), []);
  assert.deepEqual(findMatches(sara, null), []);
  assert.deepEqual(findMatches({ id: 'x' }, [{ id: 'y' }]), []);
});
