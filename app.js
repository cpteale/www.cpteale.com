const asset = photoUrl;
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg>';
const step = (index, change, total) => (index + change + total) % total;
const twoDigits = n => String(n).padStart(2, '0');
const hero = $('.hero');
const viewer = $('#viewer');
let slide = 0;
let filter = 'all';
let gallery = false;
let photos = [];
let photo = 0;

const categories = {
  app: ['Application', 'Application'],
  scenery: ['Scène', 'Scenery'],
  livery: ['Livrée', 'Livery']
};
const slides = [
  {
    topic: ['Simulation de vol', 'Flight simulation'],
    line: ['La passion du', 'A passion for'],
    accent: ['vol virtuel.', 'virtual flight.'],
    lede: ['Des applications, des scènes et des livrées pour enrichir vos vols dans Microsoft Flight Simulator.',
      'Apps, scenery and liveries to bring your flights to life in Microsoft Flight Simulator.'],
    action: ['Découvrir les projets', 'Explore projects'],
    filter: 'all',
    caption: ['Boeing 777-300ER', 'Boeing 777-300ER'],
    place: ['Dakar, Sénégal', 'Dakar, Senegal']
  },
  {
    topic: ['Scènes pour MSFS', 'MSFS scenery'],
    line: ['Dakar vue', 'Dakar from'],
    accent: ['du ciel.', 'above.'],
    lede: ['De Dakar-Yoff au Plateau, explorez les deux scènes consacrées à la capitale sénégalaise.',
      'From Yoff Airport to the Plateau district, explore both scenery projects dedicated to the Senegalese capital.'],
    action: ['Explorer les scènes', 'Explore scenery'],
    filter: 'scenery',
    caption: ['Survol de la Corniche', 'Above the Corniche'],
    place: ['Dakar, Sénégal', 'Dakar, Senegal']
  },
  {
    topic: ['Applications pour MSFS', 'MSFS apps'],
    line: ['Au cœur', 'Inside the'],
    accent: ['du cockpit.', 'cockpit.'],
    lede: ['Réglez vos instruments sur tablette, connectez vos commandes et revivez votre approche.',
      'Control instruments from your tablet, connect your cockpit hardware and replay your approach.'],
    action: ['Voir les applications', 'Explore apps'],
    filter: 'app',
    caption: ['Boeing 777-300ER', 'Boeing 777-300ER'],
    place: ['En finale', 'Final approach']
  }
];

function showSlide(index) {
  slide = index;
  const content = slides[slide];
  hero.dataset.slide = slide;
  $$('.scenes img').forEach((img, i) => img.classList.toggle('current', i === slide));
  $('#topic').textContent = t(content.topic);
  $('h1 span').textContent = t(content.line);
  $('h1 em').textContent = t(content.accent);
  $('.lede').textContent = t(content.lede);
  $('.cta span').textContent = t(content.action);
  $('.flight-info span').textContent = t(content.caption);
  $('.flight-info span:last-child').textContent = t(content.place);
  $('.meter span').textContent = twoDigits(slide + 1);
  $('.meter i').style.setProperty('--progress', slide * 100 + '%');
}

function renderProjects() {
  const shown = projects.filter(p => filter === 'all' || p.category === filter);
  $$('.filters button').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.category === filter);
  });
  $('.grid').replaceChildren(...shown.map(project => {
    const card = document.createElement('a');
    card.className = 'card';
    card.dataset.id = project.id;
    card.href = '/products/'+project.id;
    card.innerHTML = '<span class="cover"><img alt="" loading="lazy"><span class="category"></span></span><span class="card-copy"><span class="card-title"></span><span class="summary"></span></span>';
    $('img',card).src=asset(project.cover);
    $('.category',card).innerHTML=icon(project.category)+t(categories[project.category]);
    $('.card-title',card).textContent=t(project.title);
    $('.card-title',card).insertAdjacentHTML('beforeend',icon('diagonal'));
    $('.summary',card).textContent=t(project.summary);
    $('.cover',card).append(badge(project));
    return card;
  }));
  $('#results').textContent = shown.length + t([' projet', ' project']) + (shown.length === 1 ? '' : 's');
}

