(()=>{
  const main=$('#main'),w=words;
  let version=0;
  async function api(action,fields={}){
    const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...fields})});
    if(!r.ok)throw Object.assign(Error(),{status:r.status});
    if(r.status!==204)return r.json();
  }
  function button(label,fn,cls='secondary'){
    const b=node('button',cls,label);
    b.type=fn?'button':'submit';
    if(fn)b.onclick=()=>run(b,fn);
    return b;
  }
  async function run(b,fn){
    if(b.disabled)return;
    b.disabled=true;
    const note=$('.account-note');
    note.textContent='';
    const id=version;
    try {await fn();}
    catch(e){
      if(id!==version)return;
      if(e.status===401 && $('.library'))return show();
      note.textContent=e.status===429?w('Réessayez dans quelques minutes.','Please try again in a few minutes.'):
        e.status===409?w('Cet identifiant est indisponible. Choisissez-en un autre.','This username is unavailable. Please choose another.'):
        e.status===401?w('Identifiant, mot de passe ou code incorrect.','Invalid username, password or code.'):
        e.status===403?w('Accès refusé. Actualisez la page.','Access denied. Please refresh.'):
        w('Action indisponible. Vérifiez les champs ou contactez le support.','Unable to proceed. Check the fields or contact support.');
      note.scrollIntoView({block:'center'});
    } finally {b.disabled=false;}
  }
  function field(form,label,type,auto,max){
    const l=node('label','',label);
    const input=node(type==='area'?'textarea':'input');
    if(type!=='area')input.type=type;
    Object.assign(input,{required:true,autocomplete:auto,maxLength:max,spellcheck:false});
    l.append(input);form.append(l);
    return input;
  }
  function submit(form,label,fn){
    const b=button(label,null,'cta');form.append(b);
    form.onsubmit=e=>{e.preventDefault();run(b,fn);};
  }
  function shell(title){
    const wrap=node('section','wrap account');
    const note=node('p','account-note');note.setAttribute('role','alert');
    wrap.append(node('p','eyebrow','CPTEALE'),node('h1','',title),note);
    main.replaceChildren(wrap);
    return wrap;
  }
  let mode='login',recovery='';
  function login(action='login'){
    ++version;
    mode=action;
    const signin=action==='login',invite=action==='activate',reset=action==='recover';
    const title={register:w('Créer mon compte','Create account'),activate:w('Activer mon compte','Activate account'),recover:w('Récupérer mon compte','Recover account'),login:w('Connexion','Sign in')}[action];
    const wrap=shell(w('Espace client','Customer area'));
    const grid=node('div','account-grid');
    const form=node('form','access');form.method='post';
    form.append(node('h2','',title));
    if(signin)form.append(button(w('Créer un compte','Create account'),()=>login('register')));
    else form.append(button(w('Retour à la connexion','Back to sign in'),()=>login()));
    if(action==='register')form.append(node('p','legend',w('Choisissez un pseudonyme de 3 à 36 caractères, avec des lettres sans accent, des chiffres ou des tirets.','Choose a username with 3 to 36 letters, numbers or hyphens. Use unaccented letters.')));
    const handle=field(form,w('Identifiant','Username'),'text','username',36);
    handle.autocapitalize='none';handle.minLength=3;
    handle.pattern='[a-zA-Z0-9][a-zA-Z0-9\\-]{2,35}';
    const code=(invite||reset)&&field(form,reset?w('Code de secours','Recovery code'):w('Code d’invitation','Invitation code'),'password','off',80);
    const pw=field(form,reset?w('Nouveau mot de passe · 15 caractères minimum','New password · at least 15 characters'):w('Mot de passe · 15 caractères minimum','Password · at least 15 characters'),'password',signin?'current-password':'new-password',200);
    pw.minLength=15;
    const confirm=!signin&&field(form,w('Confirmer le mot de passe','Confirm password'),'password','new-password',200);
    if(confirm)confirm.oninput=pw.oninput=()=>confirm.setCustomValidity(pw.value===confirm.value?'':w('Les mots de passe diffèrent.','Passwords do not match.'));
    submit(form,signin?w('Se connecter','Sign in'):title,async()=>{
      const response=await api(action,{handle:handle.value.trim().toLowerCase(),code:code?.value,password:pw.value});
      recovery=response?.recovery||'';mode='login';await show();
    });
    if(signin)form.append(button(w('Mot de passe oublié ?','Forgot password?'),()=>login('recover'),'text-action'));
    const text=node('div','access-info');
    text.append(node('h2','',w('Vos produits et votre support','Your products and support')),
      node('p','prose',w('L’inscription est ouverte à tous. Créez votre compte pour contacter le support et suivre vos demandes. Vos licences et téléchargements apparaîtront dès que CPTEALE vous aura attribué un produit.','Anyone can register. Create an account to contact support and track requests. Licences and downloads appear once CPTEALE assigns a product to you.')),
      invite?node('p','legend',w('Le code d’invitation est valable 48 heures.','The invitation code is valid for 48 hours.')):button(w('J’ai un code d’invitation','I have an invitation code'),()=>login('activate')),
      linkTo('/support/',w('Accès perdu ? Contacter le support','Lost access? Contact support'),'legend'));
    grid.append(form,text);wrap.append(grid);
  }
  function library(data){
    const wrap=shell(w('Mes produits','My products'));
    const bar=node('div','actions library');
    bar.append(node('b','',data.handle),button(w('Actualiser','Refresh'),show),button(w('Déconnexion','Sign out'),async()=>{await api('logout');recovery='';login();}));
    wrap.append(bar);
    if(recovery){
      const receipt=node('article','access recovery');
      receipt.append(node('h2','',w('Votre code de secours','Your recovery code')),
        node('p','prose',w('Conservez ce code privé avec votre identifiant pour réinitialiser votre mot de passe. Il disparaîtra en quittant la page.','Keep this private code with your username to reset your password. It disappears when you leave this page.')),
        node('code','',recovery),button(w('J’ai conservé mon code','I saved my code'),()=>{recovery='';receipt.remove();}));
      wrap.append(receipt);
    }
    if(!data.items.length)wrap.append(node('p','prose',w('Aucun produit associé à votre compte pour le moment.','There are no products on your account yet.')));
    const grid=node('div','account-grid');wrap.append(grid);
    for(const {slug,product:p,licence,download} of data.items){
      const card=node('article','access');
      card.append(picture(p.cover),node('h2','',t(p.title)),node('strong','',[p.version,p.date&&dateText(p.date)].filter(Boolean).join(' · ')),node('p','prose',t(p.changes)));
      if(licence){
        const d=node('details');d.append(node('summary','',w('Afficher la licence','Show licence')),node('code','',licence));card.append(d);
      }
      const actions=node('div','actions');
      if(download)actions.append(button(w('Télécharger','Download'),async()=>location.assign((await api('download',{slug})).url),'cta'));
      actions.append(linkTo('/products/'+slug,w('Fiche et installation','Product and setup'),'secondary'));card.append(actions);grid.append(card);
    }
    wrap.append(node('h2','',w('Mes demandes de support','My support requests')));
    {
      const form=node('form','access');form.method='post';
      const select=node('select');select.setAttribute('aria-label',w('Produit','Product'));
      select.add(new Option(w('Demande générale','General enquiry'),'general'));
      for(const i of data.items)select.add(new Option(t(i.product.title),i.slug));
      form.append(select);
      const body=field(form,w('Décrivez le problème sans mot de passe ni clé de licence.','Describe the issue without passwords or licence keys.'),'area','off',2500);
      form.append(node('p','legend',w('La réponse apparaîtra ici.','Replies will appear here.')));
      submit(form,w('Envoyer la demande','Submit request'),async()=>{await api('support',{slug:select.value,body:body.value});await show();$('.ticket')?.scrollIntoView({block:'center'});});
      wrap.append(form);
    }
    for(const ticket of data.tickets){
      const box=node('article','access ticket');
      const topic=ticket.slug==='general'?w('Demande générale','General enquiry'):ticket.slug;
      box.append(node('b','',topic+' · '+dateText(ticket.created)+' · '+(ticket.closed?w('Fermée','Closed'):w('Ouverte','Open'))),node('p','prose',ticket.body));
      if(ticket.answer)box.append(node('b','','CPTEALE'),node('p','prose',ticket.answer));
      wrap.append(box);
    }
    wrap.append(linkTo('/support/',w('Autre demande','Other request'),'secondary'));
  }
  async function show(){
    const id=++version;
    document.title=w('Espace client','Customer area')+' · CPTEALE';
    try{const data=await api('me');if(id===version)library(data);}
    catch(e){if(id===version)login(mode);}
  }
  document.addEventListener('localechange',show);
  window.addEventListener('pagehide',()=>{version++;recovery='';main.replaceChildren();});
  show();
})();
