// node render/export-glb.mjs <saida.glb>  — exporta a cena 3D do tour em GLB via Chromium.
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2];
const r = await build({ entryPoints: [path.join(root, 'render/export-entry.js')], bundle: true, format: 'iife', write: false });
const b = await chromium.launch();
const p = await b.newPage();
p.on('pageerror', (e) => console.error('ERR', e.message));
await p.setContent('<html><body></body></html>');
await p.addScriptTag({ content: r.outputFiles[0].text });
const b64 = await p.evaluate(() => window.exportGLB());
writeFileSync(out, Buffer.from(b64, 'base64'));
await b.close();
console.log('ok', out);
