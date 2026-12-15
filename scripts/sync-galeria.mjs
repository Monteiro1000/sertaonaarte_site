#!/usr/bin/env node
/**
 * Sincronizador e otimizador dinâmico da Galeria Oficial — Rock Sertão 25 Anos (Pós-Evento)
 *
 * O que faz:
 * 1. Lê automaticamente todas as subpastas de `rocksertao_edicaohistorica_2026/` (incluindo .HEIC,
 *    .JPG, .JPEG, .PNG, .WEBP), decodifica/rotaciona via WIC nativo do Windows e otimiza para JPEG web
 *    (máx. 1400px, qualidade 84) em `assets/galeria-2026/<dia>/<banda>/`, deduplicando arquivos idênticos.
 * 2. Integra automaticamente os registros otimizados do 1º dia de `assets/ao-vivo/foto/`.
 * 3. Preserva e lê qualquer pasta nova ou foto adicionada diretamente em `assets/galeria-2026/`
 *    (incluindo pastas vazias com .gitkeep, que exibem fallback elegante na interface).
 * 4. Gera `assets/galeria-2026/manifest.js` (fallback estático compatível com o .htaccess que bloqueia .json).
 *
 * Uso:
 *   npm run sync:galeria
 *   (ou: node scripts/sync-galeria.mjs)
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SRC_HISTORICO = path.join(ROOT, 'rocksertao_edicaohistorica_2026');
const SRC_DIA1_AOVIVO = path.join(ROOT, 'assets', 'ao-vivo', 'foto');
const DST_ROOT = path.join(ROOT, 'assets', 'galeria-2026');
const MANIFEST_JS = path.join(DST_ROOT, 'manifest.js');

const MAX_DIMENSION = 1400;
const JPEG_QUALITY = 84;

const HEIC_EXTS = new Set(['.heic', '.heif']);
const RASTER_EXTS = new Set(['.jpg', '.jpeg', '.png']);
const PASSTHROUGH_IMG_EXTS = new Set(['.webp', '.avif']);
const IMAGE_EXTS = new Set([...HEIC_EXTS, ...RASTER_EXTS, ...PASSTHROUGH_IMG_EXTS]);
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v']);

const DAY_LABELS = {
  'dia-1': { slug: 'dia-1', label: 'Dia 1 • Sexta (11/12)', shortLabel: 'Dia 1 (11/12)', order: 1 },
  'dia-2': { slug: 'dia-2', label: 'Dia 2 • Sábado (12/12)', shortLabel: 'Dia 2 (12/12)', order: 2 },
};

/**
 * Mapeamento de aliases de pasta -> { slug, label, day, order }
 * Qualquer pasta nova NÃO listada aqui continua funcionando 100% automaticamente
 * com slug normalizado, nome humanizado e detecção automática de dia!
 */
