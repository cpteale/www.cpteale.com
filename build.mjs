import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import initial from './content.js';
import './logo.mjs';

// Only the files used by the public website belong in the deployment.
const files = [
  'index.html', 'style.css', 'support/index.html', 'support.css',
  'app.js', 'language.js', 'site.js', 'support.js', 'projects.js', 'measure.js',
  'admin/index.html', 'admin.css', 'admin.js',
  'assets/cpteale.svg', 'assets/fonts/manrope.woff2', 'assets/fonts/OFL.txt',
  'assets/images','assets/video','studio.css','studio.js','content.js','catalog.js','pages.css','pages.js','account.js'
];
await mkdir('dist', { recursive: true });
for (const file of files) {
  await cp(file, 'dist/' + file, {
    recursive: true,
    filter: source => !source.includes('images') || source.endsWith('images') || source.endsWith('.webp')
  });
}

const home=await readFile('index.html','utf8');
const names={product:'Projets',news:'Actualités',dakar:'Carte de Dakar',account:'Espace client'};
for(const [page,title] of Object.entries(names)){
  const html=home.slice(0,home.indexOf('  <main>'))
    .replace(/<title.*<\/title>/,'<title>'+title+' · CPTEALE</title>')
    .replace(/<meta name="description".*>/,'<meta name="description" content="CPTEALE · '+title+'">')
    .replace(/  <link rel="preload" href="assets\/images.*\n/,'')
    .replace(/  <script defer src="app.js".*/,'  <script defer src="'+(page==='account'?'account':'pages')+'.js"></script>')
    .replace('<body>','<body data-page="'+page+'">')
    .replace('class="topbar"','class="topbar solid"')
    .replace(' aria-current="location"','')
    .replaceAll('href="#','href="/#')
    .replaceAll('use href="/#','use href="#')
    .replace('class="skip" href="/#projets"','class="skip" href="#main"')
    .replace('data-en="Skip to projects">Aller aux projets','data-en="Skip to content">Aller au contenu')
    .replace('<button data-gallery data-en="Gallery">Galerie</button>','<a href="/#galerie" data-en="Gallery">Galerie</a>');
  const footer=home.slice(home.indexOf('  <footer'),home.indexOf('  <dialog')).replaceAll('href="#accueil"','href="/"').replace('class="to-top" href="/"','class="to-top" href="#main"');
  const output=(html+'  <main id="main" class="page-wrap"></main>\n'+footer+'</body></html>\n')
    .replace(/(href|src)="(?!https?:|\/|#)/g,'$1="/');
  await writeFile('dist/'+page+'.html',output);
  if(page==='product'){
    await mkdir('dist/products',{recursive:true});
    for(const p of initial.products){
      await writeFile('dist/products/'+p.id+'.html',output.replace(title+' · CPTEALE',p.title[0]+' · CPTEALE')
        .replace('content="CPTEALE · Projets"','content="'+p.summary[0]+'"'));
    }
  }
}
