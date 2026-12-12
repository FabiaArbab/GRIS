<?php
/**
 * Built-in PHP Development Server Router for VS Code
 * Run from project root:
 *   php -S localhost:8000 php-backend/router.php
 */

$uriPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// 1. Route /api/*.php requests directly to php-backend/api/
if (preg_match('#^/api/([a-zA-Z0-9_]+\.php)$#', $uriPath, $matches)) {
    $apiFile = __DIR__ . '/api/' . $matches[1];
    if (file_exists($apiFile)) {
        require $apiFile;
        return true;
    }
    http_response_code(404);
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'error' => 'API endpoint not found.']);
    return true;
}

// 2. Serve compiled frontend files from /dist if present
$distRoot = realpath(__DIR__ . '/../dist');
if ($distRoot !== false) {
    $requestedFile = $distRoot . ($uriPath === '/' ? '/index.html' : $uriPath);
    if (is_file($requestedFile)) {
        $ext = strtolower(pathinfo($requestedFile, PATHINFO_EXTENSION));
        $mimeTypes = [
            'html' => 'text/html; charset=utf-8',
            'js'   => 'application/javascript; charset=utf-8',
            'css'  => 'text/css; charset=utf-8',
            'json' => 'application/json; charset=utf-8',
            'svg'  => 'image/svg+xml',
            'png'  => 'image/png',
            'jpg'  => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'ico'  => 'image/x-icon',
        ];
        if (isset($mimeTypes[$ext])) {
            header('Content-Type: ' . $mimeTypes[$ext]);
        }
        readfile($requestedFile);
        return true;
    }

    // SPA fallback
    $indexHtml = $distRoot . '/index.html';
    if (is_file($indexHtml)) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($indexHtml);
        return true;
    }
}

http_response_code(404);
echo 'Build the frontend first using: npm run build';
return true;
