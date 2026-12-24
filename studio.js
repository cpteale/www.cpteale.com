(() => {
  const $=s=>document.querySelector(s), t=(fr,en)=>document.documentElement.lang==='fr'?fr:en;
  const root=$('#workspace'),status=$('#message'),tabs=[...document.querySelectorAll('[data-tab]')];
  let current='report',generation=0,dirty=false;
  const el=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls});
  const line=(...children)=>{const b=el('div','','row');b.append(...children);return b;};
  const link=(url,label)=>Object.assign(el('a',label),{href:url,target:'_blank',rel:'noopener'});
  const notes=s=>{status.textContent=s;if(s)status.scrollIntoView({block:'nearest'});};
  const fmt=x=>new Date(x).toLocaleString(document.documentElement.lang);
  const tr=pair=>t(...pair);
  const image=id=>id.startsWith('photo-')?'/api/catalog?image='+id:'/assets/images/'+id+'.webp';
  const thumb=id=>Object.assign(el('img','','preview'),{src:image(id),alt:''});
  const linkKinds=()=>[['website',t('Site officiel','Official site')],['buy',t('Acheter','Buy')],['download',t('Télécharger','Download')],['source',t('Code source','Source code')],['video',t('Vidéo','Video')],['docs','Documentation']];
  async function call(action,data={}){
    const r=await fetch('/api/manage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
    if(!r.ok){
      if(r.status===401 && !['codes','mfaBegin','mfaConfirm'].includes(action))document.dispatchEvent(new Event('expired'));
      throw Error(({400:t('Vérifie les champs, les traductions et les liens HTTPS.','Check fields, translations and HTTPS links.'),409:t('Identifiant déjà utilisé ou contenu modifié. Recharge la liste.','ID already in use or content changed. Reload the list.'),401:t('Session expirée ou code incorrect.','Expired session or incorrect code.'),429:t('Trop de tentatives. Réessaie plus tard.','Too many attempts. Try later.')})[r.status]||t('Service indisponible.','Service unavailable.'));
    }
    return r.json();
  }
  const run=async (fn,b)=>{
    if(b?.disabled)return;
    if(b)b.disabled=true;
    notes('');
    try {await fn();}catch(error){notes(error.message);}finally{if(b)b.disabled=false;}
  };
  function button(label,fn,cls=''){
    const b=el('button',label,cls);b.type='button';b.onclick=()=>run(fn,b);return b;
  }
  function field(parent,label,value='',type='text',required=false){
    const select=Array.isArray(type);
    const input=el(select?'select':type==='area'?'textarea':'input');
    if(select)type.forEach(([v,name])=>input.add(new Option(name,v)));
    else if(type!=='area')input.type=type;
    input.value=value??''; input.required=required;
    const box=el('label',label);box.append(input);parent.append(box);
    return input;
  }
  const card=(title='',container=root)=>{
    const n=el('article');if(title)n.append(el('h2',title));container.append(n);return n;
  };
  function makeForm(title,container=root){
    const form=el('form','','edit');form.append(el('h2',title));container.append(form);
    return form;
  }
  function submit(form,label,fn){
    const b=el('button',label,'primary');b.type='submit';form.append(b);
    form.onsubmit=e=>{e.preventDefault();run(fn,b)};
  }
  function openEditor(kind,row,data){
    const product=kind==='products',item=structuredClone(row?.draft||{});
    root.replaceChildren();
    const form=makeForm(row?tr(item.title):t('Nouvelle publication','New entry'));
    form.oninput=()=>{dirty=true;};
    form.prepend(button(t('← Retour','← Back'),()=>go(kind)));
    const general=el('div','','fields');form.append(general);
    const slug=field(general,t('Adresse courte (lettres minuscules et tirets)','Short address (lowercase letters and hyphens)'),item.id,'text',true);
    slug.disabled=!!row;slug.pattern='[a-z0-9]+(-[a-z0-9]+)*';slug.maxLength=64;
    const date=field(general,t('Date de la version ou de l’article','Release or article date'),item.date||(!product?new Date().toISOString().slice(0,10):''),'date',!product);
    const productList=data.posts.filter(p=>p.kind==='products').map(p=>[p.slug,tr(p.draft.title)]);
    const base={};
    if(product){
      base.category=field(general,t('Catégorie','Category'),item.category||'app',[['app','Application'],['scenery',t('Scène','Scenery')],['livery',t('Livrée','Livery')]]);
      base.status=field(general,t('Statut','Status'),item.status||'development',[['development',t('En développement','In development')],['soon',t('Bientôt disponible','Coming soon')],['beta',t('Bêta','Beta')],['available',t('Disponible','Available')]]);
      base.version=field(general,'Version',item.version);
      base.size=field(general,t('Taille du fichier','File size'),item.size);
      base.compat=field(general,t('Compatibilité','Compatibility'),item.compat);
      base.video=field(general,t('Vidéo HTTPS ou vidéo intégrée de Replay','HTTPS video or bundled Replay demo'),item.video);
    }else base.product=field(general,t('Produit associé','Related product'),item.product||'',[['',t('Aucun','None')],...productList]);
    const outbound=[];
    if(product){
      const box=card(t('Liens publics','Public links'),form);
      box.append(el('p',t('Chaque lien devient un bouton de la fiche. Le premier est le bouton principal et la destination de l’adresse courte de la fiche. Un seul lien par type.','Each link becomes a button on the product page. The first one is the main button and the destination of the product’s short address. One link per type.')));
      if(row){
        const short=el('p',t('Adresse courte : ','Short address: '));short.append(el('code',location.origin+'/go/'+item.id));box.append(short);
      }
      const list=el('div');box.append(list);
      const addLink=({type,url=[]})=>{
        const block=el('div','','shot'),inputs=line();
        list.append(block);block.append(inputs);
        const kind=field(inputs,'Type',type,linkKinds());
        const main=field(inputs,t('Lien HTTPS','HTTPS link'),url[0],'url',true);
        const english=field(inputs,t('Lien HTTPS en anglais (facultatif)','English HTTPS link (optional)'),url[1]===url[0]?'':url[1],'url');
        outbound.push({block,value:()=>({type:kind.value,url:[main.value.trim(),english.value.trim()]})});
        block.append(button(t('Retirer','Remove'),()=>{block.remove();dirty=true;}));
      };
      (item.links||[]).forEach(addLink);
      box.append(button(t('+ Ajouter un lien','+ Add link'),()=>{
        const used=outbound.filter(x=>x.block.isConnected).map(x=>x.value().type);
        const free=linkKinds().find(([value])=>!used.includes(value));
        if(!free)throw Error(t('Tous les types de lien sont déjà utilisés.','Every link type is already in use.'));
        addLink({type:free[0]});dirty=true;
      }));
    }
    const pairs=product?[['title','Titre','Title'],['summary','Résumé','Summary'],['description','Description','Description'],['requirements','Prérequis','Requirements'],['guide','Installation','Setup'],['changes','Notes de version','Release notes']]:[['title','Titre','Title'],['summary','Résumé','Summary'],['body','Article','Article']];
    const textInputs={};
    for(const [key,fr,en] of pairs){
      const box=el('div','','fields');form.append(box);
      textInputs[key]=[fr+' · FR',en+' · EN'].map((label,i)=>field(box,label,item[key]?.[i],key==='title'?'text':'area',['title','summary','description','body'].includes(key)));
    }
    // Both editors use the server's media library, independent of analytics labels.
    const ids=new Set([
      ...data.bundledImages, ...data.photos.map(p=>p.id),
      ...(item.images||[]).map(i=>i[0]), item.cover
    ].filter(Boolean));
    const media=card(t('Images','Images'),form);
    media.append(el('p',t('Ajoute une capture, puis choisis la couverture et les images de la galerie. Les images publiées sont accessibles par lien.','Add a screenshot, then choose the cover and gallery images. Published images are accessible by link.')));
    const imageSelectors=[];
    function picker(parent,label,value){
      const box=line();parent.append(box);
      const select=field(box,label,value||'vol-dakar',[...ids].map(x=>[x,x]));
      const img=thumb(select.value);box.append(img);
      select.onchange=()=>{img.src=image(select.value);};
      imageSelectors.push(select);
      return select;
    }
    const cover=picker(media,t('Couverture','Cover'),item.cover);
    const file=field(media,t('Importer une image (JPEG, PNG ou WebP)','Upload an image (JPEG, PNG or WebP)'),'','file');
    file.accept='image/jpeg,image/png,image/webp';
    const receipt=el('p');media.append(receipt);
    file.onchange=()=>run(async()=>{
      const f=file.files[0];if(!f)return;
      if(f.size>15000000||!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error(t('Image invalide ou supérieure à 15 Mo.','Invalid image or larger than 15 MB.'));
      const bitmap=await createImageBitmap(f);
      const canvas=el('canvas');
      const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      let jpeg;
      for(const quality of [.88,.72,.55,.4]){
        jpeg=canvas.toDataURL('image/jpeg',quality).split(',')[1];
        if(jpeg.length<=540000)break;
      }
      if(jpeg.length>540000)throw Error(t('Choisis une image plus petite.','Choose a smaller image.'));
      const {id}=await call('upload',{jpeg});ids.add(id);data.photos.unshift({id});
      imageSelectors.forEach(n=>n.add(new Option(id,id)));
      cover.value=id;cover.onchange();dirty=true;
      receipt.textContent=t('Ajoutée et sélectionnée en couverture.','Uploaded and selected as cover.');
    },file);
    const gallery=[];
    let compare;
    if(product){
      const list=el('div');media.append(list);
      function addImage([id,fr,en]){
        const block=el('div','','shot');list.append(block);
        const select=picker(block,t('Capture','Screenshot'),id);
        const captionFR=field(block,'Légende · FR',fr,'text',true);
        const captionEN=field(block,'Caption · EN',en,'text',true);
        const entry={block,value:()=>[select.value,captionFR.value,captionEN.value]};
        gallery.push(entry);
        block.append(button(t('Retirer','Remove'),()=>{block.remove();dirty=true;}));
      }
      (item.images||[[cover.value,'','']]).forEach(addImage);
      media.append(button(t('+ Ajouter une capture','+ Add screenshot'),()=>{addImage([cover.value,'','']);dirty=true;}));
      compare=field(media,t('Comparer la première et la dernière vue','Compare first and last views'),'','checkbox');compare.checked=!!item.compare;
    }
    async function save(mode){
      if(!form.reportValidity()||file.disabled)return;
      if(mode==='hide'){
        if(!confirm(t('Retirer cette publication du site et conserver son brouillon ?','Unpublish and keep the draft?')))return;
      }
      const doc={id:slug.value.trim(),date:date.value,cover:cover.value};
      for(const [key,n] of Object.entries(base))doc[key]=n.value;
      for(const [key,inputs] of Object.entries(textInputs))doc[key]=inputs.map(n=>n.value.trim());
      if(product){
        doc.images=gallery.filter(x=>x.block.isConnected).map(x=>x.value());doc.compare=compare.checked;
        doc.links=outbound.filter(x=>x.block.isConnected).map(x=>x.value());
        if(new Set(doc.links.map(x=>x.type)).size<doc.links.length)throw Error(t('Garde un seul lien par type.','Keep only one link per type.'));
        if(!doc.images.length)throw Error(t('Ajoute au moins une capture.','Add at least one screenshot.'));
      }
      await call('save',{mode,kind,rev:row?.rev||0,item:doc});
      dirty=false;
      await go(kind);
      notes(mode==='publish'?t('Publication en ligne.','Published.'):mode==='hide'?t('Publication retirée.','Unpublished.'):t('Brouillon enregistré.','Draft saved.'));
    }
    const bar=line(button(t('Enregistrer le brouillon','Save draft'),()=>save('draft')),button(t('Publier','Publish'),()=>save('publish'),'gold'));
    if(row?.visible)bar.append(button(t('Dépublier','Unpublish'),()=>save('hide')));
    bar.classList.add('savebar');form.append(bar);
    form.onsubmit=e=>e.preventDefault();
    window.scrollTo(0,0);
  }
  function posts(kind,data){
    const product=kind==='products';
    root.append(line(el('h1',product?t('Produits','Products'):t('Actualités','News')),button(product?t('+ Nouveau produit','+ New product'):t('+ Nouvel article','+ New article'),()=>openEditor(kind,null,data),'gold')));
    for(const row of data.posts.filter(x=>x.kind===kind)){
      const box=card(),name=el('div');
      name.append(el('h3',tr(row.draft.title)),el('p',!row.visible?t('Brouillon','Draft'):row.changed?t('En ligne · brouillon modifié','Published · edited draft'):t('En ligne','Published')));
      const rowBox=line(thumb(row.draft.cover),name);
      if(row.visible)rowBox.append(link((product?'/products/':'/news?article=')+row.slug,t('Voir ↗','View ↗')));
      rowBox.append(button(t('Modifier','Edit'),()=>openEditor(kind,row,data)));
      box.append(rowBox);
    }
  }
  function shortLinks({aliases,reserved},products){
    const kinds=Object.fromEntries(linkKinds());
    const titles=new Map(products.map(p=>[p.id,tr(p.title)]));
    const titleOf=id=>titles.get(id)||id+t(' (fiche non publiée)',' (unpublished product)');
    root.append(el('h1',t('Liens','Links')));
    root.append(el('p',t('Chaque fiche publiée possède une adresse courte, à partager à la place du lien d’origine. Elle suit le premier lien public de la fiche, dans la langue du visiteur, et mène à la fiche quand aucun lien n’est renseigné. Tu changes la destination dans la fiche sans modifier les adresses déjà partagées.','Every published product has a short address to share instead of the original link. It follows the product’s first public link, in the visitor’s language, and leads to the product page when no link is set. Change the destination in the product without touching addresses already shared.')));
    const pages=card(t('Adresses courtes des fiches','Short addresses of products'));
    for(const p of products){
      const box=el('div','','shot');box.append(el('h3',tr(p.title)));
      const entry=(path,label)=>{const n=el('p');n.append(el('code',location.origin+path),'  →  '+label);box.append(n);};
      entry('/go/'+p.id,p.links.length?t('premier lien (','first link (')+kinds[p.links[0].type]+')':t('fiche du site, faute de lien public','product page, as no public link is set'));
      for(const {type,url} of p.links)entry('/go/'+p.id+'/'+type,kinds[type]+' · '+(url[0]===url[1]?url[0]:url.join('  ·  ')));
      pages.append(box);
    }
    const form=makeForm(t('Adresse personnalisée','Custom address'));
    form.append(el('p',t('Une adresse de ton choix à la racine du site, par exemple ','An address of your choice at the root of the site, for example ')+location.origin+'/replay'+t('. Elle ne peut pas porter le nom d’une page existante.','. It cannot use the name of an existing page.')));
    const name=field(form,t('Nom (lettres minuscules, chiffres et tirets)','Name (lowercase letters, digits and hyphens)'),'','text',true);
    name.pattern='[a-z0-9]+(-[a-z0-9]+)*';name.minLength=2;name.maxLength=40;
    const target=field(form,'Destination','',[['',t('Autre site (lien HTTPS)','Another site (HTTPS link)')],...products.flatMap(p=>[['/go/'+p.id,t('Premier lien · ','First link · ')+tr(p.title)],['/products/'+p.id,t('Fiche · ','Product page · ')+tr(p.title)]])]);
    const url=field(form,t('Lien HTTPS','HTTPS link'),'','url',true);
    target.onchange=()=>{url.parentElement.hidden=url.disabled=!!target.value;};
    submit(form,t('Enregistrer l’adresse','Save address'),async()=>{
      if(reserved.includes(name.value))throw Error(t('Ce nom est réservé par le site. Choisis-en un autre.','This name is reserved by the site. Choose another one.'));
      const replace=aliases.some(a=>a.name===name.value);
      if(replace&&!confirm(t('Cette adresse existe déjà. Remplacer sa destination ?','This address already exists. Replace its destination?')))return;
      await call('alias',{name:name.value,target:target.value||url.value.trim(),replace});
      await go('links');
      notes(t('Adresse enregistrée.','Address saved.'));
    });
    const list=card(t('Adresses personnalisées','Custom addresses'));
    if(!aliases.length)list.append(el('p',t('Aucune adresse personnalisée pour le moment.','No custom addresses yet.')));
    for(const a of aliases){
      const id=a.target.split('/')[2];
      const where=a.target.startsWith('/go/')?t('Premier lien · ','First link · ')+titleOf(id):a.target.startsWith('/products/')?t('Fiche · ','Product page · ')+titleOf(id):a.target;
      const info=el('div');
      info.append(el('h3','/'+a.name),el('p','→  '+where));
      list.append(line(info,link('/'+a.name,t('Essayer ↗','Try ↗')),button(t('Supprimer','Delete'),async()=>{
        if(!confirm(t('Supprimer cette adresse ? Les liens déjà partagés ne fonctionneront plus.','Delete this address? Links already shared will stop working.')))return;
        await call('unalias',{name:a.name});await go('links');
      })));
    }
  }
  function customers(data,posts){
    const names=data.people.map(x=>[x.handle,x.handle]);
    const available=posts.filter(p=>p.kind==='products'&&p.visible).map(x=>[x.slug,tr(x.draft.title)]);
    root.append(el('h1',t('Espace client','Customer area')));
    root.append(el('p',t('Inscription ouverte sur /account. Vérifie l’identité du client et son identifiant avant d’attribuer une licence ou de réinitialiser son accès.','Open registration at /account. Confirm the customer’s identity and username before assigning a licence or resetting access.')));
    const invite=makeForm(t('Inviter un client','Invite a customer'));
    const name=field(invite,t('Identifiant sans espaces (3 à 36 caractères)','Username without spaces (3 to 36 characters)'),'','text',true);
    name.pattern='[a-z0-9][a-z0-9\\-]{2,35}';
    const invitePerson=async(handle,replace=false)=>{
      if(replace&&!confirm(t('Révoquer la connexion et créer un nouveau code pour ce client ?','Revoke access and issue a new invitation?')))return;
      const result=await call('invite',{handle,replace});
      await go('clients');
      const receipt=card(t('Invitation privée · 48 h','Private invitation · 48h'));
      receipt.append(el('p',t('À transmettre au client par un canal privé. Le code ne sera plus visible après avoir quitté cet écran.','Send privately. This code will not be shown again.')),el('pre',location.origin+'/account\n'+handle+'\n'+result.code));
      root.prepend(receipt);receipt.scrollIntoView({block:'center'});
    };
    submit(invite,t('Créer le code privé','Create private code'),()=>invitePerson(name.value));
    if(!names.length)return;
    const people=card(t('Comptes','Accounts'));
    for(const p of data.people)people.append(line(el('b',p.handle),el('span',p.active?t('Actif','Active'):t('À activer','Pending')),button(t('Réinviter','Reinvite'),()=>invitePerson(p.handle,true))));
    const grant=makeForm(t('Attribuer un produit','Assign product'));
    const who=field(grant,t('Client','Customer'),names[0][0],names);
    const item=field(grant,t('Produit','Product'),available[0]?.[0],available,true);
    const url=field(grant,t('Lien de livraison HTTPS (facultatif)','HTTPS delivery URL (optional)'),'','url');
    const licence=field(grant,t('Licence (facultatif)','Licence (optional)'),'','password');
    grant.append(el('p',t('Utilise un lien protégé par le service de distribution. Aucun paiement n’est prélevé ici.','Use a link protected by the distribution service. No payment is collected here.')));
    const amount=field(grant,t('Montant encaissé (facultatif)','Amount already paid (optional)'),'','number');
    amount.min=0;amount.step='0.01';
    const money=field(grant,t('Devise','Currency'),'EUR',['EUR','CAD','USD','XOF'].map(x=>[x,x]));
    submit(grant,t('Attribuer','Assign'),async()=>{
      if(data.grants.some(x=>x.handle===who.value&&x.slug===item.value)&&!confirm(t('Remplacer les données de cet accès, y compris la licence et le montant ?','Replace this grant including licence and amount?')))return;
      await call('grant',{handle:who.value,slug:item.value,url:url.value,licence:licence.value,sale:amount.value===''?null:Math.round(Number(amount.value)*100),currency:money.value});await go('clients');
    });
    const orders=card(t('Accès et montants déclarés','Access and recorded amounts'));
    const totals={};
    for(const g of data.grants){
      if(g.sale!=null)totals[g.currency]=(totals[g.currency]||0)+g.sale;
      orders.append(line(el('b',g.handle),el('span',g.slug+' · '+(g.sale==null?'—':g.sale/100+' '+g.currency)),button(t('Révoquer','Revoke'),async()=>{
        if(confirm(t('Retirer cet accès et son montant déclaré ?','Remove this access and its recorded amount?'))){await call('revoke',{handle:g.handle,slug:g.slug});await go('clients');}
      })));
    }
    orders.append(el('strong',Object.entries(totals).map(([key,n])=>n/100+' '+key).join(' · ')));
  }
  function tickets(data){
    root.append(el('h1','Support'));
    if(!data.tickets.length)root.append(el('p',t('Aucune demande pour le moment.','No tickets yet.')));
    for(const ticket of data.tickets){
      const f=makeForm('#'+ticket.id+' · '+ticket.handle+' · '+ticket.slug);
      f.append(el('p',fmt(ticket.created)),el('pre',ticket.body));
      const answer=field(f,t('Réponse au client','Reply to customer'),ticket.answer,'area',true);
      const closed=field(f,t('Demande résolue','Resolved'),'','checkbox');closed.checked=ticket.closed;
      submit(f,t('Publier la réponse dans son espace','Publish reply to account'),async()=>{
        await call('answer',{id:ticket.id,answer:answer.value,closed:closed.checked});await go('tickets');notes(t('Réponse publiée.','Reply published.'));
      });
    }
  }
  function security({state,log}){
    root.append(el('h1',t('Sécurité','Security')));
    const f=makeForm(t('Double authentification','Two-factor authentication'));
    f.append(el('p',state.mfa?t('Activée.','Enabled.'):t('Non activée. Associe une application d’authentification pour protéger les prochaines connexions.','Off. Pair an authenticator to secure future logins.')),el('p',state.codes?t('Codes de secours générés.','Recovery codes generated.'):t('Aucun code de secours généré.','No recovery codes generated.')));
    const pw=field(f,t('Mot de passe actuel','Current password'),'','password',true);
    pw.autocomplete='current-password';
    const otp=field(f,t('Code à six chiffres','Six-digit code'),'','text');otp.parentElement.hidden=!state.mfa;
    const showCodes=async results=>{
      await go('security');
      const box=card(t('À conserver hors ligne','Store offline'));
      box.append(el('p',t('Ces codes ne seront plus affichés. Une récupération invalide tous les codes.','These codes appear only once. Recovery invalidates the whole set.')),el('pre',results.codes.join('\n')));
      root.prepend(box);box.scrollIntoView({block:'center'});
    };
    if(!state.mfa){
      const start=button(t('Configurer la double authentification','Set up two-factor authentication'),async()=>{
        if(!f.reportValidity())return;
        const {qr}=await call('mfaBegin',{password:pw.value});
        const img=Object.assign(el('img'),{src:qr,alt:'QR'});
        start.remove();
        f.insertBefore(line(img,el('p',t('Scanne le QR en privé puis saisis le code. Expiration dans 10 minutes.','Scan in private and enter the code within 10 minutes.'))),otp.parentElement);
        otp.parentElement.hidden=false;
        f.append(button(t('Confirmer et afficher les codes de secours','Confirm and show recovery codes'),async()=>showCodes(await call('mfaConfirm',{password:pw.value,otp:otp.value})),'gold'));
      },'gold');f.append(start);
    }
    f.onsubmit=e=>e.preventDefault();
    f.append(button(t('Générer de nouveaux codes de secours','Generate new recovery codes'),async()=>{
      if(!f.reportValidity()||state.codes&&!confirm(t('Invalider les codes précédents ?','Invalidate existing codes?')))return;
      await showCodes(await call('codes',{password:pw.value,otp:otp.value}));
    }));
    const backup=card(t('Dernière sauvegarde automatique','Last automated backup'));
    backup.append(el('p',state.backup?fmt(state.backup):t('En attente de la première sauvegarde.','Waiting for first backup.')));
    const events=card(t('Historique de sécurité · 30 jours','Security history · 30 days'));
    const labels={login:t('Connexion','Sign-in'),refused:t('Tentative refusée','Attempt denied'),recovered:t('Récupération','Recovery'),codes:t('Codes renouvelés','New codes'),mfa:t('Double authentification activée','Two-factor enabled')};
    for(const v of log)events.append(line(el('span',labels[v.event]||v.event),el('p',fmt(v.created))));
  }
  async function go(tab){
    if(dirty&&!confirm(t('Quitter sans enregistrer ?','Leave without saving?')))return;
    dirty=false;
    const version=++generation;
    current=tab;
    tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
    $('#report').hidden=tab!=='report';root.hidden=tab==='report';root.replaceChildren();
    if(root.hidden)return;
    root.append(el('p',t('Chargement…','Loading…')));
    const data=await call(tab==='security'?'security':tab==='links'?'aliases':['tickets','clients'].includes(tab)?'clients':'list');
    const list=tab==='clients'?await call('list'):null;
    // Short addresses follow what is published, so the Links tab reads the public catalogue.
    const live=tab==='links'?await fetch('/api/catalog',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject(Error(t('Service indisponible.','Service unavailable.')))):null;
    if(version!==generation)return;
    root.replaceChildren();
    if(tab==='security')security(data);
    else if(tab==='clients')customers(data,list.posts);
    else if(tab==='tickets')tickets(data);
    else if(tab==='links')shortLinks(data,live.products);
    else posts(tab,data);
  }
  tabs.forEach(b=>b.onclick=()=>run(()=>go(b.dataset.tab),b));
  tabs[0].setAttribute('aria-pressed','true');
  document.addEventListener('adminlocked',()=>{dirty=false;go('report');});
  document.addEventListener('adminlanguage',()=>{if(!dirty&&current!=='report')run(()=>go(current));});
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true;}});
})();
