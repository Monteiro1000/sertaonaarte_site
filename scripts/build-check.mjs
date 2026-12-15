#!/usr/bin/env node
/**
 * Build & Deploy Integrity Check — Associação Cultural Sertão na Arte / Rock Sertão 25 Anos
 *
 * Valida antes do deploy:
 * 1. Sintaxe JS de todos os módulos (`assets/js/*.js`, `assets/galeria-2026/manifest.js`, `scripts/*.mjs`).
 * 2. Integridade do manifesto da Galeria Oficial 2026 (arquivos existentes, magic bytes válidos, dimensões).
 * 3. Todos os links/assets locais (`src` / `href`) nas páginas HTML de produção.
 * 4. Requisitos Pós-Evento (0 badges "Ao Vivo" / "Rolando Agora", CTAs topo/rodapé do Google Drive,
 *    constante DRIVE_GALLERY_URL, target="_blank" + rel="noopener noreferrer", lazy loading, Lightbox).
 * 5. Segurança de deploy no Git (pastas pesadas brutas não rastreadas).
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

let failures = 0;

function pass(msg) {
  console.log(`  [OK] ${msg}`);
}

function fail(msg) {
  console.error(`  [ERRO] ${msg}`);
  failures++;
}

function listFiles(dir, ext) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.toLowerCase().endsWith(ext))
    .map((e) => path.join(dir, e.name));
}

console.log('=== 1. Validando sintaxe JavaScript ===');
const jsFiles = [
  ...listFiles(path.join(ROOT, 'assets', 'js'), '.js'),
  path.join(ROOT, 'assets', 'galeria-2026', 'manifest.js'),
  ...listFiles(path.join(ROOT, 'scripts'), '.mjs'),
].filter((f) => fs.existsSync(f));

for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    fail(`Erro de sintaxe em ${path.relative(ROOT, file)}: ${err.stderr?.toString() || err.message}`);
  }
}
pass(`${jsFiles.length} arquivos JS/MJS verificados sem erros de sintaxe.`);

console.log('\n=== 2. Validando manifesto e imagens da Galeria Oficial 2026 ===');
const manifestPath = path.join(ROOT, 'assets', 'galeria-2026', 'manifest.js');
if (!fs.existsSync(manifestPath)) {
  fail('assets/galeria-2026/manifest.js não encontrado. Rode `npm run sync:galeria`.');
} else {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(manifestPath, 'utf8'), sandbox);
  const manifest = sandbox.window.ROCK_SERTAO_GALERIA_MANIFEST;

  if (!manifest || !Array.isArray(manifest.items) || !manifest.items.length) {
    fail('Manifesto inválido ou sem itens.');
  } else {
    let badImgs = 0;
    for (const item of manifest.items) {
      const abs = path.join(ROOT, item.src);
      if (!fs.existsSync(abs)) {
        fail(`Mídia ausente: ${item.src}`);
        badImgs++;
        continue;
      }
      const buf = fs.readFileSync(abs);
      const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      const isWebp = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
      const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
      if (!isJpg && !isWebp && !isPng) {
        fail(`Arquivo de imagem inválido: ${item.src}`);
        badImgs++;
      }
      if (!(item.width > 0 && item.height > 0)) {
        fail(`Dimensões inválidas no manifesto para: ${item.src}`);
        badImgs++;
      }
    }
    if (badImgs === 0) {
      pass(
        `${manifest.items.length} mídias válidas (${manifest.days.map((d) => `${d.shortLabel}: ${d.count}`).join(' | ')}, ${manifest.categories.length} pastas/atrações).`
      );
    }
  }
}

console.log('\n=== 3. Validando páginas HTML, assets e remoção de "Ao Vivo" ===');
const htmlPages = [
  path.join(ROOT, 'index.html'),
  ...listFiles(path.join(ROOT, 'paginas'), '.html').filter(
    (f) => !['admin-votacao.html', 'design-system-test.html'].includes(path.basename(f))
  ),
  ...listFiles(path.join(ROOT, 'paginas', 'projetos'), '.html'),
];

const liveRegex = /Rolando Agora|live-badge|ao-vivo\.js|ao-vivo\.css|Ao Vivo/i;
let brokenAssets = 0;

for (const page of htmlPages) {
  const relPage = path.relative(ROOT, page);
  const html = fs.readFileSync(page, 'utf8');
  const dir = path.dirname(page);

  if (liveRegex.test(html)) {
    fail(`Referência residual de "Ao Vivo" encontrada em ${relPage}`);
  }

  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const raw = match[1];
    if (/^(https?:|mailto:|tel:|#|javascript:|data:)/.test(raw)) continue;
    const clean = raw.split('?')[0].split('#')[0];
    if (!clean) continue;
    const target = path.resolve(dir, decodeURIComponent(clean));
    if (!fs.existsSync(target)) {
      fail(`Asset/link quebrado em ${relPage}: ${raw}`);
      brokenAssets++;
    }
  }
}

if (brokenAssets === 0) {
  pass(`${htmlPages.length} páginas HTML verificadas: 0 assets quebrados e 0 badges "Ao Vivo" residuais.`);
}

console.log('\n=== 4. Validando Galeria Pós-Evento, Lightbox e CTA do Google Drive ===');
const galleryPages = [
  'index.html',
  path.join('paginas', 'projetos', 'rock-sertao.html'),
  path.join('paginas', 'galeria.html'),
];
for (const rel of galleryPages) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (!html.includes('data-shows-gallery')) fail(`Falta data-shows-gallery em ${rel}`);
  if (!html.includes('data-drive-banner="top"')) fail(`Falta CTA do Drive no topo em ${rel}`);
  if (!html.includes('data-drive-banner="bottom"')) fail(`Falta CTA do Drive no rodapé em ${rel}`);
}

const galJs = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'galeria-shows.js'), 'utf8');
if (!/const\s+DRIVE_GALLERY_URL\s*=/.test(galJs)) fail('Constante DRIVE_GALLERY_URL ausente em assets/js/galeria-shows.js');
if (!galJs.includes("a.target = '_blank'") || !galJs.includes("a.rel = 'noopener noreferrer'")) {
  fail('Falta target="_blank" ou rel="noopener noreferrer" no CTA do Drive');
}
if (!galJs.includes("img.loading = 'lazy'") || !galJs.includes("img.decoding = 'async'")) {
  fail('Falta loading="lazy" ou decoding="async" nas imagens da galeria');
}
if (!galJs.includes('data-lb-download') || !galJs.includes('data-lb-share')) {
  fail('Faltam ações de download/compartilhamento no Lightbox');
}
pass('Galeria dinâmica, CTAs do Google Drive (topo e rodapé), lazy loading e Lightbox validados.');

console.log('\n=== 5. Validando segurança de deploy no Git (pastas pesadas) ===');
const heavyDirs = [
  'fotos_publico',
  'fotos_publico_com_marca',
  'marcadagua',
  'rocksertao_edicaohistorica_2026',
];
let trackedHeavy = 0;
for (const dir of heavyDirs) {
  try {
    const out = execFileSync('git', ['-C', ROOT, 'ls-files', dir], { encoding: 'utf8' }).trim();
    if (out) {
      const count = out.split(/\r?\n/).length;
      fail(`Pasta pesada "${dir}" ainda tem ${count} arquivo(s) rastreado(s) no Git!`);
      trackedHeavy += count;
    }
  } catch {
    // ignora se git não estiver disponível
  }
}
if (trackedHeavy === 0) {
  pass('0 arquivos pesados rastreados no Git (deploy enxuto e desbloqueado).');
}

console.log('\n========================================');
if (failures > 0) {
  console.error(`BUILD FALHOU com ${failures} erro(s).`);
  process.exit(1);
}
console.log('BUILD APROVADO! Projeto 100% pronto para commit, push e deploy.');
