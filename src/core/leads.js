/* Leads: where to look next for a person, and what WikiTree already knows.
   The search links send nothing by themselves: the reader clicks. The WikiTree lookup does send
   names of dead direct ancestors, so it runs only when asked for (npm run atlas -- --wikitree). */
import { words, similar, norm } from './text.js';

const Y = d => d?.a?.[0] || null;
const town = (atlas, e) => e?.place != null ? atlas.places[e.place]?.name : e?.label?.split(',')[0] || null;
const given1 = p => (p.given || '').split(/\s+/)[0];
const qs = o => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');

/* ——— one-click searches, filled in with what the tree knows ——— */
export function searchLinks(atlas, p) {
  if (!p || p.living || !p.surname) return [];
  const g = p.given || '', s = p.surname, b = Y(p.birth?.date), d = Y(p.death?.date), where = town(atlas, p.birth) || town(atlas, p.death);
  const span = b ? { from: b - 5, to: b + 5 } : null, fs = kind => `https://www.familysearch.org/search/${kind}/results?` + qs({ 'q.givenName': g, 'q.surname': s, 'q.birthLikeDate.from': span?.from, 'q.birthLikeDate.to': span?.to, 'q.birthLikePlace': where, 'q.deathLikeDate.from': d && d - 2, 'q.deathLikeDate.to': d && d + 2 });
  return [
    ['FamilySearch', fs('record')],
    ['FamilySearch Tree', fs('tree')],
    ['WikiTree', 'https://www.wikitree.com/index.php?' + qs({ title: 'Special:SearchPerson', wpFirst: given1(p), wpLast: s, wpBirthDate: b, wpDeathDate: d })],
    ['Geneanet', 'https://www.geneanet.org/fonds/individus/?' + qs({ go: 1, nom: s, prenom: given1(p), ...(span ? { type_periode: 'between', from: span.from, to: span.to } : {}) })],
    ['MyHeritage', 'https://www.myheritage.com/research?' + qs({ formId: 'master', formMode: 1, action: 'query', qname: `Name fn.${given1(p)} ln.${s}`, ...(b ? { 'qevents-event1': `Event et.birth ey.${b}` } : {}) })],
    ['Ancestry', 'https://www.ancestry.com/search/?' + qs({ name: `${g}_${s}`, birth: b, death: d })],
    ['Find a Grave', 'https://www.findagrave.com/memorial/search?' + qs({ firstname: given1(p), lastname: s, birthyear: b, birthyearfilter: b && 5, deathyear: d, deathyearfilter: d && 5 })],
    ['Geni', 'https://www.geni.com/search?' + qs({ search_type: 'people', names: `${g} ${s}` })],
  ].map(([site, url]) => ({ site, url }));
}

/* ——— WikiTree: profiles that may be the same person, with the parents the tree is missing ——— */
export const WIKITREE = 'https://api.wikitree.com/api.php'; const FIELDS = 'Id,Name,FirstName,MiddleName,LastNameAtBirth,BirthDate,DeathDate,BirthLocation,DeathLocation,Father,Mother';
const wy = s => +(s || '').slice(0, 4) || null, full = x => [x.FirstName, x.MiddleName, x.LastNameAtBirth].filter(Boolean).join(' ');
const brief = x => x && { key: x.Name, name: full(x), given: [x.FirstName, x.MiddleName].filter(Boolean).join(' '), surname: x.LastNameAtBirth || '', born: wy(x.BirthDate), died: wy(x.DeathDate), place: x.BirthLocation || null, deathPlace: x.DeathLocation || null };

/* the words that tell places apart: "San", "de", kingdoms and countries do not */
const STOP = new Set('san santa santo sao saint st de del la las los el le les y e of the nueva nuevo new reino reinos kingdom virreinato provincia province intendencia territory county condado distrito district espana spain mexico usa united states castilla andalucia andalusia'.split(' '));
/* colonial provinces are names in their own right, not "new" + a country */
const sig = t => new Set(norm(t).replace(/\b(nuevo|new) mexico\b/g, 'nuevomexico').replace(/\bnueva (vizcaya|galicia|leon|santander)\b/g, 'nueva$1').split(' ').filter(w => w.length > 2 && !STOP.has(w)));
const placesOf = (atlas, ...E) => E.flatMap(e => e?.place != null ? [atlas.places[e.place]?.name, atlas.places[e.place]?.region] : [e?.label]).filter(Boolean).join(' ');

