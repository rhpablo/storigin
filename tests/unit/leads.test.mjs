import test from 'node:test'; import assert from 'node:assert/strict';
import { open, build, enrich } from '../../src/core/pipeline.js'; import { searchLinks, wikitree, deadEnds, likeness } from '../../src/core/leads.js';
import { file, small, net, imaging } from './helpers.mjs';
const make = async () => (await build(await open([file('t.ged', small())]), { net, imaging, now: 2025, settings: { root: 'I1' } })).atlas, by = (A, g) => A.people.find(p => p.given?.startsWith(g));
/* WikiTree as it answers: a profile like Thomas, with both parents, and one that is someone else */
const fake = () => { const asked = []; return { asked, down: new Map(), stats: {}, async get(url, { pick = x => x } = {}) { asked.push(decodeURIComponent(url)); const u = new URL(url), a = u.searchParams.get('action');
  if (a === 'searchPerson') return pick(u.searchParams.get('FirstName') === 'Thomas' ? [{ status: 0, matches: [{ Id: 1, Name: 'Woodrow-7', FirstName: 'Thomas', LastNameAtBirth: 'Woodrow', BirthDate: '1890-03-12', DeathDate: '1961-11-30', BirthLocation: 'Ashford, Kent, England', Father: 2, Mother: 3 }, { Id: 9, Name: 'Woodrow-99', FirstName: 'Thomasina', LastNameAtBirth: 'Woodruff', BirthDate: '1790-00-00', BirthLocation: 'Ohio' }] }] : [{ status: 0, matches: [] }]);
  if (a === 'getPeople') return pick([{ people: { 2: { Id: 2, Name: 'Woodrow-5', FirstName: 'Henry', LastNameAtBirth: 'Woodrow', BirthDate: '1861-00-00' }, 3: { Id: 3, Name: 'Bell-3', FirstName: 'Ada', LastNameAtBirth: 'Bell' } } }]);
  return pick({}); } }; };

test('search links: filled in for the dead, none for the living', async () => {
  const A = await make(), L = searchLinks(A, by(A, 'Thomas'));
  assert.ok(L.length >= 6); const fs = L.find(l => l.site === 'FamilySearch').url;
  assert.match(fs, /q\.givenName=Thomas/); assert.match(fs, /q\.surname=Woodrow/); assert.match(fs, /birthLikeDate\.from=1885/); assert.match(fs, /birthLikePlace=Ashford/);
  for (const p of A.people.filter(p => p.living)) assert.deepEqual(searchLinks(A, p), []);
});

test('WikiTree: a likely profile and its parents, a stranger left out', async () => {
  const A = await make(), N = fake(), out = await wikitree(N, A), t = by(A, 'Thomas');
  assert.ok(deadEnds(A).includes(t)); assert.equal(out[t.id].length, 1, 'the stranger is dropped');
  const m = out[t.id][0]; assert.equal(m.key, 'Woodrow-7'); assert.ok(m.score > .9); assert.equal(m.father.name, 'Henry Woodrow'); assert.equal(m.mother.key, 'Bell-3');
  assert.ok(likeness(A, t, { FirstName: 'Thomasina', LastNameAtBirth: 'Woodruff', BirthDate: '1790' }) < .6);
});

test('WikiTree is asked only when chosen, and never about the living', async () => {
  const A = await make(), off = fake(); await enrich(A, { net: off }); assert.ok(!off.asked.some(u => u.includes('wikitree')), 'off by default');
  const on = fake(); await enrich(A, { net: on, wikitree: true }); const w = on.asked.filter(u => u.includes('wikitree'));
  assert.ok(w.some(u => /Thomas/.test(u)) && w.some(u => /Edith/.test(u)), 'the dead ends are looked for');
  for (const u of w) assert.ok(!/Alice|Mary|Fenn|1990|1957/.test(u), u); assert.ok(A.leads);
});
