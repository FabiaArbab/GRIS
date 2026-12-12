<?php
/**
 * Global Flight Route Intelligence System (GRIS)
 * Microsoft SQL Server Database Connection (PDO_SQLSRV Driver)
 *
 * Configure SERVER_NAME to match SQL Server Management Studio (SSMS).
 * Common local Windows server names:
 *   - "localhost"
 *   - "localhost\\SQLEXPRESS"
 *   - "(localdb)\\MSSQLLocalDB"
 *
 * Leave DB_USER and DB_PASS empty ("") to use Windows Authentication,
 * or provide SQL Server Authentication credentials (e.g., "sa" + password).
 */

define('DB_SERVER', getenv('MSSQL_SERVER') ?: 'localhost\\SQLEXPRESS');
define('DB_NAME',   getenv('MSSQL_DATABASE') ?: 'GRIS_FlightDB');
define('DB_USER',   getenv('MSSQL_USER') ?: '');
define('DB_PASS',   getenv('MSSQL_PASS') ?: '');
define('APP_SECRET', getenv('GRIS_APP_SECRET') ?: 'GRIS_SQL_SERVER_TOKEN_KEY_2026');

function setCorsHeaders(): void {
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function sendJson($payload, int $statusCode = 200): void {
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function getSqlServerConnection(): PDO {
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    if (!extension_loaded('pdo_sqlsrv')) {
        sendJson([
            'success' => false,
            'error'   => 'The PHP pdo_sqlsrv extension is not enabled. Enable extension=php_pdo_sqlsrv in php.ini.'
        ], 500);
    }

    $dsn = sprintf(
        'sqlsrv:Server=%s;Database=%s;Encrypt=yes;TrustServerCertificate=yes',
        DB_SERVER,
        DB_NAME
    );

    try {
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ];

        $pdo = new PDO($dsn, DB_USER ?: null, DB_PASS ?: null, $options);
        return $pdo;
    } catch (PDOException $e) {
        sendJson([
            'success' => false,
            'error'   => 'SQL Server connection failed: ' . $e->getMessage()
        ], 500);
    }
}

function generateSessionToken(array $user): string {
    $payload = base64_encode(json_encode([
        'user_id' => (int) $user['user_id'],
        'email'   => $user['email'],
        'role'    => $user['role'],
        'exp'     => time() + (86400 * 7)
    ]));
    $sig = hash_hmac('sha256', $payload, APP_SECRET);
    return $payload . '.' . $sig;
}

function verifyBearerUser(PDO $pdo): ?array {
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? ($_SERVER['HTTP_AUTHORIZATION'] ?? '');

    if (!preg_match('/Bearer\s+(.+)/i', $authHeader, $matches)) {
        return null;
    }

    $parts = explode('.', trim($matches[1]));
    if (count($parts) !== 2) {
        return null;
    }

    [$payloadB64, $sig] = $parts;
    $expected = hash_hmac('sha256', $payloadB64, APP_SECRET);
    if (!hash_equals($expected, $sig)) {
        return null;
    }

    $data = json_decode(base64_decode($payloadB64), true);
    if (!is_array($data) || empty($data['user_id']) || ($data['exp'] ?? 0) < time()) {
        return null;
    }

    $stmt = $pdo->prepare('SELECT user_id, full_name, email, phone, role, created_at FROM dbo.users WHERE user_id = ?');
    $stmt->execute([(int) $data['user_id']]);
    $user = $stmt->fetch();
    return $user ?: null;
}

function calculateHaversineKm(float $lat1, float $lon1, float $lat2, float $lon2): float {
    $R = 6371.0;
    $dLat = deg2rad($lat2 - $lat1);
    $dLon = deg2rad($lon2 - $lon1);
    $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon / 2) ** 2;
    $c = 2 * atan2(sqrt($a), sqrt(1 - $a));
    return round($R * $c, 2);
}
