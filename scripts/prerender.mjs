// Writes the full page into dist/index.html, so the name and all content show before any JavaScript runs.
import { readFile, writeFile, rm } from 'node:fs/promises';
const { render } = await import('../.ssr/entry-server.js');
const html = await readFile('dist/index.html', 'utf8');
const slot = '<div id="root"></div>';
if (!html.includes(slot)) throw new Error('root element not found in dist/index.html');
await writeFile('dist/index.html', html.replace(slot, () => `<div id="root">${render()}</div>`));
await rm('.ssr', { recursive: true });
console.log('prerendered dist/index.html');
