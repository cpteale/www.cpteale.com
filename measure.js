(() => {
  if (!['www.cpteale.com','cpteale.vercel.app'].includes(location.hostname) ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  function count(type, id) {
    fetch('/api/measure', {
      method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'origin',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({type, id, lang:document.documentElement.lang})
    }).catch(() => {});
  }
  const product = document.querySelector('#product');
  function page() { count('page', product ? 'support' : 'home'); }
  if (document.visibilityState === 'visible') page();
  else document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') page();
  }, {once:true});
  document.addEventListener('click', event => {
    const card = event.target.closest('.card[data-id]');
    if (card) count('project',card.dataset.id);
    if (product && event.target.closest('#email, #mailto')) count('email',product.value || 'general');
  });
})();
