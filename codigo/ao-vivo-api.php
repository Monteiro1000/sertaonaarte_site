<?php
/**
 * API Dinâmica de Cobertura em Tempo Real — Rock Sertão 25 Anos
 * Varre automaticamente `assets/ao-vivo/` (fotos e vídeos organizados por subpastas)
 * e retorna JSON ordenado do mais recente para o mais antigo.
 *
 * Qualquer nova mídia ou nova subpasta enviada para `assets/ao-vivo/` aparece
 * automaticamente na interface sem editar código.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

$rootDir = realpath(__DIR__ . '/..');
$mediaRoot = realpath(__DIR__ . '/../assets/ao-vivo');

if ($rootDir === false || $mediaRoot === false || !is_dir($mediaRoot)) {
    echo json_encode([
        'source' => 'live-php',
        'updatedAt' => gmdate('c'),
        'total' => 0,
        'categories' => [],
        'items' => [],
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$imageExts = ['webp', 'jpg', 'jpeg', 'png', 'avif'];
$videoExts = ['mp4', 'webm', 'mov', 'm4v'];

$labelOverrides = [
    'atracoes-artisticas' => 'Atrações Artísticas',
    'atracoes_artisticas' => 'Atrações Artísticas',
    'palco-principal' => 'Palco Principal',
    'palco-veio' => 'Palco Véio',
    'pavilhao-criativo' => 'Pavilhão Criativo',
    'publico' => 'Público',
    'bastidores' => 'Bastidores',
    'cortejo' => 'Cortejo',
    'foto' => 'Fotos',
    'fotos' => 'Fotos',
    'video' => 'Vídeos',
    'videos' => 'Vídeos',
];

function rs_slugify(string $text): string {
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

function rs_humanize(string $raw, string $slug, array $overrides): string {
    if (isset($overrides[$slug])) {
        return $overrides[$slug];
    }
    $clean = trim((string) preg_replace('/[_-]+/', ' ', $raw));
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

function rs_category_from_parts(array $parts, array $overrides): array {
    $count = count($parts);
    if ($count >= 3 && in_array(strtolower($parts[0]), ['foto', 'fotos', 'video', 'videos'], true)) {
        $group = strpos(strtolower($parts[0]), 'video') === 0 ? 'video' : 'foto';
        $raw = $parts[1];
        $slug = rs_slugify($raw);
        return [$group, $slug, rs_humanize($raw, $slug, $overrides)];
    }
    if ($count >= 2) {
        $raw = $parts[0];
        $group = strpos(strtolower($raw), 'video') === 0 ? 'video' : 'foto';
        $slug = rs_slugify($raw);
        if ($slug === 'foto') {
            $slug = 'fotos';
        } elseif ($slug === 'video') {
            $slug = 'videos';
        }
        return [$group, $slug, rs_humanize($raw, $slug, $overrides)];
    }
    return ['foto', 'geral', 'Geral'];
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
    if ($name === '' || $name[0] === '.') {
        continue;
    }

    $realPath = $fileInfo->getRealPath();
    if ($realPath === false || strpos($realPath, $mediaRoot) !== 0) {
        continue;
    }

    $relFromMedia = str_replace('\\', '/', substr($realPath, strlen($mediaRoot) + 1));
    $parts = explode('/', $relFromMedia);

    if ($fileInfo->isDir()) {
        // Ignora diretório-mãe `foto` ou `video` se tiver subpastas dentro
        if (count($parts) === 1 && in_array(strtolower($parts[0]), ['foto', 'fotos', 'video', 'videos'], true)) {
            $hasSubdir = false;
            $hasFiles = false;
            foreach (new DirectoryIterator($realPath) as $child) {
                if ($child->isDot() || strpos($child->getFilename(), '.') === 0) {
                    continue;
                }
                if ($child->isDir()) {
                    $hasSubdir = true;
                } else {
                    $hasFiles = true;
                }
            }
            if ($hasSubdir && !$hasFiles) {
                continue;
            }
        }

        [$group, $catSlug, $catLabel] = rs_category_from_parts(array_merge($parts, ['_']), $labelOverrides);
        if (!isset($categories[$catSlug])) {
            $categories[$catSlug] = [
                'slug' => $catSlug,
                'label' => $catLabel,
                'kind' => $group,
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

    [$group, $catSlug, $catLabel] = rs_category_from_parts($parts, $labelOverrides);
    if (!isset($categories[$catSlug])) {
        $categories[$catSlug] = [
            'slug' => $catSlug,
            'label' => $catLabel,
            'kind' => $group,
            'count' => 0,
        ];
    }

    $relWeb = 'assets/ao-vivo/' . implode('/', array_map('rawurlencode', $parts));
    $mtime = $fileInfo->getMTime() ?: time();
    $stem = rs_slugify(pathinfo($name, PATHINFO_FILENAME));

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
        'id' => $catSlug . '-' . $stem,
        'type' => $isVid ? 'video' : 'image',
        'src' => $relWeb,
        'category' => $catSlug,
        'categoryLabel' => $catLabel,
        'title' => $catLabel . ($isVid ? ' — Vídeo ao vivo' : ' — Rock Sertão 25 Anos'),
        'width' => $width,
        'height' => $height,
        'timestamp' => $mtime,
        'capturedAt' => date('d/m H:i', $mtime),
    ];
    $categories[$catSlug]['count']++;
}

usort($items, static function (array $a, array $b): int {
    $cmp = $b['timestamp'] <=> $a['timestamp'];
    return $cmp !== 0 ? $cmp : strcmp($b['id'], $a['id']);
});

$catList = array_values($categories);
usort($catList, static function (array $a, array $b): int {
    $aEmpty = $a['count'] > 0 ? 0 : 1;
    $bEmpty = $b['count'] > 0 ? 0 : 1;
    if ($aEmpty !== $bEmpty) {
        return $aEmpty <=> $bEmpty;
    }
    return strcasecmp($a['label'], $b['label']);
});

echo json_encode([
    'source' => 'live-php',
    'updatedAt' => gmdate('c'),
    'total' => count($items),
    'categories' => $catList,
    'items' => $items,
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
