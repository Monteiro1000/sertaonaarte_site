<?php
/**
 * API Dinâmica da Galeria Oficial do Público — Rock Sertão 25 Anos
 *
 * Varre automaticamente `assets/galeria-publico/` (ignorando `_thumbs/` como categoria),
 * gera filtros automáticos a partir das subpastas (ex: sexta, sabado ou qualquer nova pasta)
 * e associa cada foto à sua miniatura otimizada em `_thumbs/` quando existir.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=120');

$mediaRoot = realpath(__DIR__ . '/../assets/galeria-publico');
if ($mediaRoot === false || !is_dir($mediaRoot)) {
    echo json_encode([
        'source' => 'publico-php',
        'updatedAt' => gmdate('c'),
        'total' => 0,
        'categories' => [],
        'items' => [],
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$imageExts = ['jpg', 'jpeg', 'png', 'webp', 'avif'];

$folderMeta = [
    'sexta' => ['slug' => 'sexta', 'label' => 'Sexta-feira • 11/12', 'shortLabel' => 'Sexta-feira', 'order' => 1],
    'sexta-feira' => ['slug' => 'sexta', 'label' => 'Sexta-feira • 11/12', 'shortLabel' => 'Sexta-feira', 'order' => 1],
    'sabado' => ['slug' => 'sabado', 'label' => 'Sábado • 12/12', 'shortLabel' => 'Sábado', 'order' => 2],
    'dia-1' => ['slug' => 'dia-1', 'label' => 'Dia 1 • Sexta (11/12)', 'shortLabel' => 'Dia 1', 'order' => 1],
    'dia-2' => ['slug' => 'dia-2', 'label' => 'Dia 2 • Sábado (12/12)', 'shortLabel' => 'Dia 2', 'order' => 2],
];

function rsp_slugify(string $text): string {
    $map = [
        'á'=>'a','à'=>'a','ã'=>'a','â'=>'a','ä'=>'a','Á'=>'a','À'=>'a','Ã'=>'a','Â'=>'a',
        'é'=>'e','è'=>'e','ê'=>'e','É'=>'e','È'=>'e','Ê'=>'e',
        'í'=>'i','ì'=>'i','î'=>'i','Í'=>'i','Ì'=>'i','Î'=>'i',
        'ó'=>'o','ò'=>'o','õ'=>'o','ô'=>'o','Ó'=>'o','Ò'=>'o','Õ'=>'o','Ô'=>'o',
        'ú'=>'u','ù'=>'u','û'=>'u','Ú'=>'u','Ù'=>'u','Û'=>'u',
        'ç'=>'c','Ç'=>'c'
    ];
    $ascii = strtr($text, $map);
    $slug = strtolower(trim((string) preg_replace('/[^a-zA-Z0-9]+/', '-', $ascii), '-'));
    return $slug !== '' ? $slug : 'geral';
}

function rsp_resolve_folder(string $raw, array $metaMap): array {
    $slug = rsp_slugify($raw);
    if (isset($metaMap[$slug])) {
        return $metaMap[$slug];
    }
    $clean = trim((string) preg_replace('/[_-]+/', ' ', $raw));
    $label = $clean !== ''
        ? (function_exists('mb_convert_case') ? mb_convert_case($clean, MB_CASE_TITLE, 'UTF-8') : ucfirst($clean))
        : 'Geral';
    return ['slug' => $slug, 'label' => $label, 'shortLabel' => $label, 'order' => 50];
}

$categories = [];
$items = [];

$iterator = new RecursiveIteratorIterator(
    new RecursiveDirectoryIterator($mediaRoot, FilesystemIterator::SKIP_DOTS),
    RecursiveIteratorIterator::SELF_FIRST
);

foreach ($iterator as $fileInfo) {
    /** @var SplFileInfo $fileInfo */
    $name = $fileInfo->getFilename();
    if ($name === '' || $name[0] === '.' || $name === 'manifest.js') {
        continue;
    }

    $realPath = $fileInfo->getRealPath();
    if ($realPath === false || strpos($realPath, $mediaRoot) !== 0) {
        continue;
    }

    $relFromMedia = str_replace('\\', '/', substr($realPath, strlen($mediaRoot) + 1));
    $parts = explode('/', $relFromMedia);

    // Ignora diretório interno de miniaturas
    if ($parts[0] === '_thumbs') {
        continue;
    }

    if ($fileInfo->isDir()) {
        $meta = rsp_resolve_folder($parts[0], $folderMeta);
        if (!isset($categories[$meta['slug']])) {
            $categories[$meta['slug']] = [
                'slug' => $meta['slug'],
                'label' => $meta['label'],
                'shortLabel' => $meta['shortLabel'],
                'order' => $meta['order'],
                'count' => 0,
            ];
        }
        continue;
    }

    $ext = strtolower($fileInfo->getExtension());
    if (!in_array($ext, $imageExts, true)) {
        continue;
    }

    $folderRaw = count($parts) >= 2 ? $parts[0] : 'geral';
    $meta = rsp_resolve_folder($folderRaw, $folderMeta);
    if (!isset($categories[$meta['slug']])) {
        $categories[$meta['slug']] = [
            'slug' => $meta['slug'],
            'label' => $meta['label'],
            'shortLabel' => $meta['shortLabel'],
            'order' => $meta['order'],
            'count' => 0,
        ];
    }

    $relWeb = 'assets/galeria-publico/' . implode('/', array_map('rawurlencode', $parts));
    $thumbDisk = $mediaRoot . DIRECTORY_SEPARATOR . '_thumbs' . DIRECTORY_SEPARATOR . implode(DIRECTORY_SEPARATOR, $parts);
    $thumbWeb = is_file($thumbDisk)
        ? 'assets/galeria-publico/_thumbs/' . implode('/', array_map('rawurlencode', $parts))
        : $relWeb;

    $width = 1920;
    $height = 1280;
    $size = @getimagesize($realPath);
    if (is_array($size) && $size[0] > 0 && $size[1] > 0) {
        $width = (int) $size[0];
        $height = (int) $size[1];
    }

    $stem = rsp_slugify(pathinfo($name, PATHINFO_FILENAME));
    $categories[$meta['slug']]['count']++;

    $items[] = [
        'id' => $stem,
        'src' => $relWeb,
        'thumb' => $thumbWeb,
        'downloadName' => $name,
        'category' => $meta['slug'],
        'categoryLabel' => $meta['label'],
        'shortLabel' => $meta['shortLabel'],
        'title' => 'Público Rock Sertão 25 Anos — ' . $meta['shortLabel'],
        'width' => $width,
        'height' => $height,
    ];
}

usort($items, static function (array $a, array $b) use ($categories): int {
    $oa = $categories[$a['category']]['order'] ?? 50;
    $ob = $categories[$b['category']]['order'] ?? 50;
    if ($oa !== $ob) {
        return $oa <=> $ob;
    }
    return strcmp($a['id'], $b['id']);
});

$catList = array_values($categories);
usort($catList, static function (array $a, array $b): int {
    if ($a['order'] !== $b['order']) {
        return $a['order'] <=> $b['order'];
    }
    return strcasecmp($a['label'], $b['label']);
});

$catOut = array_map(static function (array $c): array {
    unset($c['order']);
    return $c;
}, $catList);

echo json_encode([
    'source' => 'publico-php',
    'updatedAt' => gmdate('c'),
    'total' => count($items),
    'categories' => $catOut,
    'items' => $items,
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
