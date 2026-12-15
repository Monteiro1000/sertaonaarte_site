#!/usr/bin/env node
/**
 * Aplicador Automático de Moldura / Marca d'Água — Rock Sertão 25 Anos
 *
 * Processa todas as fotos de `fotos_publico/` (.jpg, .jpeg, .png, .webp, .heic, .heif, .cr2)
 * usando Windows Imaging Component (WIC) + WPF DrawingVisual em alta qualidade:
 * - Nunca sobrescreve as originais: salva em `fotos_publico_com_marca/` mantendo as subpastas (sexta, sábado).
 * - Corrige orientação EXIF automaticamente antes da composição.
 * - Extrai da moldura oficial `marcadagua/1797030156649.png`:
 *     1) Logo "Rock Sertão 25 Anos + Coruja Guitarrista" -> canto superior esquerdo (margem 3%, proporção adaptativa).
 *     2) Faixa oficial PNAB/patrocinadores -> base em 100% da largura (sem distorcer logos em fotos horizontais).
 * - Exporta em JPEG otimizado com qualidade 92, pronto para upload no Google Drive.
 *
 * Uso:
 *   node scripts/aplicar-marca-dagua.mjs           (processa todo o lote)
 *   node scripts/aplicar-marca-dagua.mjs --sample  (gera apenas 4 amostras para conferência visual)
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const RAW_SRC_BASE = path.join(ROOT, 'fotos_publico');
const DST_BASE = path.join(ROOT, 'fotos_publico_com_marca');
const WATERMARK_FILE = path.join(ROOT, 'marcadagua', '1797030156649.png');

const SUPPORTED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.cr2']);
const JPEG_QUALITY = 92;
const IS_SAMPLE_MODE = process.argv.includes('--sample');

function resolveSourceRoot() {
  if (!fs.existsSync(RAW_SRC_BASE)) {
    throw new Error(`Pasta de origem não encontrada: ${RAW_SRC_BASE}`);
  }
  const entries = fs.readdirSync(RAW_SRC_BASE, { withFileTypes: true }).filter((e) => !e.name.startsWith('.'));
  if (entries.length === 1 && entries[0].isDirectory() && entries[0].name.toLowerCase() === 'fotos_publico') {
    return path.join(RAW_SRC_BASE, entries[0].name);
  }
  return RAW_SRC_BASE;
}

function walkImages(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkImages(full));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (SUPPORTED_EXTS.has(ext)) {
        out.push(full);
      }
    }
  }
  return out.sort();
}

function pickSampleSubset(files) {
  const chosen = [];
  const byExt = {
    heic: files.find((f) => path.extname(f).toLowerCase() === '.heic'),
    cr2Portrait: files.find((f) => path.basename(f).toUpperCase() === 'IMG_2191.CR2') || files.find((f) => path.extname(f).toLowerCase() === '.cr2'),
    cr2Landscape: files.find((f) => path.basename(f).toUpperCase() === 'IMG_2193.CR2'),
    jpgLandscape: files.find((f) => path.extname(f).toLowerCase() === '.jpg'),
  };
  for (const item of Object.values(byExt)) {
    if (item && !chosen.includes(item)) chosen.push(item);
  }
  return chosen;
}

function main() {
  if (!fs.existsSync(WATERMARK_FILE)) {
    throw new Error(`Arquivo de marca d'água não encontrado: ${WATERMARK_FILE}`);
  }

  const srcRoot = resolveSourceRoot();
  const allFiles = walkImages(srcRoot);
  const targetFiles = IS_SAMPLE_MODE ? pickSampleSubset(allFiles) : allFiles;
  const outBase = IS_SAMPLE_MODE ? path.join(ROOT, '.tmp_watermark_sample') : DST_BASE;

  if (!targetFiles.length) {
    console.log('Nenhuma imagem suportada encontrada em', srcRoot);
    return;
  }

  console.log(`Origem: ${srcRoot}`);
  console.log(`Destino: ${outBase}`);
  console.log(`Marca d'água: ${path.relative(ROOT, WATERMARK_FILE)}`);
  console.log(`Modo: ${IS_SAMPLE_MODE ? 'AMOSTRA (4 fotos)' : `LOTE COMPLETO (${targetFiles.length} fotos)`}`);

  const jobs = targetFiles.map((src) => {
    const rel = path.relative(srcRoot, src);
    const relDir = path.dirname(rel);
    const stem = path.basename(src, path.extname(src));
    const dst = path.join(outBase, relDir, `${stem}.jpg`);
    return { src, dst, rel };
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs_wm_'));
  const inJson = path.join(tmpDir, 'jobs.json');
  const outJson = path.join(tmpDir, 'results.json');
  const psScript = path.join(tmpDir, 'apply_watermark.ps1');

  fs.writeFileSync(inJson, JSON.stringify(jobs), 'utf8');

  const psCode = `
param(
  [string]$InJson,
  [string]$OutJson,
  [string]$WatermarkPath,
  [int]$Quality
)

Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase

# Carrega a moldura oficial (1530 x 2720) e extrai os 2 blocos adaptativos (sem distorção)
$wmStream = [System.IO.File]::OpenRead($WatermarkPath)
try {
  $wmDec = [System.Windows.Media.Imaging.BitmapDecoder]::Create(
    $wmStream,
    [System.Windows.Media.Imaging.BitmapCreateOptions]::PreservePixelFormat,
    [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
  )
  $wmFrame = $wmDec.Frames[0]
  $wmFrame.Freeze()
} finally {
  $wmStream.Dispose()
}

# Recortes exatos validados no canal alpha de 1797030156649.png:
# - Topo: Logo Rock Sertão 25 Anos + Coruja Guitarrista (x=50..772, y=112..500)
# - Base: Faixa PNAB / Patrocinadores completa (x=0..1530, y=2454..2720)
# - Asas esquerda/direita da faixa (para estender a borda rasgada em fotos horizontais sem distorcer os logos)
$logoCrop = New-Object System.Windows.Media.Imaging.CroppedBitmap($wmFrame, (New-Object System.Windows.Int32Rect(50, 112, 722, 388)))
$logoCrop.Freeze()

$stripCrop = New-Object System.Windows.Media.Imaging.CroppedBitmap($wmFrame, (New-Object System.Windows.Int32Rect(0, 2454, 1530, 266)))
$stripCrop.Freeze()

# Brush preto suave com topo esfumado para estender a base da faixa PNAB em fotos horizontais sem distorcer textura
$barBrush = New-Object System.Windows.Media.LinearGradientBrush
$barBrush.StartPoint = New-Object System.Windows.Point(0, 0)
$barBrush.EndPoint = New-Object System.Windows.Point(0, 1)
$barBrush.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.Color]::FromArgb(0, 5, 5, 5), 0.0)))
$barBrush.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.Color]::FromArgb(245, 5, 5, 5), 0.06)))
$barBrush.GradientStops.Add((New-Object System.Windows.Media.GradientStop([System.Windows.Media.Color]::FromArgb(255, 5, 5, 5), 1.0)))
$barBrush.Freeze()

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

    # 1. Correção automática de orientação EXIF (suporta JPG, HEIC e CR2)
    $ori = 1
    try {
      $q = $frame.Metadata.GetQuery('System.Photo.Orientation')
      if ($q) { $ori = [int]$q }
    } catch {
      try {
        $q = $frame.Metadata.GetQuery('/app1/ifd/{ushort=274}')
        if ($q) { $ori = [int]$q }
      } catch {
        try {
          $q = $frame.Metadata.GetQuery('/ifd/{ushort=274}')
          if ($q) { $ori = [int]$q }
        } catch {}
      }
    }

    $source = $frame
    $angle = 0
    $flipX = $false
    switch ($ori) {
      2 { $flipX = $true }
      3 { $angle = 180 }
      4 { $angle = 180; $flipX = $true }
      5 { $angle = 90; $flipX = $true }
      6 { $angle = 90 }
      7 { $angle = 270; $flipX = $true }
      8 { $angle = 270 }
    }
    if ($angle -ne 0 -or $flipX) {
      $tg = New-Object System.Windows.Media.TransformGroup
      if ($flipX) { $tg.Children.Add((New-Object System.Windows.Media.ScaleTransform(-1, 1))) }
      if ($angle -ne 0) { $tg.Children.Add((New-Object System.Windows.Media.RotateTransform($angle))) }
      $source = New-Object System.Windows.Media.Imaging.TransformedBitmap($frame, $tg)
    }
    $source.Freeze()

    $pw = [int]$source.PixelWidth
    $ph = [int]$source.PixelHeight
    $isPortrait = $ph -ge $pw

    # 2. Composição em alta qualidade (WPF DrawingVisual)
    $dv = New-Object System.Windows.Media.DrawingVisual
    [System.Windows.Media.RenderOptions]::SetBitmapScalingMode($dv, [System.Windows.Media.BitmapScalingMode]::HighQuality)
    $dc = $dv.RenderOpen()

    # Foto base em 100% da resolução original
    $dc.DrawImage($source, (New-Object System.Windows.Rect(0, 0, $pw, $ph)))

    # 2a. Faixa oficial PNAB na base (100% largura em verticais; altura controlada + asas rasgadas em horizontais)
    $stripAspect = 1530.0 / 266.0
    if ($isPortrait) {
      $stripW = [double]$pw
      $stripH = $stripW / $stripAspect
      $stripY = $ph - $stripH
      $dc.PushOpacity(0.92)
      $dc.DrawImage($stripCrop, (New-Object System.Windows.Rect(0, $stripY, $stripW, $stripH)))
      $dc.Pop()
    } else {
      $stripH = [Math]::Min($pw / $stripAspect, $ph * 0.138)
      $centerW = $stripH * $stripAspect
      $stripY = $ph - $stripH
      $leftX = ($pw - $centerW) / 2.0
      $rightX = $leftX + $centerW

      $dc.PushOpacity(0.94)
      if ($leftX -gt 0.5) {
        $dc.DrawRectangle($barBrush, $null, (New-Object System.Windows.Rect(0, $stripY, $pw, $stripH)))
      }
      $dc.DrawImage($stripCrop, (New-Object System.Windows.Rect($leftX, $stripY, $centerW, $stripH)))
      $dc.Pop()
    }

    # 2b. Logo "Rock Sertão 25 Anos + Coruja" no canto superior esquerdo (margem 3%, opacidade 86%)
    $logoAspect = 722.0 / 388.0
    $margin = [Math]::Round([Math]::Min($pw, $ph) * 0.03)
    if ($isPortrait) {
      $logoW = [double]$pw * 0.34
    } else {
      $logoW = [double]$pw * 0.21
    }
    $logoH = $logoW / $logoAspect

    $dc.PushOpacity(0.86)
    $dc.DrawImage($logoCrop, (New-Object System.Windows.Rect($margin, $margin, $logoW, $logoH)))
    $dc.Pop()

    $dc.Close()

    $rtb = New-Object System.Windows.Media.Imaging.RenderTargetBitmap($pw, $ph, 96, 96, [System.Windows.Media.PixelFormats]::Pbgra32)
    $rtb.Render($dv)
    $rtb.Freeze()

    $dstDir = [System.IO.Path]::GetDirectoryName($job.dst)
    if (-not (Test-Path -LiteralPath $dstDir)) {
      New-Item -ItemType Directory -Path $dstDir -Force | Out-Null
    }

    $enc = New-Object System.Windows.Media.Imaging.JpegBitmapEncoder
    $enc.QualityLevel = $Quality
    $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($rtb))

    $outStream = [System.IO.File]::Create($job.dst)
    try {
      $enc.Save($outStream)
    } finally {
      $outStream.Dispose()
    }

    $outSize = (Get-Item -LiteralPath $job.dst).Length
    $results += [PSCustomObject]@{
      rel = $job.rel
      dst = $job.dst
      width = $pw
      height = $ph
      orientation = $ori
      bytes = $outSize
      ok = $true
      err = $null
    }

    if (($idx % 10) -eq 0 -or $idx -eq $total) {
      Write-Host ("[{0}/{1}] Processado: {2} ({3}x{4})" -f $idx, $total, $job.rel, $pw, $ph)
      [System.GC]::Collect()
      [System.GC]::WaitForPendingFinalizers()
    }
  } catch {
    Write-Host ("[ERRO {0}/{1}] {2}: {3}" -f $idx, $total, $job.rel, $_.Exception.Message)
    $results += [PSCustomObject]@{
      rel = $job.rel
      dst = $job.dst
      width = 0
      height = 0
      orientation = 0
      bytes = 0
      ok = $false
      err = $_.Exception.Message
    }
  } finally {
    if ($stream) { $stream.Dispose() }
  }
}

$results | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $OutJson -Encoding UTF8
`;

  fs.writeFileSync(psScript, psCode, 'utf8');

  try {
    const proc = spawnSync(
      'powershell',
      [
        '-NoProfile',
        '-ExecutionPolicy', 'Bypass',
        '-STA',
        '-File', psScript,
        '-InJson', inJson,
        '-OutJson', outJson,
        '-WatermarkPath', WATERMARK_FILE,
        '-Quality', String(JPEG_QUALITY),
      ],
      { stdio: 'inherit' }
    );

    if (proc.status !== 0) {
      throw new Error(`PowerShell retornou código ${proc.status}`);
    }

    const raw = fs.readFileSync(outJson, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [parsed];

    const okList = list.filter((r) => r.ok);
    const errList = list.filter((r) => !r.ok);
    const totalMB = okList.reduce((acc, r) => acc + (r.bytes || 0), 0) / 1024 / 1024;

    console.log('\n=== RESUMO FINAL ===');
    console.log(`Processadas com sucesso: ${okList.length} / ${list.length}`);
    console.log(`Erros: ${errList.length}`);
    console.log(`Tamanho total gerado: ${totalMB.toFixed(2)} MB`);
    if (errList.length) {
      console.log('Arquivos com erro:');
      for (const e of errList) console.log(` - ${e.rel}: ${e.err}`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
