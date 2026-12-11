#!/usr/bin/env python3
"""
Sincronizador e otimizador automático de mídias da cobertura AO VIVO do Rock Sertão.

Lê recursivamente `DESIGNER EM PRODUÇÃO/rocksertaoaovivo/` (fotos e vídeos,
incluindo .HEIC de iPhone via decodificador nativo WIC do Windows), converte
imagens para .webp leve (max 1280px, q=80) em `assets/ao-vivo/` mantendo a
hierarquia de pastas de categoria, copia vídeos e gera automaticamente
`assets/ao-vivo/manifest.js` (fallback estático sem bloqueio do .htaccess).

Uso:
    npm run sync:aovivo
    (ou: uv run --with pillow python scripts/sync-ao-vivo.py)
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import tempfile
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC_ROOT = ROOT / "DESIGNER EM PRODUÇÃO" / "rocksertaoaovivo"
DST_ROOT = ROOT / "assets" / "ao-vivo"
MANIFEST_JS = DST_ROOT / "manifest.js"

HEIC_EXTS = {".heic", ".heif"}
IMAGE_EXTS = HEIC_EXTS | {".jpg", ".jpeg", ".png", ".webp", ".avif"}
VIDEO_EXTS = {".mp4", ".webm", ".mov", ".m4v"}
MAX_WIDTH = 1280
WEBP_QUALITY = 80

LABEL_OVERRIDES = {
    "atracoes-artisticas": "Atrações Artísticas",
    "atracoes_artisticas": "Atrações Artísticas",
    "palco-principal": "Palco Principal",
    "palco-veio": "Palco Véio",
    "pavilhao-criativo": "Pavilhão Criativo",
    "publico": "Público",
    "bastidores": "Bastidores",
    "cortejo": "Cortejo",
    "foto": "Fotos",
    "fotos": "Fotos",
    "video": "Vídeos",
    "videos": "Vídeos",
}


def slugify(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text)
    ascii_text = norm.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", ascii_text.strip().lower()).strip("-")
    return slug or "geral"


def humanize_label(raw_name: str, slug: str) -> str:
    if slug in LABEL_OVERRIDES:
        return LABEL_OVERRIDES[slug]
    cleaned = re.sub(r"[_-]+", " ", raw_name).strip()
    if not cleaned:
        return "Geral"
    words = cleaned.split()
    minor = {"de", "da", "do", "das", "dos", "e", "em", "no", "na"}
    formatted = [
        w.lower() if (i > 0 and w.lower() in minor) else w.capitalize()
        for i, w in enumerate(words)
    ]
    return " ".join(formatted)


def extract_capture_timestamp(img: Image.Image, fallback_mtime: float) -> float:
    try:
        exif = img.getexif()
        for tag in (36867, 36868, 306):
            val = exif.get(tag)
            if isinstance(val, str):
                dt = datetime.strptime(val.strip()[:19], "%Y:%m:%d %H:%M:%S")
                return dt.timestamp()
    except Exception:
        pass
    return fallback_mtime


def batch_decode_heic_via_wic(heic_files: list[Path], tmp_dir: Path) -> dict[Path, tuple[Path, float | None]]:
    """Decodifica todos os .HEIC/.HEIF em lote via WIC nativo do Windows (PresentationCore)."""
    if not heic_files:
        return {}

    manifest_in = tmp_dir / "heic_jobs.json"
    manifest_out = tmp_dir / "heic_results.json"
    ps_script = tmp_dir / "decode_heic.ps1"

    jobs = []
    for idx, f in enumerate(heic_files):
        out_jpg = tmp_dir / f"heic_{idx}.jpg"
        jobs.append({"src": str(f), "dst": str(out_jpg)})
    manifest_in.write_text(json.dumps(jobs, ensure_ascii=False), encoding="utf-8")

    ps_code = r"""
