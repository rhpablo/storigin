/* Your tree, with your corrections, as a GEDCOM file another program can import.
   The records of the export are kept as they came, tags Storigin does not read included; corrections are
   written into them, and parents found later are added. Living people are left out unless asked for. */
import { decode, parseTree, parseGedcom, EVENTS } from './gedcom.js';
import { applyEdits } from './edits.js';
import { findLiving, redact, LIVING_YEARS } from './privacy.js';

const TAG = {}; for (const [k, v] of Object.entries(EVENTS)) TAG[v] ||= k;
const node = (tag, value = '', kids = [], id = null) => ({ tag, value: value ?? '', id, kids });
const kid = (n, t) => n.kids.find(k => k.tag === t);
const put = (n, t, v) => { const k = kid(n, t); if (k) k.value = v; else n.kids.push(node(t, v)); };
const fill = (n, e, source) => { if (e?.date) n.kids.push(node('DATE', e.date)); if (e?.place) n.kids.push(node('PLAC', e.place)); if (source) n.kids.push(node('SOUR', source)); return n; };
const deg = (v, pos, neg) => (v < 0 ? neg : pos) + Math.abs(v).toFixed(5).replace(/\.?0+$/, '');

/* a file name that never replaces an older one from another day */
export const treeName = (d = new Date()) => `tree_${d.getFullYear()}_${String(d.getMonth() + 1).padStart(2, '0')}_${String(d.getDate()).padStart(2, '0')}.ged`;

