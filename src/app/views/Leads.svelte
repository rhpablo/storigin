<script>
  import { S, pick, panel } from '../state.svelte.js';
  import { atlas, fullName, years, kinship, placeName } from '../model.svelte.js';
  import { workshop, track } from '../studio/workshop.svelte.js';
  import { t } from '../../i18n/index.svelte.js';
  const A = atlas(), STATUS = [['todo', 'To search'], ['searching', 'Searching'], ['found', 'Found'], ['none', 'Nothing found']];
  let only = $state('all'), wt = $state(false);
  /* where the line stops: direct ancestors with a parent unknown, nearest first */
  const ends = $derived(A.raw.people.filter(p => p.sosa && !p.living && (p.surname || p.given) && (!p.father || !p.mother) && A.on(p, S.side)).sort((a, b) => a.sosa - b.sosa));
  const notes = $derived(workshop.on ? Object.fromEntries(workshop.edits.filter(e => e.op === 'research').map(e => [e.id, e])) : A.raw.research || {});
  const status = p => notes[p.id]?.status || 'todo', strong = p => (A.leads[p.id] || []).some(m => m.score >= .8), gen = p => Math.floor(Math.log2(p.sosa)) + 1;
  const shown = $derived(ends.filter(p => (only === 'all' || status(p) === only) && (!wt || strong(p))));
  const groups = $derived(Object.entries(shown.reduce((m, p) => ((m[gen(p)] ||= []).push(p), m), {})));
  const count = k => ends.filter(p => status(p) === k).length;
  /* the place to search: the person's own, otherwise the child's, whose records name the parents' parish */
  const child = new Map(); for (const q of A.raw.people) for (const k of [q.father, q.mother]) if (k && !child.has(k)) child.set(k, q);
  const where = p => { const e = [p.birth, p.death, ...(p.unions || [])].find(x => x?.place != null), c = child.get(p.id); const x = e || (c && [c.birth, ...(c.unions || [])].find(y => y?.place != null)); return x ? placeName(A.places[x.place]) : ''; };
</script>
<div class="page scroll" style:right="{panel()}px">
  <h2>{t('Where the lines stop')}</h2>
  <p class="say">{t('The direct ancestors whose father or mother is unknown, nearest first. Open one to see the searches already prepared for them.')}{#if workshop.on}{' '}{t('Mark where each search stands: it is kept with your corrections.')}{/if}</p>
  <p class="sum">{t('{n} {n|line stops|lines stop} on this side: {a} found, {b} being searched.', { n: ends.length, a: count('found'), b: count('searching') })}</p>
  <p class="filters" role="group" aria-label={t('Show')}>
    <button class:on={only === 'all'} aria-pressed={only === 'all'} onclick={() => only = 'all'}>{t('All')}</button>{#each STATUS as [k, n]}<button class:on={only === k} aria-pressed={only === k} onclick={() => only = k}>{t(n)} <small>{count(k)}</small></button>{/each}
    <label><input type="checkbox" bind:checked={wt}> {t('Only with a WikiTree match')}</label>
  </p>
  {#each groups as [g, list] (g)}
    <h3>{t('Generation {n}', { n: g })}</h3>
    <ul class="rows">{#each list as p (p.id)}{@const r = notes[p.id]}
      <li class:done={status(p) === 'found' || status(p) === 'none'}>
        <button class="who" onclick={() => pick(p)}><span class="link">{fullName(p)}</span><small>{years(p)}{where(p) ? ' · ' + where(p) : ''}</small><small>{kinship(A, p, S.side)} · {!p.father && !p.mother ? t('Father and mother unknown') : !p.father ? t('Father unknown') : t('Mother unknown')}{#if strong(p)} · <b>{t('WikiTree match')}</b>{/if}</small></button>
        {#if workshop.on}<div class="track"><select class="field" value={status(p)} aria-label={t('Where the search stands')} onchange={e => track(p.id, { status: e.currentTarget.value })}>{#each STATUS as [k, n]}<option value={k}>{t(n)}</option>{/each}</select>
          <input class="field" value={r?.note || ''} placeholder={t('Your notes: books searched, years, what was found')} aria-label={t('Your notes: books searched, years, what was found')} onchange={e => track(p.id, { note: e.currentTarget.value })}></div>
        {:else if r?.status || r?.note}<p class="note">{t(STATUS.find(s => s[0] === status(p))[1])}{r.note ? ' · ' + r.note : ''}</p>{/if}
      </li>{/each}</ul>
  {:else}<p class="none">{t('Nothing to show with these filters.')}</p>{/each}
</div>
<style>
  .page{position:fixed;inset:78px 0 0;padding:clamp(10px,3vh,30px) clamp(24px,6vw,110px) 80px;transition:right .38s}
  h2{font-size:30px;color:var(--b);margin:20px 0 4px}h3{font-size:22px;color:var(--b);margin:34px 0 4px}.say{max-width:70ch;color:var(--pale);margin-bottom:10px}.sum{font-size:21px}
  .filters{display:flex;flex-wrap:wrap;gap:6px 20px;align-items:baseline;margin:14px 0 6px;font:400 17px "Alegreya Sans"}.filters button{padding:6px 0;color:var(--pale)}.filters .on{color:var(--ink);text-decoration:underline;text-underline-offset:.25em}.filters small{font-size:14px}
  .rows{list-style:none;margin:6px 0 0;padding:0;border-top:1px solid var(--hair);max-width:1000px}.rows>li{border-bottom:1px solid var(--hair);padding:10px 0;display:grid;grid-template-columns:1fr minmax(220px,360px);gap:8px 24px;align-items:start}
  .who{text-align:left;display:block;line-height:1.3}.who small{display:block;color:var(--pale);font-size:16px}.who b{font-weight:500;color:var(--b)}.done .who .link{text-decoration-color:transparent;color:var(--pale)}
  .track{display:grid;gap:6px}.field{font:400 16px Spectral;color:var(--ink);background:#FBF7ED;border:0;border-bottom:1px solid var(--ink);padding:6px;border-radius:0;width:100%}.note{margin:0;color:var(--pale);font-size:16px}
  .none{margin-top:12vh;text-align:center;font-size:22px}
  @media(max-width:760px){.page{inset:104px 0 0;padding:6px 18px 60px}.rows>li{grid-template-columns:1fr}}
</style>
