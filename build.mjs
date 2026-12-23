import { cp, mkdir } from 'node:fs/promises';
import './logo.mjs';

// Only the files used by the public website belong in the deployment.
const files = [
  'index.html', 'style.css', 'support/index.html', 'support.css',
  'app.js', 'language.js', 'site.js', 'support.js', 'projects.js', 'measure.js',
  'admin/index.html', 'admin.css', 'admin.js',
  'assets/cpteale.svg', 'assets/fonts/manrope.woff2', 'assets/fonts/OFL.txt',
  'assets/images'
];
await mkdir('dist', { recursive: true });
for (const file of files) {
  await cp(file, 'dist/' + file, {
    recursive: true,
    filter: source => !source.includes('images') || source.endsWith('images') || source.endsWith('.webp')
  });
}
