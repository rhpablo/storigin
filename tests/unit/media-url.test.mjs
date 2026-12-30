import test from 'node:test'; import assert from 'node:assert/strict';
import { parseGedcom } from '../../src/core/gedcom.js'; import { matchMedia, urlName } from '../../src/core/media.js';
import { small, bytes } from './helpers.mjs';
const U = 'https://media.example.org/service/storage/patron/v2/TH-904-123456-78-9/dist.jpg?ctx=Public';

test('a picture known only by its web address finds its person once downloaded', () => {
  assert.equal(urlName(U), 'TH-904-123456-78-9'); assert.equal(urlName('photos/IMG_0042.jpg'), null);
  const t = parseGedcom(bytes(small().replace('0 @I5@ INDI', `0 @I5@ INDI\n1 OBJE\n2 FORM URL\n2 TITL Wedding portrait\n2 FILE ${U}`)));
  const [m, other] = matchMedia(t, [{ path: 'web-media/TH-904-123456-78-9.jpg' }, { path: 'web-media/TH-904-999999-11-1.jpg' }]);
  assert.deepEqual(m.people, ['I5']); assert.equal(m.evidence, 'path'); assert.equal(m.title, 'Wedding portrait'); assert.ok(!other.evidence, 'an unknown address is tied to someone');
});
