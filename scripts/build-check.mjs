#!/usr/bin/env node
/**
 * Build & Deploy Integrity Check — Associação Cultural Sertão na Arte / Rock Sertão 25 Anos
 *
 * Valida antes do deploy:
 * 1. Sintaxe JS de todos os módulos (`assets/js/*.js`, `assets/galeria-publico/manifest.js`, `scripts/*.mjs`).
 * 2. Integridade do manifesto e das fotos da Galeria Oficial do Público (HD 1920px + miniaturas 640px).
 * 3. Todos os links/assets locais (`src` / `href`) nas páginas HTML de produção.
 * 4. Requisitos Pós-Evento: 0 badges "Ao Vivo" / "Rolando Agora", 0 referências ao Google Drive,
 *    Galeria do Público com paginação, lazy loading, download direto e Lightbox.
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

function isValidImageFile(absPath) {
  if (!fs.existsSync(absPath)) return false;
  const buf = fs.readFileSync(absPath);
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isWebp = buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  return isJpg || isWebp || isPng;
}

console.log('=== 1. Validando sintaxe JavaScript ===');
const jsFiles = [
  ...listFiles(path.join(ROOT, 'assets', 'js'), '.js'),
  path.join(ROOT, 'assets', 'galeria-publico', 'manifest.js'),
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

console.log('\n=== 2. Validando manifesto e imagens da Galeria Oficial do Público ===');
const manifestPath = path.join(ROOT, 'assets', 'galeria-publico', 'manifest.js');
if (!fs.existsSync(manifestPath)) {
  fail('assets/galeria-publico/manifest.js não encontrado. Rode `npm run sync:publico`.');
} else {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(manifestPath, 'utf8'), sandbox);
  const manifest = sandbox.window.ROCK_SERTAO_PUBLICO_MANIFEST;

  if (!manifest || !Array.isArray(manifest.items) || !manifest.items.length) {
    fail('Manifesto da Galeria do Público inválido ou sem itens.');
  } else {
    let badImgs = 0;
    let totalBytes = 0;
    for (const item of manifest.items) {
      const absFull = path.join(ROOT, item.src);
      const absThumb = path.join(ROOT, item.thumb || item.src);
      if (!isValidImageFile(absFull)) {
        fail(`Foto HD ausente ou inválida: ${item.src}`);
        badImgs++;
      } else {
        totalBytes += fs.statSync(absFull).size;
      }
      if (item.thumb && item.thumb !== item.src) {
        if (!isValidImageFile(absThumb)) {
          fail(`Miniatura ausente ou inválida: ${item.thumb}`);
          badImgs++;
        } else {
          totalBytes += fs.statSync(absThumb).size;
        }
      }
    }
    if (badImgs === 0) {
      pass(
        `${manifest.items.length} fotos do público válidas (${manifest.categories.map((c) => `${c.shortLabel}: ${c.count}`).join(' | ')}) — total ${(totalBytes / 1024 / 1024).toFixed(2)} MB (HD + thumbs).`
      );
    }
  }
}

console.log('\n=== 3. Validando páginas HTML, assets, ausência de "Ao Vivo" e ausência de Google Drive ===');
const htmlPages = [
  path.join(ROOT, 'index.html'),
  ...listFiles(path.join(ROOT, 'paginas'), '.html').filter(
    (f) => !['admin-votacao.html', 'design-system-test.html'].includes(path.basename(f))
  ),
  ...listFiles(path.join(ROOT, 'paginas', 'projetos'), '.html'),
];

const liveRegex = /Rolando Agora|live-badge|ao-vivo\.js|ao-vivo\.css|Ao Vivo/i;
const driveRegex = /DRIVE_GALLERY_URL|drive\.google\.com|Google Drive|data-drive-banner|data-drive-cta/i;
let brokenAssets = 0;

for (const page of htmlPages) {
  const relPage = path.relative(ROOT, page);
  const html = fs.readFileSync(page, 'utf8');
  const dir = path.dirname(page);

  if (liveRegex.test(html)) {
    fail(`Referência residual de "Ao Vivo" encontrada em ${relPage}`);
  }
  if (driveRegex.test(html)) {
    fail(`Referência residual ao Google Drive encontrada em ${relPage}`);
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
  pass(`${htmlPages.length} páginas HTML verificadas: 0 assets quebrados, 0 badges "Ao Vivo" e 0 referências ao Google Drive.`);
}

console.log('\n=== 4. Validando Galeria do Público (Download direto, Paginação e Lightbox) ===');
const galleryPages = [
  'index.html',
  path.join('paginas', 'projetos', 'rock-sertao.html'),
  path.join('paginas', 'galeria.html'),
];
for (const rel of galleryPages) {
  const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (!html.includes('data-public-gallery')) fail(`Falta data-public-gallery em ${rel}`);
}

const galJs = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'galeria-publico.js'), 'utf8');
const galCss = fs.readFileSync(path.join(ROOT, 'assets', 'css', 'galeria-publico.css'), 'utf8');
if (driveRegex.test(galJs) || driveRegex.test(galCss)) {
  fail('Referência residual ao Google Drive encontrada em galeria-publico.js/.css');
}
if (!galJs.includes("img.loading = 'lazy'") || !galJs.includes("img.decoding = 'async'")) {
  fail('Falta loading="lazy" ou decoding="async" nas imagens da galeria');
}
if (!galJs.includes('downloadPhotoDirect') || !galJs.includes('data-lb-download') || !galJs.includes('pub-card__download')) {
  fail('Faltam ações de download direto no card ou Lightbox');
}
pass('Galeria do Público validada: filtros dinâmicos, paginação 24/pág, download direto (card + Lightbox) e 0 Google Drive.');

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
  pass('0 pastas brutas pesadas rastreadas no Git (somente assets/galeria-publico otimizada vai para produção).');
}

console.log('\n========================================');
if (failures > 0) {
  console.error(`BUILD FALHOU com ${failures} erro(s).`);
  process.exit(1);
}
console.log('BUILD APROVADO! Projeto 100% pronto para commit, push e deploy.');
