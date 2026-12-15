#!/usr/bin/env node
/**
 * Sincronizador e Otimizador da Galeria Oficial do Público — Rock Sertão 25 Anos
 *
 * Lê todas as subpastas de `fotos_publico_com_marca/` (ex: sexta, sábado, ou qualquer nova subpasta),
 * preservando as fotos originais intactas, e gera em `assets/galeria-publico/`:
 * - Versão HD otimizada para visualização em tela cheia e download direto (máx. 1920px, JPEG q=82)
 * - Miniatura leve em `assets/galeria-publico/_thumbs/` para carregamento instantâneo no grid (máx. 640px, JPEG q=76)
 * - Manifesto estático `assets/galeria-publico/manifest.js` (fallback compatível com .htaccess)
 *
 * Uso:
 *   npm run sync:publico
 *   (ou: node scripts/sync-galeria-publico.mjs)
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SRC_ROOT = path.join(ROOT, 'fotos_publico_com_marca');
const DST_ROOT = path.join(ROOT, 'assets', 'galeria-publico');
const THUMBS_ROOT = path.join(DST_ROOT, '_thumbs');
const MANIFEST_JS = path.join(DST_ROOT, 'manifest.js');

const FULL_MAX_DIM = 1920;
const FULL_QUALITY = 82;
const THUMB_MAX_DIM = 640;
const THUMB_QUALITY = 76;

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const FOLDER_META = {
  sexta: { slug: 'sexta', label: 'Sexta-feira • 11/12', shortLabel: 'Sexta-feira', order: 1 },
  'sexta-feira': { slug: 'sexta', label: 'Sexta-feira • 11/12', shortLabel: 'Sexta-feira', order: 1 },
  sabado: { slug: 'sabado', label: 'Sábado • 12/12', shortLabel: 'Sábado', order: 2 },
  'dia-1': { slug: 'dia-1', label: 'Dia 1 • Sexta (11/12)', shortLabel: 'Dia 1', order: 1 },
  'dia-2': { slug: 'dia-2', label: 'Dia 2 • Sábado (12/12)', shortLabel: 'Dia 2', order: 2 },
};

function slugify(text) {
  const ascii = String(text || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
  const slug = ascii
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'geral';
}

function resolveFolderMeta(rawName) {
  const key = slugify(rawName);
  if (FOLDER_META[key]) return FOLDER_META[key];
  const clean = String(rawName || '')
    .replace(/[_-]+/g, ' ')
    .trim();
  const label = clean
    ? clean.charAt(0).toUpperCase() + clean.slice(1)
    : 'Geral';
  return { slug: key, label, shortLabel: label, order: 50 };
}

function walkImages(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === '_thumbs') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkImages(full));
    } else if (entry.isFile() && IMAGE_EXTS.has(path.extname(entry.name).toLowerCase())) {
      results.push(full);
    }
  }
  return results.sort();
}

function batchOptimizeViaWic(jobs) {
  if (!jobs.length) return new Map();

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs_pub_opt_'));
  const inJson = path.join(tmpDir, 'jobs.json');
  const outJson = path.join(tmpDir, 'results.json');
  const psFile = path.join(tmpDir, 'optimize.ps1');

  fs.writeFileSync(inJson, JSON.stringify(jobs), 'utf8');

  const psCode = `
param(
  [string]$InJson,
  [string]$OutJson,
  [int]$FullMax,
  [int]$FullQuality,
  [int]$ThumbMax,
  [int]$ThumbQuality
)

Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

function Save-ResizedJpeg($source, [int]$maxDim, [int]$quality, [string]$dstPath) {
  $pw = [double]$source.PixelWidth
  $ph = [double]$source.PixelHeight
  $maxSide = [Math]::Max($pw, $ph)
  $target = $source
  if ($maxSide -gt $maxDim) {
    $scale = [double]$maxDim / $maxSide
    $tw = [int][Math]::Round($pw * $scale)
    $th = [int][Math]::Round($ph * $scale)

    $dv = New-Object System.Windows.Media.DrawingVisual
    [System.Windows.Media.RenderOptions]::SetBitmapScalingMode($dv, [System.Windows.Media.BitmapScalingMode]::HighQuality)
    $dc = $dv.RenderOpen()
    $dc.DrawImage($source, (New-Object System.Windows.Rect(0, 0, $tw, $th)))
    $dc.Close()

    $rtb = New-Object System.Windows.Media.Imaging.RenderTargetBitmap($tw, $th, 96, 96, [System.Windows.Media.PixelFormats]::Pbgra32)
    $rtb.Render($dv)
    $rtb.Freeze()
    $target = $rtb
  }

  $dstDir = [System.IO.Path]::GetDirectoryName($dstPath)
  if (-not (Test-Path -LiteralPath $dstDir)) {
    New-Item -ItemType Directory -Path $dstDir -Force | Out-Null
  }

  $enc = New-Object System.Windows.Media.Imaging.JpegBitmapEncoder
  $enc.QualityLevel = $quality
  $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($target))
  $outStream = [System.IO.File]::Create($dstPath)
  try {
    $enc.Save($outStream)
  } finally {
    $outStream.Dispose()
  }

  return @{ w = [int]$target.PixelWidth; h = [int]$target.PixelHeight }
}

$jobs = Get-Content -LiteralPath $InJson -Raw -Encoding UTF8 | ConvertFrom-Json
if ($jobs -isnot [System.Array]) { $jobs = @($jobs) }

$results = @()
$idx = 0
$total = $jobs.Count

foreach ($job in $jobs) {
  $idx++
  $stream = $null
  try {
    $stream = [System.IO.File]::OpenRead($job.src)
    $dec = [System.Windows.Media.Imaging.BitmapDecoder]::Create(
      $stream,
      [System.Windows.Media.Imaging.BitmapCreateOptions]::None,
      [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
    )
    $frame = $dec.Frames[0]
    $frame.Freeze()

    $fullDims = Save-ResizedJpeg $frame $FullMax $FullQuality $job.dstFull
    $thumbDims = Save-ResizedJpeg $frame $ThumbMax $ThumbQuality $job.dstThumb

    $results += [PSCustomObject]@{
      src = $job.src
      width = $fullDims.w
      height = $fullDims.h
      thumbWidth = $thumbDims.w
      thumbHeight = $thumbDims.h
      ok = $true
      err = $null
    }

    if (($idx % 20) -eq 0 -or $idx -eq $total) {
      Write-Host ("[{0}/{1}] Otimizado: {2} -> {3}x{4}" -f $idx, $total, $job.label, $fullDims.w, $fullDims.h)
      [System.GC]::Collect()
      [System.GC]::WaitForPendingFinalizers()
    }
  } catch {
    Write-Host ("[ERRO {0}/{1}] {2}: {3}" -f $idx, $total, $job.label, $_.Exception.Message)
    $results += [PSCustomObject]@{
      src = $job.src
      width = 0
      height = 0
      thumbWidth = 0
      thumbHeight = 0
      ok = $false
      err = $_.Exception.Message
    }
  } finally {
    if ($stream) { $stream.Dispose() }
  }
}

$results | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $OutJson -Encoding UTF8
`;

  fs.writeFileSync(psFile, psCode, 'utf8');

  try {
    const proc = spawnSync(
      'powershell',
      [
        '-NoProfile',
        '-ExecutionPolicy', 'Bypass',
        '-STA',
        '-File', psFile,
        '-InJson', inJson,
        '-OutJson', outJson,
        '-FullMax', String(FULL_MAX_DIM),
        '-FullQuality', String(FULL_QUALITY),
        '-ThumbMax', String(THUMB_MAX_DIM),
        '-ThumbQuality', String(THUMB_QUALITY),
      ],
      { stdio: 'inherit' }
    );

    if (proc.status !== 0) {
      throw new Error(`Falha no otimizador WIC (código ${proc.status})`);
    }

    const raw = fs.readFileSync(outJson, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    const map = new Map();
    for (const r of list) {
      if (r.ok) map.set(r.src, r);
    }
    return map;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function sync() {
  if (!fs.existsSync(SRC_ROOT)) {
    throw new Error(`Pasta de origem não encontrada: ${SRC_ROOT}`);
  }

  fs.mkdirSync(DST_ROOT, { recursive: true });
  fs.mkdirSync(THUMBS_ROOT, { recursive: true });

  const srcFiles = walkImages(SRC_ROOT);
  if (!srcFiles.length) {
    throw new Error(`Nenhuma imagem encontrada em ${SRC_ROOT}`);
  }

  const jobs = [];
  const entries = [];
  const countersByFolder = new Map();

  for (const srcFile of srcFiles) {
    const rel = path.relative(SRC_ROOT, srcFile);
    const parts = rel.split(path.sep);
    const folderRaw = parts.length >= 2 ? parts[0] : 'geral';
    const meta = resolveFolderMeta(folderRaw);

    const nextNum = (countersByFolder.get(meta.slug) || 0) + 1;
    countersByFolder.set(meta.slug, nextNum);
    const numStr = String(nextNum).padStart(3, '0');

    const cleanFilename = `rock-sertao-${meta.slug}-${numStr}.jpg`;
    const dstFull = path.join(DST_ROOT, meta.slug, cleanFilename);
    const dstThumb = path.join(THUMBS_ROOT, meta.slug, cleanFilename);

    entries.push({
      srcFile,
      meta,
      num: nextNum,
      numStr,
      cleanFilename,
      dstFull,
      dstThumb,
    });

    const srcMtime = fs.statSync(srcFile).mtimeMs;
    const needsOpt =
      !fs.existsSync(dstFull) ||
      !fs.existsSync(dstThumb) ||
      fs.statSync(dstFull).mtimeMs < srcMtime;

    if (needsOpt) {
      jobs.push({
        src: srcFile,
        dstFull,
        dstThumb,
        label: `${meta.slug}/${cleanFilename}`,
      });
    }
  }

  console.log(`Otimizando ${jobs.length} foto(s) de ${srcFiles.length} encontradas em fotos_publico_com_marca/...`);
  const optMap = batchOptimizeViaWic(jobs);

  const categoriesMap = new Map();
  const items = [];
  let totalFullBytes = 0;
  let totalThumbBytes = 0;

  for (const e of entries) {
    if (!fs.existsSync(e.dstFull)) continue;

    if (!categoriesMap.has(e.meta.slug)) {
      categoriesMap.set(e.meta.slug, {
        slug: e.meta.slug,
        label: e.meta.label,
        shortLabel: e.meta.shortLabel,
        order: e.meta.order,
        count: 0,
      });
    }

    const optInfo = optMap.get(e.srcFile);
    const width = optInfo?.width || 1920;
    const height = optInfo?.height || 1280;

    totalFullBytes += fs.statSync(e.dstFull).size;
    if (fs.existsSync(e.dstThumb)) totalThumbBytes += fs.statSync(e.dstThumb).size;

    const relFull = path.relative(ROOT, e.dstFull).split(path.sep).join('/');
    const relThumb = fs.existsSync(e.dstThumb)
      ? path.relative(ROOT, e.dstThumb).split(path.sep).join('/')
      : relFull;

    items.push({
      id: `${e.meta.slug}-${e.numStr}`,
      src: relFull,
      thumb: relThumb,
      downloadName: e.cleanFilename,
      category: e.meta.slug,
      categoryLabel: e.meta.label,
      shortLabel: e.meta.shortLabel,
      title: `Público Rock Sertão 25 Anos — ${e.meta.shortLabel} #${e.numStr}`,
      width,
      height,
    });
    categoriesMap.get(e.meta.slug).count++;
  }

  // Ordenação limpa por dia (Sexta -> Sábado) e número sequencial
  items.sort((a, b) => {
    const oa = categoriesMap.get(a.category)?.order ?? 50;
    const ob = categoriesMap.get(b.category)?.order ?? 50;
    if (oa !== ob) return oa - ob;
    return a.id.localeCompare(b.id);
  });

  const categories = Array.from(categoriesMap.values())
    .sort((a, b) => (a.order !== b.order ? a.order - b.order : a.label.localeCompare(b.label, 'pt-BR')))
    .map(({ order, ...rest }) => rest);

  const manifest = {
    source: 'static-manifest',
    updatedAt: new Date().toISOString(),
    total: items.length,
    categories,
    items,
  };

  const payload =
    '/* Gerado automaticamente por scripts/sync-galeria-publico.mjs — não editar manualmente */\n' +
    'window.ROCK_SERTAO_PUBLICO_MANIFEST = ' +
    JSON.stringify(manifest, null, 2) +
    ';\n';

  fs.writeFileSync(MANIFEST_JS, payload, 'utf8');

  console.log('\n=== RESUMO DA OTIMIZAÇÃO ===');
  console.log(`Total de fotos na galeria do público: ${items.length}`);
  console.log(`Pastas/Filtros: ${categories.map((c) => `${c.label} (${c.count})`).join(' | ')}`);
  console.log(`Peso HD (máx ${FULL_MAX_DIM}px): ${(totalFullBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Peso Miniaturas (máx ${THUMB_MAX_DIM}px): ${(totalThumbBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Total para deploy (assets/galeria-publico): ${((totalFullBytes + totalThumbBytes) / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Manifesto salvo em: ${MANIFEST_JS}`);
}

sync();