/* how much a profile looks like the person: names and years, then the place weighs in; 1 is a perfect match */
export function likeness(atlas, p, x) {
  const sur = words(p.surname), got = words(x.LastNameAtBirth), first = words(p.given), theirs = words([x.FirstName, x.MiddleName].join(' '));
  const ns = sur.length && got.length ? Math.max(...sur.map(a => Math.max(...got.map(b => similar(a, b))))) : 0;
  const ng = first.length && theirs.length ? first.filter(a => theirs.some(b => similar(a, b) > .8)).length / first.length : 0;
  const yb = Y(p.birth?.date), yd = Y(p.death?.date), years = [[yb, wy(x.BirthDate)], [yd, wy(x.DeathDate)]].filter(([a, b]) => a && b).map(([a, b]) => Math.max(0, 1 - Math.abs(a - b) / 10));
  /* a shared place word: the same person; the same event somewhere precise and different: someone else, most likely;
     a precise place that matches nothing of theirs: leaning that way; a region or nothing: a doubt */
  const all = sig(placesOf(atlas, p.birth, p.death, p.burial, ...(p.unions || []).filter(u => !u.hidden))), there = sig([x.BirthLocation, x.DeathLocation].join(' '));
  const precise = loc => sig(loc || '').size > 1, clash = (mine, loc) => mine.size > 0 && precise(loc);
  const place = [...there].some(w => all.has(w)) ? 1 : clash(sig(placesOf(atlas, p.birth)), x.BirthLocation) || clash(sig(placesOf(atlas, p.death, p.burial)), x.DeathLocation) ? .7 : all.size && (precise(x.BirthLocation) || precise(x.DeathLocation)) ? .75 : .9;
  return +((ns * .3 + ng * .3 + (years.length ? years.reduce((a, b) => a + b) / years.length : .5) * .4) * place).toFixed(2);
}

/* the direct ancestors whose line stops: one parent or both unknown */
export const deadEnds = atlas => atlas.people.filter(p => p.sosa && !p.living && p.surname && (!p.father || !p.mother));

export async function wikitree(net, atlas, { api = WIKITREE, progress = () => { }, keep = .6, max = 3 } = {}) {
  const out = {}, list = deadEnds(atlas); let n = 0;
  for (const p of list) {
    const b = Y(p.birth?.date), d = Y(p.death?.date);
    const r = await net.get(api + '?' + qs({ action: 'searchPerson', appId: 'storigin', FirstName: given1(p), LastName: p.surname, BirthDate: b && `${b}-00-00`, DeathDate: d && `${d}-00-00`, dateSpread: 5, limit: 10, fields: FIELDS }), { pick: r => r?.[0]?.matches || [] }).catch(() => []);
    const best = r.filter(x => x.Name).map(x => ({ x, s: likeness(atlas, p, x) })).filter(m => m.s >= keep).sort((a, b) => b.s - a.s).slice(0, max);
    const ids = best.flatMap(m => [m.x.Father, m.x.Mother]).filter(Boolean), parents = {};
    if (ids.length) Object.assign(parents, await net.get(api + '?' + qs({ action: 'getPeople', appId: 'storigin', keys: ids.join(','), fields: FIELDS.replace(',Father,Mother', '') }), { pick: r => Object.fromEntries(Object.values(r?.[0]?.people || {}).map(x => [x.Id, brief(x)])) }).catch(() => ({})));
    if (best.length) out[p.id] = best.map(({ x, s }) => ({ ...brief(x), score: s, father: parents[x.Father] || null, mother: parents[x.Mother] || null }));
    progress(++n, list.length);
  }
  return out;
}