export function exportGedcom(bytes, edits = [], { living: keepLiving = false, livingYears = LIVING_YEARS, now = new Date() } = {}) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), roots = parseTree(decode(u8)), tree = parseGedcom(u8);
  const fixed = applyEdits(tree, edits), by = new Map(roots.filter(r => r.id).map(r => [r.id, r])), indi = id => by.get(id);

  /* corrections about people already in the export */
  for (const [e, p] of fixed.who) {
    const r = p && indi(p.id); if (!r || r.tag !== 'INDI') continue;
    if (e.op === 'event') { const ev = e.event || {}, t = TAG[ev.type] || 'EVEN', n = node(t, t === 'OCCU' ? ev.text || '' : ''); fill(n, ev, ev.source); if (t === 'EVEN' && (ev.label || ev.type)) n.kids.push(node('TYPE', ev.label || ev.type)); if (ev.text && t !== 'OCCU') n.kids.push(node('NOTE', ev.text)); r.kids.push(n); continue; }
    if (e.op !== 'person') continue; const s = e.set || {};
    if (s.given != null || s.surname != null || s.nick != null) {
      const N = kid(r, 'NAME') || (r.kids.unshift(node('NAME')), r.kids[0]), m = /^([^/]*)\/([^/]*)\/?(.*)$/.exec(N.value) || [, N.value, '', ''];
      const g = s.given ?? m[1].trim(), sn = s.surname ?? m[2].trim(); N.value = `${g} /${sn}/${m[3] || ''}`.trim();
      if (s.given != null && kid(N, 'GIVN')) put(N, 'GIVN', g); if (s.surname != null && kid(N, 'SURN')) put(N, 'SURN', sn); if (s.nick != null) put(N, 'NICK', s.nick);
    }
    if (s.occupation != null) { r.kids = r.kids.filter(k => k.tag !== 'OCCU'); if (s.occupation) r.kids.push(node('OCCU', s.occupation)); }
    for (const [k, t] of [['birth', 'BIRT'], ['death', 'DEAT']]) if (s[k]) {
      const ev = kid(r, t) || (r.kids.push(node(t)), r.kids.at(-1));
      if (s[k].date != null) put(ev, 'DATE', s[k].date);
      if (s[k].place != null) { const pl = kid(ev, 'PLAC'); if (pl) { pl.value = s[k].place; pl.kids = pl.kids.filter(x => x.tag !== 'MAP'); } else ev.kids.push(node('PLAC', s[k].place)); }
    }
    if (s.bio && !r.kids.some(k => k.tag === 'NOTE' && k.value === s.bio)) r.kids.push(node('NOTE', s.bio));
  }

  /* parents found later: a new person, and a family to hold them */
  for (const a of fixed.added) {
    const n = a.edit.person, p = node('INDI', '', [node('NAME', `${n.given || ''} /${n.surname || ''}/`.trim()), node('SEX', a.role === 'father' ? 'M' : 'F')], a.id);
    for (const [k, t] of [['birth', 'BIRT'], ['death', 'DEAT']]) if (n[k]) p.kids.push(fill(node(t), n[k], a.edit.source));
    if (a.edit.source) p.kids.push(node('SOUR', a.edit.source)); p.kids.push(node('NOTE', 'Added with Storigin.' + (a.edit.source ? ' Source: ' + a.edit.source : '')), node('FAMS', `@${a.family}@`));
    let f = by.get(a.family);
    if (!f) { f = node('FAM', '', [node('CHIL', `@${a.child}@`)], a.family); by.set(a.family, f); roots.splice(roots.length - 1, 0, f); indi(a.child)?.kids.push(node('FAMC', `@${a.family}@`)); }
    f.kids.unshift(node(a.role === 'father' ? 'HUSB' : 'WIFE', `@${a.id}@`)); by.set(a.id, p); roots.splice(roots.length - 1, 0, p);
  }

  /* where a place really is, for the programs that read coordinates */
  const fixes = fixed.places, walk = (n, f) => { f(n); n.kids.forEach(k => walk(k, f)); };
  if (Object.keys(fixes).length) for (const r of roots) walk(r, n => { const x = n.tag === 'PLAC' && fixes[n.value.trim()]; if (x && !kid(n, 'MAP')) n.kids.push(node('MAP', '', [node('LATI', deg(x.lat, 'N', 'S')), node('LONG', deg(x.lon, 'E', 'W'))])); });
  /* words written where a place should be: kept, as a note */
  if (fixed.notes.size) for (const r of roots) walk(r, n => { const k = n.kids.findIndex(x => x.tag === 'PLAC' && fixed.notes.has(x.value.trim())); if (k >= 0) n.kids[k] = node('NOTE', n.kids[k].value.trim()); });
  /* pictures tied to people in the workshop */
  for (const m of Object.values(fixed.media)) if (!m.hidden && m.people?.length && /[./\\]/.test(m.file)) for (const id of m.people) { const r = indi(id); if (r && !r.kids.some(k => k.tag === 'OBJE' && kid(k, 'FILE')?.value === m.file)) r.kids.push(node('OBJE', '', [node('FILE', m.file), ...(m.title ? [node('TITL', m.title)] : [])])); }

  /* the living: out, with every link to them and every note that names them */
  const { living } = findLiving(tree, now.getFullYear(), livingYears); let out = roots;
  if (!keepLiving && living.size) {
    const gone = new Set([...living].map(i => `@${i}@`)), theirs = new Set();
    for (const i of living) walk(indi(i) || node('X'), n => { if (/^@[^@]+@$/.test(n.value)) theirs.add(n.value); });
    out = roots.filter(r => !(r.tag === 'INDI' && living.has(r.id)));
    for (const r of out) walk(r, n => { n.kids = n.kids.filter(k => !(['HUSB', 'WIFE', 'CHIL', 'ASSO', 'FAMC', 'FAMS'].includes(k.tag) && gone.has(k.value.trim()))); if (n.tag === 'NOTE' || n.tag === 'TEXT') n.value = redact(tree, living, n.value); });
    out = out.filter(r => r.tag !== 'FAM' || r.kids.some(k => ['HUSB', 'WIFE', 'CHIL'].includes(k.tag)));
    const used = new Set(); for (const r of out) walk(r, n => { if (n !== r && /^@[^@]+@$/.test(n.value)) used.add(n.value); });
    out = out.filter(r => !(r.id && theirs.has(`@${r.id}@`) && !used.has(`@${r.id}@`) && ['OBJE', 'NOTE'].includes(r.tag)));
  }

  /* the header says what the file now is */
  const head = out.find(r => r.tag === 'HEAD'); if (head) { put(head, 'CHAR', 'UTF-8'); const d = kid(head, 'DATE'); const v = now.toUTCString().split(' ').slice(1, 4).join(' ').toUpperCase(); if (d) { d.value = v; d.kids = []; } else head.kids.push(node('DATE', v)); }
  if (!out.some(r => r.tag === 'TRLR')) out.push(node('TRLR'));
  return { text: write(out), added: fixed.added.length, lost: fixed.lost.length, living: keepLiving ? 0 : living.size };
}

/* one record to lines: long values cut with CONC, new lines with CONT */
function write(roots) {
  const L = [], emit = (n, lv) => {
    const raw = String(n.value ?? ''), v = /^@[^@\s]+@$/.test(raw.trim()) ? raw.trim() : raw.replace(/^@/, '@@'), [first, ...more] = v.split('\n');
    const cut = (s, lead) => { const parts = []; while (s.length > 200) { parts.push(s.slice(0, 200)); s = s.slice(200); } parts.push(s); L.push(lead + (parts[0] ? ' ' + parts[0] : '')); for (const x of parts.slice(1)) L.push(`${lv + 1} CONC ${x}`); };
    cut(first, `${lv}${n.id ? ` @${n.id}@` : ''} ${n.tag}`); for (const m of more) cut(m, `${lv + 1} CONT`);
    for (const k of n.kids) emit(k, lv + 1);
  };
  for (const r of roots) emit(r, 0);
  return L.join('\n') + '\n';
}