const BAND_ALIASES = {
  // Dia 1 — Sexta-feira, 11/12/2026
  'justicacega': { slug: 'justica-cega', label: 'Justiça Cega', day: 'dia-1', order: 10 },
  'justica-cega': { slug: 'justica-cega', label: 'Justiça Cega', day: 'dia-1', order: 10 },
  'alexsantanna': { slug: 'alex-santanna', label: "Alex Sant'Anna", day: 'dia-1', order: 11 },
  'alex-santanna': { slug: 'alex-santanna', label: "Alex Sant'Anna", day: 'dia-1', order: 11 },
  'filarmonica': { slug: 'filarmonica-pe-manoel-araujo', label: 'Filarmônica Pe. Manoel Araújo', day: 'dia-1', order: 12 },
  'filarmonica-pe-manoel-araujo': { slug: 'filarmonica-pe-manoel-araujo', label: 'Filarmônica Pe. Manoel Araújo', day: 'dia-1', order: 12 },
  'atracoes-artisticas': { slug: 'atracoes-artisticas', label: 'Pavilhão & Abertura (Dia 1)', day: 'dia-1', order: 15 },
  'pavilhao-criativo': { slug: 'pavilhao-criativo', label: 'Pavilhão Criativo', day: 'dia-1', order: 16 },

  // Dia 2 — Sábado, 12/12/2026
  'angra': { slug: 'angra', label: 'Angra', day: 'dia-2', order: 1 },
  'deadfish': { slug: 'dead-fish', label: 'Dead Fish', day: 'dia-2', order: 2 },
  'dead-fish': { slug: 'dead-fish', label: 'Dead Fish', day: 'dia-2', order: 2 },
  'fatorrh': { slug: 'fator-rh', label: 'Fator RH', day: 'dia-2', order: 3 },
  'fator-rh': { slug: 'fator-rh', label: 'Fator RH', day: 'dia-2', order: 3 },
  'patriciapolayne': { slug: 'patricia-polayne', label: 'Patrícia Polayne', day: 'dia-2', order: 4 },
  'patricia-polayne': { slug: 'patricia-polayne', label: 'Patrícia Polayne', day: 'dia-2', order: 4 },
  'anabertozzo': { slug: 'ana-bertozzo', label: 'Ana Bertozzo', day: 'dia-2', order: 5 },
  'ana-bertozzo': { slug: 'ana-bertozzo', label: 'Ana Bertozzo', day: 'dia-2', order: 5 },
  'aetheria': { slug: 'aetheria', label: 'Aetheria', day: 'dia-2', order: 6 },
  'meprovoka': { slug: 'me-provoka', label: 'Me Provoka', day: 'dia-2', order: 7 },
  'me-provoka': { slug: 'me-provoka', label: 'Me Provoka', day: 'dia-2', order: 7 },
  'me-provoca': { slug: 'me-provoka', label: 'Me Provoka', day: 'dia-2', order: 7 },
  'trupelirica': { slug: 'trupe-lirica', label: 'Trupe Lírica', day: 'dia-2', order: 8 },
  'trupe-lirica': { slug: 'trupe-lirica', label: 'Trupe Lírica', day: 'dia-2', order: 8 },
  'jorgehenrique': { slug: 'palco-jorge-henrique', label: 'Palco Jorge Henrique', day: 'dia-2', order: 9 },
  'palco-jorge-henrique': { slug: 'palco-jorge-henrique', label: 'Palco Jorge Henrique', day: 'dia-2', order: 9 },
  'cortejo': { slug: 'cortejo-tambores', label: 'Cortejo • Tambores do Sertão', day: 'dia-2', order: 13 },
  'praca-e-publico': { slug: 'praca-e-publico', label: 'Praça & Público', day: 'dia-2', order: 14 },
  'publico': { slug: 'praca-e-publico', label: 'Praça & Público', day: 'dia-2', order: 14 },
};

// Pastas de atrações oficiais criadas prontas para receber fotos futuras (com fallback elegante enquanto vazias)
const READY_EMPTY_FOLDERS = [
  ['dia-2', 'aetheria'],
  ['dia-1', 'alex-santanna'],
  ['dia-1', 'filarmonica-pe-manoel-araujo'],
];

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

