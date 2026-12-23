(() => {
  if (!['www.cpteale.com','cpteale.vercel.app'].includes(location.hostname) ||
      navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const page=document.body.dataset.page;
  if(page==='account')return;
  function count(type, id, extra={}) {
    fetch('/api/measure', {
      method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'origin',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({type, id, lang:document.documentElement.lang,...extra})
    }).catch(() => {});
  }
  const product = document.querySelector('#product');
  function visit() {
    let ref='';
    try {if(document.referrer)ref=new URL(document.referrer).hostname;} catch {}
    const source=!ref||ref===location.hostname?'direct':/(^|\.)(google|bing|duckduckgo)\./.test(ref)?'search':/(^|\.)(instagram|facebook|youtube|reddit|linkedin|x)\.com$/.test(ref)?'social':'other';
    count('page',page || (product ? 'support' : 'home'),{product:page==='product'?location.pathname.split('/').filter(Boolean).at(-1):undefined,source});
  }
  if (document.visibilityState === 'visible') visit();
  else document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') visit();
  }, {once:true});
  document.addEventListener('click', event => {
    const download = event.target.closest('[data-download]');
    if (download) count('download',download.dataset.download);
    if (product && event.target.closest('#email, #mailto')) count('email',product.value || 'general');
  });
})();