param([string]$InJson, [string]$OutJson)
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

    # Aplica rotação EXIF se presente (tags 3, 6, 8)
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

    $enc = New-Object System.Windows.Media.Imaging.JpegBitmapEncoder
    $enc.QualityLevel = 92
    $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($source))
    $outStream = [System.IO.File]::Create($job.dst)
    try {
      $enc.Save($outStream)
    } finally {
      $outStream.Dispose()
    }
    $results += [PSCustomObject]@{ src = $job.src; dst = $job.dst; dateTaken = $dateTaken; ok = $true }
  } catch {
    $results += [PSCustomObject]@{ src = $job.src; dst = $job.dst; dateTaken = $null; ok = $false; err = $_.Exception.Message }
  } finally {
    $stream.Dispose()
  }
}
$results | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $OutJson -Encoding UTF8
"""
    ps_script.write_text(ps_code, encoding="utf-8")

    proc = subprocess.run(
        [
            "powershell",
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
            str(ps_script),
            "-InJson",
            str(manifest_in),
            "-OutJson",
            str(manifest_out),
        ],
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"Falha ao decodificar HEIC via WIC:\n{proc.stderr}\n{proc.stdout}")

    raw_results = json.loads(manifest_out.read_text(encoding="utf-8-sig"))
    if isinstance(raw_results, dict):
        raw_results = [raw_results]

    decoded: dict[Path, tuple[Path, float | None]] = {}
    for row in raw_results:
        if not row.get("ok"):
            print(f"[AVISO] Falha ao decodificar {row.get('src')}: {row.get('err')}")
            continue
        parsed_ts = None
        dt_str = row.get("dateTaken")
        if dt_str:
            for fmt in ("%d/%m/%Y %H:%M:%S", "%d/%m/%Y %H:%M", "%Y-%m-%d %H:%M:%S", "%m/%d/%Y %I:%M:%S %p"):
                try:
                    parsed_ts = datetime.strptime(dt_str.strip(), fmt).timestamp()
                    break
                except ValueError:
                    continue
        decoded[Path(row["src"])] = (Path(row["dst"]), parsed_ts)
    return decoded


def category_from_rel_parts(parts: tuple[str, ...]) -> tuple[str, str, str]:
    if len(parts) >= 3 and parts[0].lower() in ("foto", "fotos", "video", "videos"):
        group = "video" if parts[0].lower().startswith("video") else "foto"
        raw_cat = parts[1]
        cat_slug = slugify(raw_cat)
        return group, cat_slug, humanize_label(raw_cat, cat_slug)
    if len(parts) >= 2:
        raw_cat = parts[0]
        group = "video" if raw_cat.lower().startswith("video") else "foto"
        cat_slug = slugify(raw_cat)
        if cat_slug == "foto":
            cat_slug = "fotos"
        elif cat_slug == "video":
            cat_slug = "videos"
        return group, cat_slug, humanize_label(raw_cat, cat_slug)
    return "foto", "geral", "Geral"


def sync() -> None:
    if not SRC_ROOT.exists():
        raise FileNotFoundError(f"Pasta de origem não encontrada: {SRC_ROOT}")

    DST_ROOT.mkdir(parents=True, exist_ok=True)
    categories: dict[str, dict] = {}
    items: list[dict] = []
    converted = 0
    skipped = 0
    total_src_bytes = 0
    total_dst_bytes = 0

    # 1. Registrar diretórios (incluindo pastas vazias como `video/`)
    for dirpath, dirnames, filenames in os.walk(SRC_ROOT):
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]
        rel_dir = Path(dirpath).relative_to(SRC_ROOT)
        parts = rel_dir.parts
        if not parts:
            continue

        if len(parts) == 1 and parts[0].lower() in ("foto", "fotos", "video", "videos") and dirnames and not filenames:
            continue

        group, cat_slug, cat_label = category_from_rel_parts(parts + ("_",))
        if group == "video" and cat_slug == "videos":
            (DST_ROOT / "video").mkdir(parents=True, exist_ok=True)
        elif group == "foto" and cat_slug == "fotos":
            (DST_ROOT / "foto").mkdir(parents=True, exist_ok=True)
        else:
            (DST_ROOT / group / cat_slug).mkdir(parents=True, exist_ok=True)

        categories.setdefault(
            cat_slug,
            {
                "slug": cat_slug,
                "label": cat_label,
                "kind": group,
                "count": 0,
            },
        )

    # 2. Coletar arquivos que precisam de conversão
    media_files = [
        f for f in sorted(SRC_ROOT.rglob("*"))
        if f.is_file() and not f.name.startswith(".")
        and (f.suffix.lower() in IMAGE_EXTS or f.suffix.lower() in VIDEO_EXTS)
    ]

    heic_to_decode: list[Path] = []
    for src_file in media_files:
        if src_file.suffix.lower() in HEIC_EXTS:
            rel = src_file.relative_to(SRC_ROOT)
            group, cat_slug, _ = category_from_rel_parts(rel.parts)
            dst_dir = (DST_ROOT / "foto") if (group == "foto" and cat_slug == "fotos") else (DST_ROOT / group / cat_slug)
            dst_file = dst_dir / f"{slugify(src_file.stem)}.webp"
            if not dst_file.exists() or dst_file.stat().st_mtime < src_file.stat().st_mtime:
                heic_to_decode.append(src_file)

    with tempfile.TemporaryDirectory(prefix="rs_heic_") as tmp:
        heic_decoded = batch_decode_heic_via_wic(heic_to_decode, Path(tmp))

        for src_file in media_files:
            ext = src_file.suffix.lower()
            is_img = ext in IMAGE_EXTS
            rel = src_file.relative_to(SRC_ROOT)
            group, cat_slug, cat_label = category_from_rel_parts(rel.parts)

            categories.setdefault(
                cat_slug,
                {
                    "slug": cat_slug,
                    "label": cat_label,
                    "kind": group,
                    "count": 0,
                },
            )

            if group == "video" and cat_slug == "videos":
                dst_dir = DST_ROOT / "video"
            elif group == "foto" and cat_slug == "fotos":
                dst_dir = DST_ROOT / "foto"
            else:
                dst_dir = DST_ROOT / group / cat_slug
            dst_dir.mkdir(parents=True, exist_ok=True)

            stem_slug = slugify(src_file.stem)
            src_stat = src_file.stat()
            total_src_bytes += src_stat.st_size

            if is_img:
                dst_file = dst_dir / f"{stem_slug}.webp"
                needs_convert = (
                    not dst_file.exists()
                    or dst_file.stat().st_mtime < src_stat.st_mtime
                )

                if needs_convert:
                    if ext in HEIC_EXTS:
                        if src_file not in heic_decoded:
                            continue
                        read_path, wic_ts = heic_decoded[src_file]
                        with Image.open(read_path) as im:
                            ts = wic_ts or extract_capture_timestamp(im, src_stat.st_mtime)
                            im_t = ImageOps.exif_transpose(im)
                            if im_t.mode not in ("RGB", "RGBA"):
                                im_t = im_t.convert("RGB")
                            w, h = im_t.size
                            if w > MAX_WIDTH:
                                new_h = round(h * (MAX_WIDTH / w))
                                im_t = im_t.resize((MAX_WIDTH, new_h), Image.Resampling.LANCZOS)
                            im_t.save(dst_file, format="WEBP", quality=WEBP_QUALITY, method=6)
                            fw, fh = im_t.size
                    else:
                        with Image.open(src_file) as im:
                            ts = extract_capture_timestamp(im, src_stat.st_mtime)
                            im_t = ImageOps.exif_transpose(im)
                            if im_t.mode not in ("RGB", "RGBA"):
                                im_t = im_t.convert("RGB")
                            w, h = im_t.size
                            if w > MAX_WIDTH:
                                new_h = round(h * (MAX_WIDTH / w))
                                im_t = im_t.resize((MAX_WIDTH, new_h), Image.Resampling.LANCZOS)
                            im_t.save(dst_file, format="WEBP", quality=WEBP_QUALITY, method=6)
                            fw, fh = im_t.size

                    os.utime(dst_file, (ts, ts))
                    converted += 1
                else:
                    ts = dst_file.stat().st_mtime
                    with Image.open(dst_file) as existing:
                        fw, fh = existing.size
                    skipped += 1

                total_dst_bytes += dst_file.stat().st_size
                rel_web = dst_file.relative_to(ROOT).as_posix()
                items.append(
                    {
                        "id": f"{cat_slug}-{stem_slug}",
                        "type": "image",
                        "src": rel_web,
                        "category": cat_slug,
                        "categoryLabel": cat_label,
                        "title": f"{cat_label} — Rock Sertão 25 Anos",
                        "width": fw,
                        "height": fh,
                        "timestamp": int(ts),
                        "capturedAt": datetime.fromtimestamp(ts).strftime("%d/%m %H:%M"),
                    }
                )
                categories[cat_slug]["count"] += 1
            else:
                dst_file = dst_dir / f"{stem_slug}{ext}"
                if not dst_file.exists() or dst_file.stat().st_mtime < src_stat.st_mtime:
                    shutil.copy2(src_file, dst_file)
                    converted += 1
                else:
                    skipped += 1
                total_dst_bytes += dst_file.stat().st_size
                rel_web = dst_file.relative_to(ROOT).as_posix()
                ts = src_stat.st_mtime
                items.append(
                    {
                        "id": f"{cat_slug}-{stem_slug}",
                        "type": "video",
                        "src": rel_web,
                        "category": cat_slug,
                        "categoryLabel": cat_label,
                        "title": f"{cat_label} — Vídeo ao vivo",
                        "width": 1280,
                        "height": 720,
                        "timestamp": int(ts),
                        "capturedAt": datetime.fromtimestamp(ts).strftime("%d/%m %H:%M"),
                    }
                )
                categories[cat_slug]["count"] += 1

    items.sort(key=lambda x: (x["timestamp"], x["id"]), reverse=True)
    cat_list = sorted(
        categories.values(),
        key=lambda c: (0 if c["count"] > 0 else 1, c["label"].lower()),
    )

    manifest = {
        "source": "static-manifest",
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "total": len(items),
        "categories": cat_list,
        "items": items,
    }

    js_payload = (
        "/* Gerado automaticamente por scripts/sync-ao-vivo.py — não editar manualmente */\n"
        "window.ROCK_SERTAO_AO_VIVO_MANIFEST = "
        + json.dumps(manifest, ensure_ascii=False, indent=2)
        + ";\n"
    )
    MANIFEST_JS.write_text(js_payload, encoding="utf-8")

    ratio = (1 - total_dst_bytes / total_src_bytes) * 100 if total_src_bytes else 0
    print(f"Sync concluído: {len(items)} mídias ({converted} processadas, {skipped} em cache)")
    print(f"Categorias ({len(cat_list)}): " + ", ".join(f"{c['label']} ({c['count']})" for c in cat_list))
    print(f"Tamanho: {total_src_bytes/1024/1024:.2f} MB -> {total_dst_bytes/1024/1024:.2f} MB (economia {ratio:.1f}%)")
    print(f"Manifesto JS salvo em: {MANIFEST_JS}")


if __name__ == "__main__":
    sync()
