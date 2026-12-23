const photoUrl = id=>id.startsWith('photo-')?'/api/catalog?image='+id:'/assets/images/'+id+'.webp';
const node = (tag,cls='',value='')=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(value)n.textContent=value;
  return n;
};
const linkTo = (url,label,cls='')=>Object.assign(node('a',cls,label),{href:url});
const picture = (id,label='')=>Object.assign(node('img'),{src:photoUrl(id),alt:label,loading:'lazy'});
const words = (fr,english)=>en?english:fr;
const dateText = value=>new Date(value).toLocaleDateString(en?'en-GB':'fr-FR',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
const statusLabels={beta:['Bêta','Beta'],available:['Disponible','Available'],soon:['Bientôt disponible','Coming soon'],development:['En développement','In development']};
const badge=p=>node('span','state '+p.status,t(statusLabels[p.status||'development']));
const localCatalog=['localhost','127.0.0.1'].includes(location.hostname);
let bulletins=localCatalog?initialCatalog.news:[];
projects.splice(0,projects.length,...(localCatalog?initialCatalog.products:[]));
function newsFeed(box,stories){
  box.replaceChildren(...stories.map(s=>{
    const a=linkTo('/news?article='+s.id,'','news-tile');
    const copy=node('div');
    copy.append(node('time','',dateText(s.date)),node('h3','',t(s.title)),node('p','',t(s.summary)));
    a.append(picture(s.cover),copy);
    return a;
  }));
}
const catalogLoaded=fetch('/api/catalog',{credentials:'omit',cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(15000)}).then(async res=>{
  if(!res.ok)throw Error();
  const data=await res.json();
  projects.splice(0,projects.length,...data.products);
  bulletins=data.news;
  document.dispatchEvent(new Event('catalogready'));
}).catch(()=>{
  if(localCatalog)return;
  const message=node('p','wrap legend',words('Le catalogue est momentanément indisponible. Rechargez la page.','The catalogue is temporarily unavailable. Please reload the page.'));
  message.setAttribute('role','alert');
  ($('.projects')||$('footer')).prepend(message);
});
