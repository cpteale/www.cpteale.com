import resolveLanguage from '../language.js';
import { linksOf, linkTypes, slug } from './catalog.mjs';

// A custom address sits at the root of the site, so it can never be a path the site serves itself.
// The second line lists paths that scanners request all day. Refusing them here keeps those requests away from the database.
export const reserved = Object.freeze(('account admin api assets dakar go index news product products support robots sitemap favicon ' +
  'login wp wp-admin wp-login wordpress backup config console debug env phpmyadmin server-status actuator cgi-bin shell vendor').split(' '));
export const aliasName = value => slug(value) && value.length >= 2 && value.length <= 40 && !reserved.includes(value);

// Same rule as the pages: the first French or English language of the browser, English otherwise. ?lang= is the visitor's manual choice.
const language = (req, url) => resolveLanguage(url.searchParams.get('lang'),
  (req.headers.get('accept-language') || '').split(',').map(tag => tag.split(';')[0].trim()));

// The first link is the main destination of a product. Without a matching link, the address still leads to the product page.
function destination(product, type, lang) {
  const links = linksOf(product);
  const link = type ? links.find(item => item.type === type) : links[0];
  return link ? {type: link.type, location: link.url[lang === 'fr' ? 0 : 1]} : {location: '/products/' + product.id};
}

// Link previews, monitors and scripts follow short links too. Only a visitor's own navigation is counted, and never against GPC or Do Not Track.
const automated = /bot\b|spider|crawl|headless|preview|facebookexternalhit|externalagent|whatsapp|curl|wget|python|http-?client|okhttp|axios|node-fetch|undici/i;
function counted(req) {
  const header = name => req.headers.get(name) || '';
  return req.method === 'GET' && header('user-agent') && !automated.test(header('user-agent')) &&
    header('sec-gpc') !== '1' && header('dnt') !== '1' && !/prefetch|prerender/.test(header('sec-purpose') + header('purpose'));
}

const texts = {
  404: {
    fr: ['Lien introuvable', 'Cette adresse n’existe pas ou n’est plus en ligne.', 'Voir les projets'],
    en: ['Link not found', 'This address does not exist or is no longer online.', 'View projects']
  },
  503: {
    fr: ['Lien indisponible', 'Le lien n’a pas pu être ouvert. Réessayez dans un instant.', 'Voir les projets'],
    en: ['Link unavailable', 'The link could not be opened. Please try again in a moment.', 'View projects']
  }
};
function page(status, lang) {
  const [title, text, action] = texts[status][lang];
  return new Response(`<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · CPTEALE</title>
  <link rel="icon" href="/assets/cpteale.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/pages.css">
</head>
<body>
  <main class="wrap page-wrap">
    <h1>${title}</h1>
    <p class="prose">${text}</p>
    <p class="actions"><a class="cta" href="/#projets">${action}</a></p>
  </main>
</body>
</html>
`, {status, headers: {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex'
  }});
}

// find.alias(name) returns the target of a custom address, find.product(id) a published product. count(entries) adds to the daily totals.
export async function route(req, url, find, count) {
  if (!['GET', 'HEAD'].includes(req.method)) return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
  const lang = language(req, url);
  const [root, ...rest] = url.pathname.split('/').filter(Boolean);
  const query = name => url.searchParams.get(name) ?? undefined;
  // On Vercel the rewrite hands the route parameters to /api/go as a query. The local server and the tests keep the public path.
  let {alias, id, type} = root === 'api' ? {alias: query('alias'), id: query('product'), type: query('link')}
    : root === 'go' && rest.length <= 2 ? {id: rest[0], type: rest[1]}
    : rest.length ? {} : {alias: root};
  try {
    const entries = [];
    let location;
    if (id === undefined) {
      const target = aliasName(alias) ? await find.alias(alias) : undefined;
      if (!target) return page(404, lang);
      entries.push({m: 'alias', v: alias});
      // A custom address either follows the first link of a product, or leads straight to a page or to another site.
      if (target.startsWith('/go/')) [id, type] = [target.slice(4)];
      else location = target;
    }
    if (!location) {
      const product = slug(id) && (!type || linkTypes.includes(type)) ? await find.product(id) : undefined;
      if (!product) return page(404, lang);
      const found = destination(product, type, lang);
      location = found.location;
      if (found.type) entries.push({m: 'link', v: id + ':' + found.type}, ...(found.type === 'download' ? [{m: 'download', v: id}] : []));
    }
    // A failed count must never stop the visitor.
    if (entries.length && counted(req)) await count(entries).catch(() => {});
    return new Response(null, {status: 302, headers: {Location: location, 'Cache-Control': 'private, no-store'}});
  } catch {
    return page(503, lang);
  }
}
