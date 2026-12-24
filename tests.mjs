import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import resolveLanguage from './language.js';
import { aliasName, reserved } from './lib/redirect.mjs';
import './logo.mjs';

test('regional languages, order and fallback', () => {
  assert.equal(resolveLanguage('auto', ['fr-CA', 'en']), 'fr');
  assert.equal(resolveLanguage('auto', ['en-GB', 'fr-FR']), 'en');
  assert.equal(resolveLanguage('auto', ['de', 'FR-fr', 'en-CA']), 'fr');
  assert.equal(resolveLanguage('auto', ['it']), 'en');
  assert.equal(resolveLanguage('auto', []), 'en');
});

test('manual language overrides browser language', () => {
  assert.equal(resolveLanguage('en', ['fr']), 'en');
  assert.equal(resolveLanguage('fr', ['en-US']), 'fr');
});

test('all local resources load on each page', () => {
  for (const file of ['index.html', 'support/index.html', 'admin/index.html','products/dakar.html','news.html','account.html','dakar.html']) {
    const page = readFileSync('dist/'+file, 'utf8');
    for (const [, path] of page.matchAll(/(?:href|src)="([^"#?]+)"/g)) {
      if (/^(mailto:|https:)/.test(path)) continue;
      const target = 'dist'+new URL(path, 'https://www.cpteale.com/'+file).pathname;
      assert.ok(existsSync(target)||existsSync(target+'.html'), path);
    }
  }
});

test('support can identify every project, and every image exists', () => {
  const items = runInNewContext(readFileSync('projects.js', 'utf8') + '\nprojects');
  assert.equal(items.length, new Set(items.map(p => p.id)).size);
  for (const p of items) {
    assert.ok(p.title[0] && p.title[1] && p.id);
    for (const file of [p.cover, ...p.images.map(image => image[0])]) {
      assert.ok(existsSync('assets/images/' + file + '.webp'), file);
    }
  }
});

test('a custom address cannot take the name of a page', () => {
  // Vercel serves its own files first, so an address named after one of them would never answer.
  const pages = readdirSync('dist', {withFileTypes: true})
    .filter(entry => entry.isDirectory() || entry.name.endsWith('.html'))
    .map(entry => entry.name.replace(/\.html$/, ''));
  assert.ok(pages.includes('news') && pages.includes('admin'));
  for (const name of [...pages, 'api', 'go']) assert.ok(reserved.includes(name) && !aliasName(name), name);
  assert.ok(aliasName('replay'));
});
