import { readFile, writeFile } from 'node:fs/promises';

// The site and the favicon share the same frame around the original PNG.
// The browser masks its flat #202020 backdrop when painting the logo.
const source = await readFile(new URL('assets/cpteale.png', import.meta.url));
const logo = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
    width="940" height="770" viewBox="238 58 940 770">
  <title>CPTEALE</title>
  <defs>
    <filter id="backdrop" color-interpolation-filters="sRGB">
      <feFlood flood-color="#202020" result="background"/>
      <feBlend mode="difference" in="SourceGraphic" in2="background"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  8 8 8 0 0" result="mask"/>
      <feComposite in="SourceGraphic" in2="mask" operator="in"/>
    </filter>
  </defs>
  <image width="1626" height="881" filter="url(#backdrop)"
         xlink:href="data:image/png;base64,${source.toString('base64')}"/>
</svg>`;
await writeFile(new URL('assets/cpteale.svg', import.meta.url), logo);
