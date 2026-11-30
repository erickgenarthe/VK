// Gera um único arquivo HTML autocontido (prévia): node tools/build-preview.mjs <saida.html>
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2];
if (!out) { console.error('uso: node tools/build-preview.mjs <saida.html>'); process.exit(2); }

const r = await build({
  entryPoints: [path.join(root, 'js/main.js')],
  bundle: true, minify: true, format: 'iife', write: false, target: 'es2020',
  alias: { three: path.join(root, 'node_modules/three/build/three.module.min.js') },
});
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync(path.join(root, 'css/style.css'), 'utf8');
const html = `<title>Tour Videira Kids</title>
<style>
${css}
:root { color-scheme: dark; }
</style>
<div id="app"><canvas id="view" aria-label="Tour 3D do Videira Kids"></canvas></div>
<script>${js}</script>
`;
writeFileSync(out, html);
console.log('ok', (html.length / 1024).toFixed(0) + ' KB');
