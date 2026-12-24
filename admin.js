(() => {
  const el = selector => document.querySelector(selector);
  const form = el('form');
  const panel = el('#dashboard');
  let activation = false, recovery = false, report, lang, version = 0;
  const t = (fr, en) => lang === 'fr' ? fr : en;
  const text = (selector,value) => { el(selector).textContent = value; };
  const number = n => n.toLocaleString(lang);
  const fmt = date => new Date(date).toLocaleDateString(lang,{day:'numeric',month:'short',timeZone:'UTC'});
  const msg = str => text('#message', str);
  function showForm() {
    el('#setup').hidden = el('#confirm').hidden = !activation;
    el('#code').required = el('#confirm input').required = activation;
    el('#password').autocomplete = activation ? 'new-password' : 'current-password';
    text('#form-title',activation ? t('Activer mon accès','Activate access') : t('Connexion','Sign in'));
    text('#hint',activation
      ? t('Saisis le code privé et choisis un mot de passe de 15 caractères minimum.','Enter your private code and choose a password with at least 15 characters.')
      : t('Connecte-toi pour gérer les produits, les actualités et le support de CPTEALE.','Sign in to manage CPTEALE products, news and support.'));
    text('#password-label',activation ? t('Nouveau mot de passe','New password') : t('Mot de passe','Password'));
    text('.primary',activation ? t('Activer mon compte','Activate account') : t('Se connecter','Sign in'));
    text('#toggle',activation ? t('Retour à la connexion','Back to sign in') : t('Première connexion','First sign-in'));
    el('#recover').hidden=activation;
    el('#toggle').hidden=!activation&&!['localhost','127.0.0.1'].includes(location.hostname)&&location.search!=='?setup';
    if (activation) el('#otp-box').hidden=true;
    text('#code-title',recovery?t('Code de secours','Recovery code'):t('Code d’activation à usage unique','Single-use activation code'));
    if(recovery){
      text('#form-title',t('Récupérer mon accès','Recover access'));
      text('#hint',t('Utilise un code de secours et un nouveau mot de passe de 15 caractères minimum. Cette opération réinitialise la double authentification et tous les codes.','Use a recovery code and a new password of at least 15 characters. This resets two-factor authentication and all codes.'));
      text('.primary',t('Réinitialiser','Reset password'));
    }
  }
  function translate() {
    lang = resolveLanguage(el('#locale').value,navigator.languages);
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-en]').forEach(node => {
      node.dataset.fr ??= node.textContent;
      node.textContent = t(node.dataset.fr,node.dataset.en);
    });
    showForm();
    if (report) render();
    document.dispatchEvent(new Event('adminlanguage'));
  }
  function rows(selector, items) {
    const container = el(selector);
    container.replaceChildren();
    const total = items.reduce((sum,[,n]) => sum+n,0);
    if (!total) {
      const empty = document.createElement('p');
      empty.textContent = t('Aucune activité sur cette période.','No activity in this period.');
      container.append(empty);
      return;
    }
    for (const [label,n] of items.slice(0,6)) {
      const line = document.createElement('div');
      line.className = 'item';
      const name = document.createElement('span');
      name.textContent = label;
      const value = document.createElement('b');
      value.textContent = number(n);
      const bar = document.createElement('progress');
      bar.max = total;
      bar.value = n;
      bar.setAttribute('aria-label',label);
      line.append(name,value);
      container.append(line,bar);
    }
  }
  function render() {
    const { time,days,rows:events } = report;
    function sum(metric,label,day) {
      return events.reduce((s,e) => e.metric === metric && (!label || label === e.label) &&
        (!day || day === e.day) ? s+e.n : s,0);
    }
    text('#views',number(sum('page')));
    text('#opens',number(sum('project')));
    text('#help',number(sum('page','support')));
    text('#mail',number(sum('email')));
    const series = Array.from({length:days},(_,i) => {
      const day = new Date(Date.parse(time) - (days-i-1)*86400000).toISOString().slice(0,10);
      return [fmt(day),sum(el('#chart').value,null,day)];
    });
    const peak = Math.max(1,...series.map(([,n]) => n));
    el('#plot').replaceChildren();
    for (const [label,n] of series) {
      const col = document.createElement('div');
      col.className = 'column';
      col.tabIndex = 0;
      col.title = label + ' · ' + number(n);
      col.setAttribute('aria-label',col.title);
      const bar = document.createElement('i');
      bar.style.height = (85*n/peak) + '%';
      if (days === 7 && n < 1000) col.append(number(n));
      for (const type of ['focus','pointerenter','click']) col.addEventListener(type,() => text('#point',col.title));
      col.append(bar);
      el('#plot').append(col);
    }
    const point = document.createElement('b');
    point.id = 'point';
    el('#dates').replaceChildren(series[0][0],point,series.at(-1)[0]);
    const ranked = (key,names) => [...new Set(events.filter(e => e.metric === key).map(e => e.label))]
      .map(id => [names(id),sum(key,id)]).sort((a,b) => b[1]-a[1]);
    const titles = new Map((report.titles || []).map(p => [p.id, t(...p.title)]));
    const titleOf = id => titles.get(id) || id;
    rows('#popular',ranked('project',titleOf));
    const countries = new Intl.DisplayNames([lang],{type:'region'});
    rows('#countries',ranked('country',id => countries.of(id) || id));
    rows('#devices',ranked('device',id => id === 'mobile' ? t('Mobile et tablette','Mobile and tablet') : t('Ordinateur','Desktop')));
    rows('#languages',ranked('lang',id => id === 'fr' ? t('Français','French') : t('Anglais','English')));
    text('#unique',number(sum('unique','daily',time.slice(0,10))));
    const {accounts,tickets,sales}=report.activity||{accounts:0,tickets:0,sales:{}};
    text('#activity',t('Comptes actifs','Active accounts')+' · '+number(accounts)+'   /   '+t('Demandes ouvertes','Open tickets')+' · '+number(tickets));
    text('#sales',Object.entries(sales).map(([currency,amount])=>new Intl.NumberFormat(lang,{style:'currency',currency}).format(amount/100)).join(' · ')||'—');
    rows('#sources',ranked('source',id=>({direct:t('Direct ou interne','Direct or internal'),social:t('Réseaux sociaux','Social'),search:t('Recherche','Search'),other:t('Autres sites','Other sites')})[id]||id));
    const kinds={website:t('Site officiel','Official site'),buy:t('Acheter','Buy'),download:t('Télécharger','Download'),source:t('Code source','Source code'),video:t('Vidéo','Video'),docs:'Documentation'};
    rows('#outbound',ranked('link',id=>{const [product,kind]=id.split(':');return titleOf(product)+' · '+(kinds[kind]||kind);}));
    rows('#aliases',ranked('alias',id=>'/'+id));
    rows('#downloads',ranked('download',titleOf));
    rows('#deliveries',ranked('delivery',titleOf));
    text('#stamp',t('Mis à jour le ','Updated ') + new Date(time).toLocaleString(lang));
  }
  function lock() {
    version++;
    report = null;
    document.dispatchEvent(new Event('adminlocked'));
    text('#unique','');
    panel.hidden = el('#out').hidden = true;
    for (const box of panel.querySelectorAll('article > div, article > strong')) box.replaceChildren();
    text('#stamp','');
    el('.login').hidden = false;
    form.reset();
  }
  function error(status) {
    if (status === 429) return t('Trop de tentatives. Réessaie dans 15 minutes.','Too many attempts. Try again in 15 minutes.');
    if (status === 401) return t('Accès refusé. Vérifie tes identifiants.','Access denied. Check your credentials.');
    return t('Service indisponible. Réessaie plus tard.','Service unavailable. Please try again later.');
  }
  const post = body => fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  async function load() {
    const request = ++version;
    msg('');
    el('#refresh').disabled = true;
    try {
      const response = await fetch('/api/admin?days=' + el('#range').value,{cache:'no-store'});
      if (request !== version) return;
      if (response.status === 401) { lock(); return; }
      if (!response.ok) throw Error();
      const next = await response.json();
      if (request !== version) return;
      report = next;
      render();
      el('.login').hidden = true;
      panel.hidden = el('#out').hidden = false;
      document.dispatchEvent(new Event('adminready'));
    } catch {
      if (request !== version) return;
      if (!report) lock();
      else el('#range').value = report.days;
      msg(error(503));
    } finally { el('#refresh').disabled = false; }
  }
  el('#toggle').onclick = () => { activation = !activation; recovery=false; form.reset(); msg(''); showForm(); };
  el('#recover').onclick = () => { activation=recovery=true; form.reset();msg('');showForm(); };
  document.addEventListener('expired',lock);
  el('#chart').onchange=()=>{if(report)render();};
  el('[data-tab="report"]').addEventListener('click',()=>{if(report)load();});
  form.onsubmit = async event => {
    event.preventDefault();
    const password = el('#password').value;
    if (activation && password !== el('#confirm input').value) {
      msg(t('Les mots de passe diffèrent.','Passwords do not match.')); return;
    }
    el('.primary').disabled = el('#toggle').disabled = true;
    try {
      const res = await post({action:recovery?'recover':activation?'activate':'login',code:el('#code').value.trim(),password,otp:el('#otp').value.trim()});
      if(res.status===428){
        el('#otp-box').hidden=false;el('#otp').focus();return;
      }
      if (!res.ok) { msg(error(res.status)); return; }
      form.reset();
      if(recovery){recovery=activation=false;showForm();msg(t('Mot de passe réinitialisé. Connecte-toi.','Password reset. Sign in.'));return;}
      activation = false;
      el('#otp-box').hidden=true;
      showForm();
      await load();
    } catch { msg(error(503)); }
    finally { el('.primary').disabled = el('#toggle').disabled = false; }
  };
  el('#out').onclick = async () => {
    try {
      const res = await post({action:'logout'});
      if (!res.ok) throw Error();
      lock();
      msg('');
    } catch { msg(t('Déconnexion impossible. Réessaie.','Sign-out failed. Try again.')); }
  };
  el('#locale').onchange = translate;
  el('#range').onchange = el('#refresh').onclick = load;
  window.addEventListener('pagehide',lock);
  window.addEventListener('pageshow',e => {if(e.persisted) load();});
  document.addEventListener('visibilitychange',() => { if (!document.hidden && report) load(); });
  try { el('#locale').value = localStorage.getItem('cpteale-language') || 'auto'; } catch {}
  translate();
  load();
})();
