<?php
/**
 * API Dinâmica da Galeria Oficial — Rock Sertão 25 Anos (Pós-Evento)
 *
 * Varre automaticamente `assets/galeria-2026/` (suportando tanto
 * `dia-1/<banda>/` e `dia-2/<banda>/` quanto pastas soltas `<banda>/`).
 * Qualquer nova pasta/banda ou nova foto/vídeo enviada para `assets/galeria-2026/`
 * aparece automaticamente nos filtros e no grid sem editar código.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=60');

$rootDir = realpath(__DIR__ . '/..');
$mediaRoot = realpath(__DIR__ . '/../assets/galeria-2026');

if ($rootDir === false || $mediaRoot === false || !is_dir($mediaRoot)) {
    echo json_encode([
        'source' => 'galeria-php',
        'updatedAt' => gmdate('c'),
        'total' => 0,
        'days' => [],
        'categories' => [],
        'items' => [],
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$imageExts = ['webp', 'jpg', 'jpeg', 'png', 'avif'];
$videoExts = ['mp4', 'webm', 'mov', 'm4v'];

$dayLabels = [
    'dia-1' => ['slug' => 'dia-1', 'label' => 'Dia 1 • Sexta (11/12)', 'shortLabel' => 'Dia 1 (11/12)', 'order' => 1],
    'dia-2' => ['slug' => 'dia-2', 'label' => 'Dia 2 • Sábado (12/12)', 'shortLabel' => 'Dia 2 (12/12)', 'order' => 2],
];

$bandAliases = [
    'justicacega' => ['slug' => 'justica-cega', 'label' => 'Justiça Cega', 'day' => 'dia-1', 'order' => 10],
    'justica-cega' => ['slug' => 'justica-cega', 'label' => 'Justiça Cega', 'day' => 'dia-1', 'order' => 10],
    'alexsantanna' => ['slug' => 'alex-santanna', 'label' => "Alex Sant'Anna", 'day' => 'dia-1', 'order' => 11],
    'alex-santanna' => ['slug' => 'alex-santanna', 'label' => "Alex Sant'Anna", 'day' => 'dia-1', 'order' => 11],
    'filarmonica' => ['slug' => 'filarmonica-pe-manoel-araujo', 'label' => 'Filarmônica Pe. Manoel Araújo', 'day' => 'dia-1', 'order' => 12],
    'filarmonica-pe-manoel-araujo' => ['slug' => 'filarmonica-pe-manoel-araujo', 'label' => 'Filarmônica Pe. Manoel Araújo', 'day' => 'dia-1', 'order' => 12],
    'atracoes-artisticas' => ['slug' => 'atracoes-artisticas', 'label' => 'Pavilhão & Abertura (Dia 1)', 'day' => 'dia-1', 'order' => 15],
    'pavilhao-criativo' => ['slug' => 'pavilhao-criativo', 'label' => 'Pavilhão Criativo', 'day' => 'dia-1', 'order' => 16],

    'angra' => ['slug' => 'angra', 'label' => 'Angra', 'day' => 'dia-2', 'order' => 1],
    'deadfish' => ['slug' => 'dead-fish', 'label' => 'Dead Fish', 'day' => 'dia-2', 'order' => 2],
    'dead-fish' => ['slug' => 'dead-fish', 'label' => 'Dead Fish', 'day' => 'dia-2', 'order' => 2],
    'fatorrh' => ['slug' => 'fator-rh', 'label' => 'Fator RH', 'day' => 'dia-2', 'order' => 3],
    'fator-rh' => ['slug' => 'fator-rh', 'label' => 'Fator RH', 'day' => 'dia-2', 'order' => 3],
    'patriciapolayne' => ['slug' => 'patricia-polayne', 'label' => 'Patrícia Polayne', 'day' => 'dia-2', 'order' => 4],
    'patricia-polayne' => ['slug' => 'patricia-polayne', 'label' => 'Patrícia Polayne', 'day' => 'dia-2', 'order' => 4],
    'anabertozzo' => ['slug' => 'ana-bertozzo', 'label' => 'Ana Bertozzo', 'day' => 'dia-2', 'order' => 5],
    'ana-bertozzo' => ['slug' => 'ana-bertozzo', 'label' => 'Ana Bertozzo', 'day' => 'dia-2', 'order' => 5],
    'aetheria' => ['slug' => 'aetheria', 'label' => 'Aetheria', 'day' => 'dia-2', 'order' => 6],
    'meprovoka' => ['slug' => 'me-provoka', 'label' => 'Me Provoka', 'day' => 'dia-2', 'order' => 7],
    'me-provoka' => ['slug' => 'me-provoka', 'label' => 'Me Provoka', 'day' => 'dia-2', 'order' => 7],
    'me-provoca' => ['slug' => 'me-provoka', 'label' => 'Me Provoka', 'day' => 'dia-2', 'order' => 7],
    'trupelirica' => ['slug' => 'trupe-lirica', 'label' => 'Trupe Lírica', 'day' => 'dia-2', 'order' => 8],
    'trupe-lirica' => ['slug' => 'trupe-lirica', 'label' => 'Trupe Lírica', 'day' => 'dia-2', 'order' => 8],
    'jorgehenrique' => ['slug' => 'palco-jorge-henrique', 'label' => 'Palco Jorge Henrique', 'day' => 'dia-2', 'order' => 9],
    'palco-jorge-henrique' => ['slug' => 'palco-jorge-henrique', 'label' => 'Palco Jorge Henrique', 'day' => 'dia-2', 'order' => 9],
    'cortejo' => ['slug' => 'cortejo-tambores', 'label' => 'Cortejo • Tambores do Sertão', 'day' => 'dia-2', 'order' => 13],
    'praca-e-publico' => ['slug' => 'praca-e-publico', 'label' => 'Praça & Público', 'day' => 'dia-2', 'order' => 14],
    'publico' => ['slug' => 'praca-e-publico', 'label' => 'Praça & Público', 'day' => 'dia-2', 'order' => 14],
];

function rsg_slugify(string $text): string {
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

function rsg_humanize(string $raw): string {
    $spaced = preg_replace('/([a-z])([A-Z])/', '$1 $2', $raw) ?? $raw;
    $clean = trim((string) preg_replace('/[_-]+/', ' ', $spaced));
    if ($clean === '') {
        return 'Geral';
    }
    $minor = ['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na'];
    $words = preg_split('/\s+/', $clean) ?: [];
    $out = [];
    foreach ($words as $i => $w) {
        $lower = function_exists('mb_strtolower') ? mb_strtolower($w, 'UTF-8') : strtolower($w);
        if ($i > 0 && in_array($lower, $minor, true)) {
            $out[] = $lower;
        } else {
            $out[] = function_exists('mb_convert_case')
                ? mb_convert_case($lower, MB_CASE_TITLE, 'UTF-8')
                : ucfirst($lower);
        }
    }
    return implode(' ', $out);
}

function rsg_resolve_band(string $rawFolder, ?string $explicitDay, array $aliases): array {
    $rawSlug = rsg_slugify($rawFolder);
    if (isset($aliases[$rawSlug])) {
        $a = $aliases[$rawSlug];
        return [
            'slug' => $a['slug'],
            'label' => $a['label'],
            'day' => $explicitDay ?? $a['day'],
            'order' => $a['order'],
        ];
    }
    return [
        'slug' => $rawSlug,
        'label' => rsg_humanize($rawFolder),
        'day' => $explicitDay ?? 'dia-2',
        'order' => 50,
    ];
}

$categories = [];
$daysCount = ['dia-1' => 0, 'dia-2' => 0];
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

    if ($fileInfo->isDir()) {
        // Ignora diretórios-raiz de dia (`dia-1`, `dia-2`) como categoria de banda
        if (count($parts) === 1 && isset($dayLabels[rsg_slugify($parts[0])])) {
            continue;
        }
        $explicitDay = null;
        $folderRaw = $parts[0];
        if (count($parts) >= 2 && isset($dayLabels[rsg_slugify($parts[0])])) {
            $explicitDay = rsg_slugify($parts[0]);
            $folderRaw = $parts[1];
        }
        $meta = rsg_resolve_band($folderRaw, $explicitDay, $bandAliases);
        if (!isset($categories[$meta['slug']])) {
            $categories[$meta['slug']] = [
                'slug' => $meta['slug'],
                'label' => $meta['label'],
                'day' => $meta['day'],
                'dayLabel' => $dayLabels[$meta['day']]['shortLabel'] ?? $meta['day'],
                'order' => $meta['order'],
                'count' => 0,
            ];
        }
        continue;
    }

    $ext = strtolower($fileInfo->getExtension());
    $isImg = in_array($ext, $imageExts, true);
    $isVid = in_array($ext, $videoExts, true);
    if (!$isImg && !$isVid) {
        continue;
    }

    $explicitDay = null;
    $folderRaw = 'praca-e-publico';
    if (count($parts) >= 3 && isset($dayLabels[rsg_slugify($parts[0])])) {
        $explicitDay = rsg_slugify($parts[0]);
        $folderRaw = $parts[1];
    } elseif (count($parts) >= 2) {
        $folderRaw = $parts[0];
    }

    $meta = rsg_resolve_band($folderRaw, $explicitDay, $bandAliases);
    if (!isset($categories[$meta['slug']])) {
        $categories[$meta['slug']] = [
            'slug' => $meta['slug'],
            'label' => $meta['label'],
            'day' => $meta['day'],
            'dayLabel' => $dayLabels[$meta['day']]['shortLabel'] ?? $meta['day'],
            'order' => $meta['order'],
            'count' => 0,
        ];
    }

    $relWeb = 'assets/galeria-2026/' . implode('/', array_map('rawurlencode', $parts));
    $mtime = $fileInfo->getMTime() ?: time();
    $stem = rsg_slugify(pathinfo($name, PATHINFO_FILENAME));

    $width = $isVid ? 1280 : 1200;
    $height = $isVid ? 720 : 900;
    if ($isImg) {
        $size = @getimagesize($realPath);
        if (is_array($size) && $size[0] > 0 && $size[1] > 0) {
            $width = (int) $size[0];
            $height = (int) $size[1];
        }
    }

    $items[] = [
        'id' => $meta['slug'] . '-' . $stem,
        'type' => $isVid ? 'video' : 'image',
        'src' => $relWeb,
        'day' => $meta['day'],
        'dayLabel' => $dayLabels[$meta['day']]['shortLabel'] ?? $meta['day'],
        'category' => $meta['slug'],
        'categoryLabel' => $meta['label'],
        'title' => $meta['label'] . ' — Rock Sertão 25 Anos',
        'width' => $width,
        'height' => $height,
        'timestamp' => $mtime,
        'capturedAt' => date('d/m H:i', $mtime),
    ];

    $categories[$meta['slug']]['count']++;
    if (isset($daysCount[$meta['day']])) {
        $daysCount[$meta['day']]++;
    }
}

usort($items, static function (array $a, array $b) use ($categories): int {
    $oa = $categories[$a['category']]['order'] ?? 50;
    $ob = $categories[$b['category']]['order'] ?? 50;
    if ($oa !== $ob) {
        return $oa <=> $ob;
    }
    $cmp = $b['timestamp'] <=> $a['timestamp'];
    return $cmp !== 0 ? $cmp : strcmp($a['id'], $b['id']);
});

$catList = array_values($categories);
usort($catList, static function (array $a, array $b): int {
    $aEmpty = $a['count'] > 0 ? 0 : 1;
    $bEmpty = $b['count'] > 0 ? 0 : 1;
    if ($aEmpty !== $bEmpty) {
        return $aEmpty <=> $bEmpty;
    }
    if ($a['order'] !== $b['order']) {
        return $a['order'] <=> $b['order'];
    }
    return strcasecmp($a['label'], $b['label']);
});

$catOut = array_map(static function (array $c): array {
    unset($c['order']);
    return $c;
}, $catList);

$daysOut = [];
foreach ($dayLabels as $slug => $d) {
    $daysOut[] = [
        'slug' => $d['slug'],
        'label' => $d['label'],
        'shortLabel' => $d['shortLabel'],
        'count' => $daysCount[$slug] ?? 0,
    ];
}

echo json_encode([
    'source' => 'galeria-php',
    'updatedAt' => gmdate('c'),
    'total' => count($items),
    'days' => $daysOut,
    'categories' => $catOut,
    'items' => $items,
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
