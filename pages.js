const main=$('#main');
const page=document.body.dataset.page;
const projectBy=id=>projects.find(p=>p.id===id);
const productUrl=p=>'/products/'+p.id;
const par=(str)=>node('p','prose',str);
const arrow='  ↗';
const linkLabels={website:['Site officiel','Official site'],buy:['Acheter','Buy'],download:['Télécharger','Download'],source:['Code source','Source code'],video:['Vidéo','Video'],docs:['Documentation','Documentation']};
function sectionTitle(label,title){
  const header=node('div','section-title');
  header.append(node('p','eyebrow',label),node('h2','',title));
  return header;
}
function notFound(){
  main.replaceChildren(node('h1','wrap',words('Page indisponible','Page unavailable')),linkTo('/#projets',words('Retour aux projets','Back to projects'),'wrap gallery-link'));
}
function galleryBox(p){
  const box=node('div','showcase');
  const screen=node('button','screen');
  const caption=node('p','legend');
  const rail=node('div','thumbs');
  const dialog=node('dialog','zoom');const close=node('button','close-img','×');
  close.ariaLabel=words('Fermer','Close');close.onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  dialog.append(close);
  let current=0;
  const select=i=>{
    current=(i+p.images.length)%p.images.length;
    const [file,...label]=p.images[current];
    screen.replaceChildren(picture(file,t(label)),node('span','zoom-icon','⤢'));
    screen.ariaLabel=words('Agrandir','Enlarge')+' · '+t(label);
    caption.textContent=(current+1)+' / '+p.images.length+'    ·    '+t(label);
    [...rail.children].forEach((n,j)=>n.setAttribute('aria-pressed',j===current));
    dialog.querySelector('img')?.remove();
    dialog.append(picture(file,t(label)));
  };
  p.images.forEach(([file,...label],i)=>{
    const btn=node('button');btn.append(picture(file,t(label)));btn.onclick=()=>select(i);rail.append(btn);
  });
  screen.onclick=()=>dialog.showModal();
  if(p.images.length>1){
    for(const delta of [-1,1]){
      const b=node('button','step-img '+(delta===1?'forward':'backward'),delta===1?'›':'‹');
      b.ariaLabel=delta===1?words('Suivante','Next'):words('Précédente','Previous');
      b.onclick=()=>select(current+delta);dialog.append(b);
    }
  }
  rail.hidden=p.images.length<2;
  box.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();select(current+(e.key==='ArrowRight'?1:-1))}};
  select(0);
  box.append(screen,caption,rail,dialog);
  return box;
}
function compareBox(p){
  const pair=node('section','compare wrap');
  const [left,right]=[p.images[0],p.images.at(-1)];
  const stack=node('div','stack');
  const overlay=picture(left[0],t(left.slice(1)));
  const slider=Object.assign(node('input'),{type:'range',min:0,max:100,value:50});
  slider.ariaLabel=words('Comparer les vues','Compare views');
  slider.oninput=()=>stack.style.setProperty('--cut',slider.value+'%');
  stack.append(picture(right[0],t(right.slice(1))),overlay,node('i'),slider);
  pair.append(sectionTitle(words('Comparateur','Compare views'),p.id==='dakar'?words('Du jour au crépuscule','From day to dusk'):words('Deux vues de la scène','Two scenery views')),
    stack,par(t(left.slice(1))+'   ↔   '+t(right.slice(1))));
  return pair;
}
function productPage(){
  const p=projectBy(location.pathname.split('/').filter(Boolean).at(-1));
  if(!p)return notFound();
  const title=t(p.title);
  document.title=title+' · CPTEALE';
  $('meta[name=description]').content=t(p.summary);
  const banner=node('section','product-banner');
  const heroPic=picture(p.cover);heroPic.loading='eager';
  const content=node('div','wrap');
  const path=node('div','crumb');
  path.append(linkTo('/#projets',words('← Tous les projets','← All projects')),badge(p));
  content.append(path,node('h1','',title),par(t(p.summary)));
  const actions=node('div','actions');
  const links=p.links||[];
  // Every button goes through the short address of its link, which counts the click and follows the language shown here.
  links.forEach((link,i)=>{
    const a=linkTo('/go/'+p.id+'/'+link.type+(link.url[0]===link.url[1]?'':'?lang='+(en?'en':'fr')),t(linkLabels[link.type])+arrow,i?'secondary':'cta');
    a.target='_blank';a.rel='noopener noreferrer';
    actions.append(a);
  });
  actions.append(linkTo('/support?product='+p.id,words('Assistance','Support')+arrow,links.length?'secondary':'cta'));
  if(['dakar','dakar-yoff'].includes(p.id))actions.append(linkTo('/dakar?spot='+p.id,words('Situer sur la carte','View on map'),'secondary'));
  content.append(actions);banner.append(heroPic,content);
  const layout=node('section','wrap feature-layout');
  const copy=node('div');
  copy.append(sectionTitle(words('Présentation','Overview'),title),par(t(p.description)));
  const facts=node('dl','facts');
  for(const [label,value] of [[words('Compatibilité','Compatibility'),p.compat],[words('Version présentée','Featured build'),p.version],[words('Archive','Package'),p.size],[words('Mise à jour','Updated'),p.date&&dateText(p.date)]]){
    if(value)facts.append(node('dt','',label),node('dd','',value));
  }
  if(facts.children.length)copy.append(facts);
  layout.append(copy,galleryBox(p)); main.append(banner,layout);
  if(p.video){
    const demo=node('section','wrap demo');
    demo.append(sectionTitle(words('Démonstration','Demo'),p.id==='fsim-replay'?words('Retrouver un vol sur la carte','Find a flight on the map'):title));
    if(p.video.startsWith('/')){
      const video=Object.assign(node('video'),{controls:true,muted:true,playsInline:true,preload:'metadata',src:en?p.video.replace('-fr.','-en.'):p.video});
      demo.append(video);
    }else demo.append(linkTo(p.video,words('Voir la vidéo','Watch video')+arrow,'cta'));
    main.append(demo);
  }
  if((p.compare || (p.id==='dakar'&&p.compare==null)) && p.images.length>=2) main.append(compareBox(p));
  const details=node('section','wrap instructions');
  for(const [k,key] of [['requirements',words('Prérequis','Requirements')],['guide',words('Installation et prise en main','Installation and setup')],['changes',words('Notes de version','Release notes')]]){
    if(!p[k] || !t(p[k]))continue;
    const item=node('details');item.append(node('summary','',key),par(t(p[k])));details.append(item);
  }
  if(p.history?.length){
    const history=node('details');history.append(node('summary','',words('Versions précédentes','Previous versions')));
    for(const h of p.history){
      history.append(node('h3','',[h.version,h.date&&dateText(h.date)].filter(Boolean).join(' · ')),par(t(h.changes)));
    }
    details.append(history);
  }
  main.append(details);
  const related=bulletins.filter(s=>s.product===p.id);
  if(related.length){
    const feed=node('section','wrap related');feed.append(sectionTitle('CPTEALE',words('À lire aussi','Related news')));
    const list=node('div','news-grid');newsFeed(list,related);feed.append(list);main.append(feed);
  }
}
function newsPage(){
  const id=new URLSearchParams(location.search).get('article');
  const article=bulletins.find(a=>a.id===id);
  const box=node('section','wrap newsroom');
  if(id&&!article)return notFound();
  if(article){
    const title=t(article.title);
    document.title=title+' · CPTEALE';
    box.append(linkTo('/news',words('← Actualités','← News'),'gallery-link'),node('h1','',title),node('time','',dateText(article.date)),picture(article.cover),par(t(article.body)));
    const project=projectBy(article.product);
    if(project)box.append(linkTo(productUrl(project),t(project.title)+arrow,'cta'));
  }else{
    const title=words('Actualités','News');
    document.title=title+' · CPTEALE';
    const feed=node('div','news-grid');newsFeed(feed,bulletins);
    box.append(node('p','eyebrow',words('Journal de développement','Development journal')),node('h1','',title),feed);
    if(!bulletins.length)box.append(par(words('Aucun article publié.','No published articles.')));
  }
  main.append(box);
}
function mapPage(){
  document.title=words('Carte de Dakar','Dakar map')+' · CPTEALE';
  const box=node('section','wrap map-page');
  box.append(node('p','eyebrow',words('Les scènes du Sénégal','Senegal scenery')),node('h1','',words('Explorer Dakar','Explore Dakar')));
  const frame=node('div','map-frame'),map=node('div','map'),panel=node('div','spot');
  map.innerHTML=`<svg viewBox="0 0 620 480" aria-hidden="true">
    <defs><pattern id="mesh" width="36" height="36" patternUnits="userSpaceOnUse"><path stroke="#1f3749" d="M0 36V0H36" fill="none"/></pattern></defs>
    <rect width="620" height="480" fill="url(#mesh)"/>
    <path fill="#213c43" stroke="#578184" stroke-width="2" d="M620 236L520 240 482 214 434 218 399 235 365 258 348 292 337 326 340 375 358 393 345 411 328 416 306 391 285 382 264 333 235 311 210 311 192 281 146 264 148 235 121 204 78 195 59 158 30 152 53 121 89 112 103 125 134 112 145 79 180 64 208 80 229 69 256 79 332 64 451 32 551 0H620Z"/>
    <g fill="none" stroke="#4c666b" stroke-width="3"><path d="M331 390L288 291 257 199 246 113 286 89 446 68M321 376L313 304 365 193 444 136 582 109M335 336L233 273 172 230 130 149 65 134M271 299L327 239 295 192 392 123 430 147 480 199M135 185L263 232 356 152 445 107"/></g>
    <path d="M184 103Q195 302 333 390" stroke-dasharray="7 7" stroke="#ecbd73" fill="none" stroke-width="2"/>
    <g fill="#94b0ba" font-size="14" font-weight="700" letter-spacing="2"><text x="42" y="332">ATLANTIQUE</text><text x="315" y="178">DAKAR</text><text x="260" y="442">PLATEAU</text><text x="162" y="48">YOFF</text><text x="563" y="49">N ↑</text></g>
    <path d="M161 74l43 67m-53-14l66-40" stroke="#b2c1bc" stroke-width="6"/>
  </svg>`;
  const spots=[['dakar-yoff','GOOY',30,22,'14.7439° N · 17.4794° W'],['dakar',words('Palais','Palace'),54,81,'14.6643° N · 17.4327° W']].filter(a=>projectBy(a[0]));
  const list=node('div','actions');
  function choose(id){
    const [,label,,,coords]=spots.find(item=>item[0]===id);
    const p=projectBy(id);
    panel.replaceChildren(picture(p.images[0][0],t(p.title)),node('small','',coords),node('h2','',t(p.title)),par(t(p.summary)),linkTo(productUrl(p),words('Voir la scène','View scenery')+arrow,'cta'));
    for(const b of box.querySelectorAll('[data-spot]'))b.setAttribute('aria-pressed',b.dataset.spot===id);
  }
  for(const [id,label,x,y] of spots){
    const pin=node('button','pin',label);pin.style.left=x+'%';pin.style.top=y+'%';
    const tab=node('button','secondary',label);
    for(const b of [pin,tab]){
      b.dataset.spot=id;
      b.onclick=()=>{choose(id);history.replaceState(null,'','/dakar?spot='+id)};
    }
    map.append(pin);list.append(tab);
  }
  frame.append(map,panel); box.append(list,frame,par(words('Carte schématique pour la simulation. Sélectionnez un repère pour ouvrir sa fiche.','Schematic map for simulation. Select a marker to explore the scenery.')));
  main.append(box);
  if(spots.length)choose(spots.find(item=>item[0]===new URLSearchParams(location.search).get('spot'))?.[0]||spots[0][0]);
}
function renderPage(){
  main.replaceChildren();
  ({news:newsPage,product:productPage,dakar:mapPage})[page]();
}
document.addEventListener('localechange',renderPage);
catalogLoaded.then(renderPage);