function humanizeLabel(rawName, slug) {
  const key = slugify(rawName);
  if (BAND_ALIASES[key]) return BAND_ALIASES[key].label;
  if (BAND_ALIASES[slug]) return BAND_ALIASES[slug].label;

  const cleaned = String(rawName || '')
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
  if (!cleaned) return 'Geral';

  const minor = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na']);
  return cleaned
    .split(/\s+/)
    .map((w, i) => {
      const lower = w.toLowerCase();
      if (i > 0 && minor.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function resolveBandMeta(rawFolderName, explicitDay = null) {
  const rawSlug = slugify(rawFolderName);
  const alias = BAND_ALIASES[rawSlug];
  if (alias) {
    return {
      slug: alias.slug,
      label: alias.label,
      day: explicitDay || alias.day,
      order: alias.order,
    };
  }
  return {
    slug: rawSlug,
    label: humanizeLabel(rawFolderName, rawSlug),
    day: explicitDay || 'dia-2',
    order: 50,
  };
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

function parseDateTaken(str) {
  if (!str) return null;
  const s = String(str).trim();
  // DD/MM/YYYY HH:MM:SS or DD/MM/YYYY HH:MM
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const [, d, mo, y, h, mi, se = '0'] = m;
    const dt = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(se));
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  // YYYY-MM-DD HH:MM:SS
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[\sT](\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const [, y, mo, d, h, mi, se = '0'] = m;
    const dt = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(se));
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  return null;
}

function parseWhatsappDate(filename) {
  const m = filename.match(/(\d{4})-(\d{2})-(\d{2})\s+at\s+(\d{2})\.(\d{2})\.(\d{2})/);
  if (!m) return null;
  const [, y, mo, d, h, mi, se] = m;
  const dt = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(se));
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function formatCapturedAt(dateObj) {
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const hh = String(dateObj.getHours()).padStart(2, '0');
  const mi = String(dateObj.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

/**
 * Lê dimensões de arquivo WEBP/JPEG/PNG rapidamente via header binário (fallback) ou PowerShell WIC.
 */
function readWebpDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    return null;
  }
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X' && buf.length >= 30) {
    const w = 1 + buf.readUIntLE(24, 3);
    const h = 1 + buf.readUIntLE(27, 3);
    return { width: w, height: h };
  }
  if (chunk === 'VP8 ' && buf.length >= 30) {
    const w = buf.readUInt16LE(26) & 0x3fff;
    const h = buf.readUInt16LE(28) & 0x3fff;
    return { width: w, height: h };
  }
  if (chunk === 'VP8L' && buf.length >= 25) {
    const bits = buf.readUInt32LE(21);
    const w = (bits & 0x3fff) + 1;
    const h = ((bits >> 14) & 0x3fff) + 1;
    return { width: w, height: h };
  }
  return null;
}

/**
 * Converte em lote (.HEIC, .JPG, .JPEG, .PNG) para JPEG otimizado via Windows WIC (PresentationCore).
 * Aplica rotação EXIF correta, redimensiona mantendo proporção até MAX_DIMENSION e retorna width, height e DateTaken.
 */
function batchConvertViaWic(jobs) {
  if (!jobs.length) return new Map();

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs_galeria_'));
  const inJson = path.join(tmpDir, 'jobs.json');
  const outJson = path.join(tmpDir, 'results.json');
  const psFile = path.join(tmpDir, 'convert.ps1');

  fs.writeFileSync(inJson, JSON.stringify(jobs), 'utf8');

  const psCode = `
param([string]$InJson, [string]$OutJson, [int]$MaxDim, [int]$Quality)
Add-Type -AssemblyName PresentationCore
$jobs = Get-Content -LiteralPath $InJson -Raw -Encoding UTF8 | ConvertFrom-Json
$results = @()
foreach ($job in $jobs) {
  $stream = [System.IO.File]::OpenRead($job.src)
  try {
    $dec = [System.Windows.Media.Imaging.BitmapDecoder]::Create(
      $stream,
      [System.Windows.Media.Imaging.BitmapCreateOptions]::None,
      [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
    )
    $frame = $dec.Frames[0]
    $dateTaken = $null
    try {
      if ($frame.Metadata -and $frame.Metadata.DateTaken) {
        $dateTaken = [string]$frame.Metadata.DateTaken
      }
    } catch {}

    $source = $frame
    try {
      $ori = $frame.Metadata.GetQuery('/app1/ifd/{ushort=274}')
      $angle = 0
      if ($ori -eq 3) { $angle = 180 }
      elseif ($ori -eq 6) { $angle = 90 }
      elseif ($ori -eq 8) { $angle = 270 }
      if ($angle -ne 0) {
        $source = New-Object System.Windows.Media.Imaging.TransformedBitmap($frame, (New-Object System.Windows.Media.RotateTransform($angle)))
      }
    } catch {}

    $pw = $source.PixelWidth
    $ph = $source.PixelHeight
    $maxSide = [Math]::Max($pw, $ph)
    if ($maxSide -gt $MaxDim) {
      $scale = [double]$MaxDim / [double]$maxSide
      $source = New-Object System.Windows.Media.Imaging.TransformedBitmap($source, (New-Object System.Windows.Media.ScaleTransform($scale, $scale)))
    }

    $dstDir = [System.IO.Path]::GetDirectoryName($job.dst)
    if (-not (Test-Path -LiteralPath $dstDir)) {
      New-Item -ItemType Directory -Path $dstDir -Force | Out-Null
    }

    $enc = New-Object System.Windows.Media.Imaging.JpegBitmapEncoder
    $enc.QualityLevel = $Quality
    $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($source))
    $outStream = [System.IO.File]::Create($job.dst)
    try {
      $enc.Save($outStream)
    } finally {
      $outStream.Dispose()
    }

    $results += [PSCustomObject]@{
      src = $job.src
      dst = $job.dst
      width = $source.PixelWidth
      height = $source.PixelHeight
      dateTaken = $dateTaken
      ok = $true
    }
  } catch {
    $results += [PSCustomObject]@{
      src = $job.src
      dst = $job.dst
      width = 0
      height = 0
      dateTaken = $null
      ok = $false
      err = $_.Exception.Message
    }
  } finally {
    $stream.Dispose()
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
        '-File', psFile,
        '-InJson', inJson,
        '-OutJson', outJson,
        '-MaxDim', String(MAX_DIMENSION),
        '-Quality', String(JPEG_QUALITY),
      ],
      { encoding: 'utf8' }
    );

    if (proc.status !== 0) {
      throw new Error(`Falha ao converter imagens via WIC:\n${proc.stderr}\n${proc.stdout}`);
    }

    const rawText = fs.readFileSync(outJson, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(rawText);
    const list = Array.isArray(parsed) ? parsed : [parsed];

    const map = new Map();
    for (const row of list) {
      if (!row.ok) {
        console.warn(`[AVISO] Falha ao processar ${row.src}: ${row.err}`);
        continue;
      }
      map.set(row.src, row);
    }
    return map;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/**
 * Lê dimensões de imagens já existentes em assets/galeria-2026 via WIC quando necessário.
 */
function batchReadDimsViaWic(filePaths) {
  if (!filePaths.length) return new Map();

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs_dims_'));
  const inJson = path.join(tmpDir, 'files.json');
  const outJson = path.join(tmpDir, 'dims.json');
  const psFile = path.join(tmpDir, 'dims.ps1');

  fs.writeFileSync(inJson, JSON.stringify(filePaths), 'utf8');
  fs.writeFileSync(
    psFile,
    `
param([string]$InJson, [string]$OutJson)
Add-Type -AssemblyName PresentationCore
$files = Get-Content -LiteralPath $InJson -Raw -Encoding UTF8 | ConvertFrom-Json
$results = @()
foreach ($f in $files) {
  $s = [System.IO.File]::OpenRead($f)
  try {
    $dec = [System.Windows.Media.Imaging.BitmapDecoder]::Create($s, [System.Windows.Media.Imaging.BitmapCreateOptions]::None, [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad)
    $fr = $dec.Frames[0]
    $results += [PSCustomObject]@{ src = $f; width = $fr.PixelWidth; height = $fr.PixelHeight; ok = $true }
  } catch {
    $results += [PSCustomObject]@{ src = $f; width = 1200; height = 900; ok = $false }
  } finally {
    $s.Dispose()
  }
}
$results | ConvertTo-Json -Depth 2 | Set-Content -LiteralPath $OutJson -Encoding UTF8
`,
    'utf8'
  );

  try {
    const proc = spawnSync(
      'powershell',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psFile, '-InJson', inJson, '-OutJson', outJson],
      { encoding: 'utf8' }
    );
    if (proc.status !== 0) return new Map();
    const raw = fs.readFileSync(outJson, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    const map = new Map();
    for (const r of list) map.set(r.src, { width: r.width, height: r.height });
    return map;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function sync() {
  fs.mkdirSync(DST_ROOT, { recursive: true });

  // 1. Garante pastas prontas (mesmo vazias) para bandas do line-up aguardando seleção de fotos
  for (const [daySlug, bandSlug] of READY_EMPTY_FOLDERS) {
    const dir = path.join(DST_ROOT, daySlug, bandSlug);
    fs.mkdirSync(dir, { recursive: true });
    const gitkeep = path.join(dir, '.gitkeep');
    if (!fs.existsSync(gitkeep)) {
      fs.writeFileSync(gitkeep, '', 'utf8');
    }
  }

  // 2. Copia fotos do Dia 1 que já estavam otimizadas em assets/ao-vivo/foto/
  let copiedDay1 = 0;
  if (fs.existsSync(SRC_DIA1_AOVIVO)) {
    for (const srcFile of walkFiles(SRC_DIA1_AOVIVO)) {
      const ext = path.extname(srcFile).toLowerCase();
      if (!IMAGE_EXTS.has(ext)) continue;
      const rel = path.relative(SRC_DIA1_AOVIVO, srcFile);
      const parts = rel.split(path.sep);
      const folderRaw = parts.length > 1 ? parts[0] : 'atracoes-artisticas';
      const meta = resolveBandMeta(folderRaw, 'dia-1');
      const dstDir = path.join(DST_ROOT, meta.day, meta.slug);
      fs.mkdirSync(dstDir, { recursive: true });
      const dstFile = path.join(dstDir, path.basename(srcFile));
      if (!fs.existsSync(dstFile)) {
        fs.copyFileSync(srcFile, dstFile);
        const stat = fs.statSync(srcFile);
        fs.utimesSync(dstFile, stat.atime, stat.mtime);
        copiedDay1++;
      }
    }
  }

  // 3. Processa e otimiza todas as mídias de `rocksertao_edicaohistorica_2026/` (deduplicando por SHA-256)
  const wicJobs = [];
  let deduplicated = 0;
  let totalSrcBytes = 0;

  if (fs.existsSync(SRC_HISTORICO)) {
    const seenByBand = new Map();
    const rawFiles = walkFiles(SRC_HISTORICO).sort();

    for (const srcFile of rawFiles) {
      const ext = path.extname(srcFile).toLowerCase();
      if (!IMAGE_EXTS.has(ext) && !VIDEO_EXTS.has(ext)) continue;

      const rel = path.relative(SRC_HISTORICO, srcFile);
      const parts = rel.split(path.sep);

      let explicitDay = null;
      let folderRaw = 'praca-e-publico';

      if (parts.length >= 3 && /^dia[-_\s]?[12]$/i.test(parts[0])) {
        explicitDay = slugify(parts[0]);
        folderRaw = parts[1];
      } else if (parts.length >= 2) {
        folderRaw = parts[0];
      }

      const meta = resolveBandMeta(folderRaw, explicitDay);

      // Deduplicação por conteúdo dentro da mesma pasta/atração
      const fileHash = sha256File(srcFile);
      if (!seenByBand.has(meta.slug)) seenByBand.set(meta.slug, new Set());
      if (seenByBand.get(meta.slug).has(fileHash)) {
        deduplicated++;
        continue;
      }
      seenByBand.get(meta.slug).add(fileHash);

      const srcStat = fs.statSync(srcFile);
      totalSrcBytes += srcStat.size;

      const dstDir = path.join(DST_ROOT, meta.day, meta.slug);
      fs.mkdirSync(dstDir, { recursive: true });

      const cleanStem = slugify(path.basename(srcFile, ext).replace(/\.jpg$/i, ''));

      if (VIDEO_EXTS.has(ext)) {
        const dstFile = path.join(dstDir, `${cleanStem}${ext}`);
        if (!fs.existsSync(dstFile) || fs.statSync(dstFile).mtimeMs < srcStat.mtimeMs) {
          fs.copyFileSync(srcFile, dstFile);
        }
        continue;
      }

      if (PASSTHROUGH_IMG_EXTS.has(ext)) {
        const dstFile = path.join(dstDir, `${cleanStem}${ext}`);
        if (!fs.existsSync(dstFile) || fs.statSync(dstFile).mtimeMs < srcStat.mtimeMs) {
          fs.copyFileSync(srcFile, dstFile);
        }
        continue;
      }

      const dstFile = path.join(dstDir, `${cleanStem}.jpg`);
      if (!fs.existsSync(dstFile) || fs.statSync(dstFile).mtimeMs < srcStat.mtimeMs) {
        wicJobs.push({
          src: srcFile,
          dst: dstFile,
          srcName: path.basename(srcFile),
          fallbackMtimeMs: srcStat.mtimeMs,
        });
      }
    }
  }

  const convertedMap = batchConvertViaWic(wicJobs);

  // Ajusta mtime dos arquivos convertidos usando DateTaken / nome WhatsApp para ordenação cronológica precisa
  for (const job of wicJobs) {
    const info = convertedMap.get(job.src);
    if (!info || !fs.existsSync(job.dst)) continue;
    const dt = parseDateTaken(info.dateTaken) || parseWhatsappDate(job.srcName);
    if (dt) {
      fs.utimesSync(job.dst, dt, dt);
    }
  }

  // 4. Varre `assets/galeria-2026/` por completo (100% dinâmico) para gerar manifest.js
  const categoriesMap = new Map();
  const daysCount = { 'dia-1': 0, 'dia-2': 0 };
  const items = [];
  const needDims = [];

  // Registra todos os diretórios de banda (inclusive vazios!)
  for (const dayEntry of fs.readdirSync(DST_ROOT, { withFileTypes: true })) {
    if (!dayEntry.isDirectory() || dayEntry.name.startsWith('.')) continue;

    const topSlug = slugify(dayEntry.name);
    if (DAY_LABELS[topSlug]) {
      const dayDir = path.join(DST_ROOT, dayEntry.name);
      for (const bandEntry of fs.readdirSync(dayDir, { withFileTypes: true })) {
        if (!bandEntry.isDirectory() || bandEntry.name.startsWith('.')) continue;
        const meta = resolveBandMeta(bandEntry.name, topSlug);
        if (!categoriesMap.has(meta.slug)) {
          categoriesMap.set(meta.slug, {
            slug: meta.slug,
            label: meta.label,
            day: meta.day,
            dayLabel: DAY_LABELS[meta.day]?.shortLabel || meta.day,
            order: meta.order,
            count: 0,
          });
        }
      }
    } else {
      // Suporte a pastas soltas direto na raiz de `assets/galeria-2026/<banda>/`
      const meta = resolveBandMeta(dayEntry.name);
      if (!categoriesMap.has(meta.slug)) {
        categoriesMap.set(meta.slug, {
          slug: meta.slug,
          label: meta.label,
          day: meta.day,
          dayLabel: DAY_LABELS[meta.day]?.shortLabel || meta.day,
          order: meta.order,
          count: 0,
        });
      }
    }
  }

  let totalDstBytes = 0;
  const finalFiles = walkFiles(DST_ROOT).sort();

  for (const absFile of finalFiles) {
    if (path.resolve(absFile) === path.resolve(MANIFEST_JS)) continue;
    const ext = path.extname(absFile).toLowerCase();
    const isImg = IMAGE_EXTS.has(ext) && !HEIC_EXTS.has(ext);
    const isVid = VIDEO_EXTS.has(ext);
    if (!isImg && !isVid) continue;

    const relFromDst = path.relative(DST_ROOT, absFile);
    const parts = relFromDst.split(path.sep);

    let explicitDay = null;
    let folderRaw = 'praca-e-publico';
    if (parts.length >= 3 && DAY_LABELS[slugify(parts[0])]) {
      explicitDay = slugify(parts[0]);
      folderRaw = parts[1];
    } else if (parts.length >= 2) {
      folderRaw = parts[0];
    }

    const meta = resolveBandMeta(folderRaw, explicitDay);
    if (!categoriesMap.has(meta.slug)) {
      categoriesMap.set(meta.slug, {
        slug: meta.slug,
        label: meta.label,
        day: meta.day,
        dayLabel: DAY_LABELS[meta.day]?.shortLabel || meta.day,
        order: meta.order,
        count: 0,
      });
    }

    const stat = fs.statSync(absFile);
    totalDstBytes += stat.size;
    const mtimeDate = new Date(stat.mtimeMs);
    const relWeb = path.relative(ROOT, absFile).split(path.sep).join('/');
    const stem = slugify(path.basename(absFile, ext));

    let width = isVid ? 1280 : 1200;
    let height = isVid ? 720 : 900;

    if (ext === '.webp') {
      const d = readWebpDimensions(absFile);
      if (d) {
        width = d.width;
        height = d.height;
      }
    } else if (isImg) {
      needDims.push(absFile);
    }

    const item = {
      id: `${meta.slug}-${stem}`,
      type: isVid ? 'video' : 'image',
      src: relWeb,
      day: meta.day,
      dayLabel: DAY_LABELS[meta.day]?.shortLabel || meta.day,
      category: meta.slug,
      categoryLabel: meta.label,
      title: `${meta.label} — Rock Sertão 25 Anos`,
      width,
      height,
      timestamp: Math.floor(stat.mtimeMs / 1000),
      capturedAt: formatCapturedAt(mtimeDate),
      _absFile: absFile,
    };

    items.push(item);
    categoriesMap.get(meta.slug).count++;
    if (daysCount[meta.day] !== undefined) daysCount[meta.day]++;
  }

  // Preenche dimensões reais de todos os JPEGs/PNGs em lote
  const dimsMap = batchReadDimsViaWic(needDims);
  for (const item of items) {
    if (dimsMap.has(item._absFile)) {
      const d = dimsMap.get(item._absFile);
      item.width = d.width;
      item.height = d.height;
    }
    delete item._absFile;
  }

  // Ordenação editorial: agrupa por ordem de categoria / timestamp dentro de cada banda
  items.sort((a, b) => {
    const orderA = categoriesMap.get(a.category)?.order ?? 50;
    const orderB = categoriesMap.get(b.category)?.order ?? 50;
    if (orderA !== orderB) return orderA - orderB;
    if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
    return a.id.localeCompare(b.id);
  });

  // Categorias ordenadas: primeiro as com fotos (por ordem editorial), depois as vazias (aguardando fotos)
  const categories = Array.from(categoriesMap.values())
    .sort((a, b) => {
      const aEmpty = a.count > 0 ? 0 : 1;
      const bEmpty = b.count > 0 ? 0 : 1;
      if (aEmpty !== bEmpty) return aEmpty - bEmpty;
      if (a.order !== b.order) return a.order - b.order;
      return a.label.localeCompare(b.label, 'pt-BR');
    })
    .map(({ order, ...rest }) => rest);

  const days = Object.values(DAY_LABELS)
    .sort((a, b) => a.order - b.order)
    .map((d) => ({
      slug: d.slug,
      label: d.label,
      shortLabel: d.shortLabel,
      count: daysCount[d.slug] || 0,
    }));

  const manifest = {
    source: 'static-manifest',
    updatedAt: new Date().toISOString(),
    total: items.length,
    days,
    categories,
    items,
  };

  const payload =
    '/* Gerado automaticamente por scripts/sync-galeria.mjs — não editar manualmente */\n' +
    'window.ROCK_SERTAO_GALERIA_MANIFEST = ' +
    JSON.stringify(manifest, null, 2) +
    ';\n';

  fs.writeFileSync(MANIFEST_JS, payload, 'utf8');

  console.log(`Sync concluído: ${items.length} mídias (${convertedMap.size} convertidas, ${copiedDay1} copiadas do Dia 1, ${deduplicated} duplicatas ignoradas)`);
  console.log(`Dias: ${days.map((d) => `${d.shortLabel} (${d.count})`).join(' | ')}`);
  console.log(`Pastas/Atrações (${categories.length}): ${categories.map((c) => `${c.label} (${c.count})`).join(', ')}`);
  if (totalSrcBytes > 0) {
    console.log(`Mídias novas: ${(totalSrcBytes / 1024 / 1024).toFixed(2)} MB bruto -> ${(totalDstBytes / 1024 / 1024).toFixed(2)} MB total web`);
  }
  console.log(`Manifesto JS salvo em: ${MANIFEST_JS}`);
}

sync();
