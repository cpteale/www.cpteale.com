// A manual selection always takes priority over browser preferences.
function resolveLanguage(preference, browserLanguages) {
  if (preference === 'fr' || preference === 'en') return preference;
  for (const tag of browserLanguages) {
    const code = tag.toLowerCase().split(/[-_]/)[0];
    if (code === 'fr' || code === 'en') return code;
  }
  return 'en';
}

if (typeof module !== 'undefined') module.exports = resolveLanguage;