function selectCategory(name) {
  filter = name;
  renderProjects();
}
$$('[data-category]').forEach(button => {
  button.addEventListener('click', () => selectCategory(button.dataset.category));
});
$('.cta').addEventListener('click', () => selectCategory(slides[slide].filter));
$('nav a[href="#projets"]').addEventListener('click', () => selectCategory('all'));

// Each detail starts with its own images. The global gallery groups all project screenshots.
function showPhoto(index) {
  photo = index;
  const {project, image} = photos[index];
  const [file, ...caption] = image;
  const label = t(caption);
  const img = $('.frame img');
  img.alt = label;
  img.src = asset(file);
  $('#viewer-title').textContent = t(project.title);
  $('figcaption p').textContent = label;
  $('.photo-controls').hidden = photos.length < 2;
  $('.photo-controls span').textContent = twoDigits(index + 1) + ' / ' + twoDigits(photos.length);
}

function setGallery(large) {
  gallery = large;
  viewer.classList.toggle('large', large);
  viewer.scrollTop = 0;
}

function openViewer(project) {
  if(!projects.length)return;
  const items = project ? [project] : projects;
  photos = items.flatMap(p => p.images.map(image => ({project: p, image})));
  $('.detail').replaceChildren();
  if (project) {
    $('.detail').textContent = t(project.description);
    if (project.id === 'fsim-replay') {
      const link = document.createElement('a');
      link.href = en ? 'https://fsimreplay.com/' : 'https://fsimreplay.com/fr/';
      link.className = 'gallery-link';
      link.target = '_blank';
      link.rel = 'noopener';
      link.innerHTML = t(['Visiter le site de FSim Replay', 'Visit FSim Replay']) + icon('diagonal');
      $('.detail').append(link);
    }
    const help = document.createElement('a');
    help.className = 'support-link';
    help.href = 'support/?product=' + encodeURIComponent(project.id);
    help.textContent = t(['Obtenir de l’aide pour ce projet', 'Get help with this project']);
    $('.detail').append(help);
  }
  setGallery(!project);
  showPhoto(0);
  viewer.showModal();
}

function closeViewer() {
  if (gallery && $('.detail').hasChildNodes()) {
    setGallery(false);
    $('.expand').focus();
  } else {
    viewer.close();
  }
}
$$('[data-gallery]').forEach(button => button.addEventListener('click', () => openViewer()));
$('.expand').addEventListener('click', () => {
  setGallery(true);
  $('.close').focus();
});
$('.close').addEventListener('click', closeViewer);
viewer.addEventListener('cancel', event => {
  event.preventDefault();
  closeViewer();
});
viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const {left, top, bottom, right} = viewer.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    closeViewer();
  }
});

function navigation(container, move) {
  $('.back', container).addEventListener('click', () => move(-1));
  $('.next', container).addEventListener('click', () => move(1));
  container.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  });
  let startX, startY;
  container.addEventListener('touchstart', event => {
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
  }, {passive: true});
  container.addEventListener('touchend', event => {
    const dx = event.changedTouches[0].clientX - startX;
    const dy = event.changedTouches[0].clientY - startY;
    if (!event.touches.length && Math.abs(dx) > Math.max(55, 2 * Math.abs(dy))) move(dx > 0 ? -1 : 1);
  }, {passive: true});
}
navigation(hero, diff => showSlide(step(slide, diff, slides.length)));
navigation(viewer, diff => showPhoto(step(photo, diff, photos.length)));

function renderHome() {
  showSlide(slide);
  renderProjects();
  newsFeed($('#news-feed'),bulletins.slice(0,3));
  $('.news-home').hidden=!bulletins.length;
}

document.addEventListener('localechange', renderHome);
document.addEventListener('catalogready',renderHome);
renderHome();

if (location.hash === '#galerie') {
  history.replaceState(null, '', location.pathname + location.search);
  catalogLoaded.then(()=>openViewer());
}

const navLinks = $$('nav a[href^="#"]');
function updateHeader() {
  header.classList.toggle('solid', window.scrollY > 24);
  const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
  const active = bottom ? null : navLinks.findLast(link =>
    $(link.hash)?.getBoundingClientRect().top <= header.offsetHeight + 20);
  for (const link of navLinks) {
    if (active === link) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', updateHeader, {passive: true});
window.addEventListener('resize', updateHeader);
updateHeader();
