import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { parseGedcom } from '../../src/core/gedcom.js'; import { applyEdits, fingerprint, parentId } from '../../src/core/edits.js'; import { exportGedcom, treeName } from '../../src/core/gedcom-write.js';
import { small, bytes, indi, G } from './helpers.mjs';
const T = s => parseGedcom(bytes(s)), named = (t, g) => Object.values(t.people).find(p => p.names[0].given === g);
const thomas = t => named(t, 'Thomas'), src = 'WikiTree Woodrow-5, https://www.wikitree.com/wiki/Woodrow-5';
const father = t => ({ op: 'parent', id: thomas(t).id, key: fingerprint(thomas(t)), role: 'father', person: { given: 'Henry', surname: 'Woodrow', birth: { date: '1861', place: 'Ashford, Kent, England' } }, source: src });

test('a parent correction adds a person, once, and a grandparent can follow', () => {
  const t = T(small()), e = father(t), r = applyEdits(t, [e]), h = named(t, 'Henry');
  assert.equal(r.added.length, 1); assert.equal(h.id, parentId(e)); assert.equal(t.families[thomas(t).parentsIn[0].family].husband, h.id); assert.deepEqual(h.sources, [src]);
  const t2 = T(small()), up = { op: 'parent', id: parentId(e), role: 'mother', person: { given: 'Ann', surname: 'Pike' } }, r2 = applyEdits(t2, [father(t2), up]);
  assert.equal(r2.added.length, 2, 'a mother for the new father'); assert.equal(t2.families[named(t2, 'Henry').parentsIn[0].family].wife, named(t2, 'Ann').id);
  const t3 = T(small(indi('I9', 'Hal', 'Woodrow', 'M', '1860', '1930'), '0 @F9@ FAM', '1 HUSB @I9@', '1 CHIL @I4@')), r3 = applyEdits(t3, [father(t3)]);
  assert.equal(r3.added.length, 0, 'the export already has a father: nothing doubled');
});

test('the GEDCOM keeps the export, adds the corrections and reads back', () => {
  const t = T(small('0 @N1@ NOTE A note long enough ' + 'to be cut '.repeat(40) + '\n1 CONT second line')), edits = [father(t), { op: 'person', id: thomas(t).id, key: fingerprint(thomas(t)), set: { occupation: 'Ploughman', death: { place: 'Whitby' } } }, { op: 'place', label: 'Ashford, Kent, England', name: 'Ashford', lat: 51.15, lon: 0.87 }];
  const { text, added, living } = exportGedcom(bytes(small('0 @N1@ NOTE A note long enough ' + 'to be cut '.repeat(40) + '\n1 CONT second line')), edits, { living: true, now: new Date(2026, 11, 29) });
  assert.equal(added, 1); assert.equal(living, 0); assert.ok(text.split('\n').every(l => l.length < 260), 'long lines are cut');
  const b = parseGedcom(bytes(text)), th = thomas(b), h = named(b, 'Henry');
  assert.equal(Object.keys(b.people).length, 6); assert.equal(b.families[th.parentsIn[0].family].husband, h.id); assert.deepEqual(h.events.find(e => e.type === 'birth').date.a, [1861, 0, 0]);
  assert.ok(th.events.some(e => e.type === 'occupation' && /Ploughman/.test(e.value || '')), 'occupation'); assert.equal(th.events.find(e => e.type === 'death').place, 'Whitby');
  assert.match(text, /3 MAP\n4 LATI N51\.15\n4 LONG E0\.87/); const rec = text.split('0 @I4@ INDI')[1].split('\n0 ')[0]; assert.match(rec, /1 OCCU Ploughman/); assert.ok(!/Farm labourer/.test(rec), 'old occupation replaced');
  assert.match(text, /1 CHAR UTF-8/); assert.match(text, /1 DATE 29 DEC 2026/); assert.match(text, /0 TRLR\n$/);
});

test('without the living: no name, no link, no note that names them', () => {
  const t = small('0 @I6@ INDI', '1 NAME Ruth /Woodrow/', '1 NOTE Ruth is the daughter of Alice Woodrow.');
  const { text, living } = exportGedcom(bytes(t), [], { now: new Date(2025, 0, 1) }), b = parseGedcom(bytes(text));
  assert.ok(living >= 2); assert.ok(!/Alice|Fenn/.test(text), 'a living name is left'); assert.ok(named(b, 'Peter') && named(b, 'Thomas'));
  for (const f of Object.values(b.families)) for (const x of [f.husband, f.wife, ...f.children]) assert.ok(!x || b.people[x], 'a link to someone removed');
});

test('the file is named by its day', () => { assert.equal(treeName(new Date(2027, 0, 5)), 'tree_2027_01_05.ged'); });

test('the demo family survives the round trip', () => {
  const d = readFileSync('public/demo/demo-family.gedcom.txt'), a = parseGedcom(new Uint8Array(d)), b = parseGedcom(bytes(exportGedcom(new Uint8Array(d), [], { living: true }).text));
  assert.equal(Object.keys(b.people).length, Object.keys(a.people).length); assert.equal(Object.keys(b.families).length, Object.keys(a.families).length);
  for (const [id, p] of Object.entries(a.people)) { assert.deepEqual(b.people[id].names[0], p.names[0], id); assert.equal(b.people[id].events.length, p.events.length, id); }
});

test('words written where a place should be become a note', () => {
  const g = small().replaceAll('2 PLAC Ashford, Kent, England', '2 PLAC Original settler of the valley'), t = T(g), e = { op: 'place', label: 'Original settler of the valley', none: true };
  applyEdits(t, [e]); const b = thomas(t).events.find(x => x.type === 'birth');
  assert.equal(b.place, null); assert.match(b.note, /Original settler/);
  const { text } = exportGedcom(bytes(g), [e], { living: true }); assert.ok(!/PLAC Original settler/.test(text)); assert.match(text, /2 NOTE Original settler of the valley/);
});
