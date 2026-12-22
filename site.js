const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const header = $('.topbar');
const toggle = $('.toggle');
const language = $('#language');
const languages = $('#languages');
let en = false;
const t = ([fr, english]) => en ? english : fr;
function menu(open) {
  header.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', open);
  $('.toggle use').setAttribute('href', open ? '#cross' : '#menu');
}
function languageMenu(open) {
  languages.hidden = !open;
  language.setAttribute('aria-expanded', open);
}
toggle.addEventListener('click', () => menu(!header.classList.contains('open')));
language.addEventListener('click', () => languageMenu(languages.hidden));
document.addEventListener('click', event => {
  if (!event.target.closest('.toggle')) menu(false);
  if (!event.target.closest('.language')) languageMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!languages.hidden) {
    languageMenu(false);
    language.focus();
  } else if (header.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) menu(false);
  if (!event.target.closest('.language')) languageMenu(false);
});


const storageKey = 'cpteale-language';
function readPreference() {
  try { return localStorage.getItem(storageKey) || 'auto'; }
  catch { return 'auto'; }
}
let preference = readPreference();
function translate() {
  const code = resolveLanguage(preference, navigator.languages?.length ? navigator.languages : [navigator.language || '']);
  en = code === 'en';
  document.documentElement.lang = code;
  $('#language span').textContent = code.toUpperCase();
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === preference));
  for (const [selector, field] of [['en', 'textContent'], ['label', 'ariaLabel'], ['alt', 'alt'], ['description', 'content']]) {
    $$('[data-' + selector + ']').forEach(node => {
      node.dataset.fr ??= node[field];
      node[field] = en ? node.dataset[selector] : node.dataset.fr;
    });
  }
  document.dispatchEvent(new Event('localechange'));
}
$$('[data-lang]').forEach(button => button.addEventListener('click', () => {
  preference = button.dataset.lang;
  try {
    if (preference === 'auto') localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, preference);
  } catch {}
  translate();
  languageMenu(false);
  language.focus();
}));
window.addEventListener('languagechange', translate);
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    preference = readPreference();
    translate();
  }
});
translate();
