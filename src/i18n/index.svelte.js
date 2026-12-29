/* The English text is the key: t('Map') looks up fr.js and falls back to English.
   To add a language, copy fr.js, translate the right-hand side, and add it to LANGS. */
import fr from './fr.js';
import es from './es.js';
export const LANGS = { en: ['English', null], fr: ['Français', fr], es: ['Español', es] };
const REGION = { en: 'en-GB', fr: 'fr-FR', es: 'es-MX' }, AND = { en: ' and ', fr: ' et ', es: ' y ' };
const stored = (() => { try { return localStorage.getItem('storigin-lang'); } catch { } })();
const asked = (navigator.language || 'en').slice(0, 2);
let lang = $state(LANGS[stored] ? stored : LANGS[asked] ? asked : 'en');
export const locale = () => lang;
export function setLocale(l) { lang = l; try { localStorage.setItem('storigin-lang', l); } catch { } document.documentElement.lang = l; }
export function t(key, vars) {
  let s = LANGS[lang][1]?.[key] ?? key.replace(/ \(m\)$/, ''); // " (m)" marks the masculine form, for languages that need it
  /* {n|one|many}: the word agrees with the number */
  if (vars) s = s.replace(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g, (m, k, a, b) => (lang === 'fr' ? Math.abs(vars[k]) < 2 : vars[k] === 1) ? a : b).replace(/\{(\w+)\}/g, (m, k) => typeof vars[k] === 'number' && k !== 'y' && !/^y\d$/.test(k) ? num(vars[k]) : vars[k] ?? '');
  return s;
}
export const num = (n, d = 1) => n.toLocaleString(REGION[lang], { maximumFractionDigits: d }).replace(/\s/g, '\u202f');
export const list = a => a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + AND[lang] + a.at(-1);
export const ord = n => lang === 'fr' ? n + (n === 1 ? 'er' : 'e') : lang === 'es' ? n + '.º' : n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
