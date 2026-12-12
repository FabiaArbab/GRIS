<?php
require_once __DIR__ . '/../config/database.php';

setCorsHeaders();
$pdo = getSqlServerConnection();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $user = verifyBearerUser($pdo);
    if (!$user) {
        sendJson(['success' => false, 'error' => 'Unauthorized session'], 401);
    }
    sendJson(['success' => true, 'user' => $user]);
}

if ($method !== 'POST') {
    sendJson(['success' => false, 'error' => 'Method not allowed'], 405);
}

$body = readJsonBody();
$action = $body['action'] ?? '';

if ($action === 'register') {
    $fullName = trim($body['full_name'] ?? '');
    $email    = strtolower(trim($body['email'] ?? ''));
    $password = (string) ($body['password'] ?? '');
    $phone    = trim($body['phone'] ?? '');

    if ($fullName === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
        sendJson([
            'success' => false,
            'error'   => 'Please provide full name, a valid email address, and a password of at least 6 characters.'
        ], 400);
    }

    // Check duplicate email
    $checkStmt = $pdo->prepare('SELECT user_id FROM dbo.users WHERE email = ?');
    $checkStmt->execute([$email]);
    if ($checkStmt->fetch()) {
        sendJson(['success' => false, 'error' => 'An account with this email already exists.'], 409);
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    $insertStmt = $pdo->prepare('
        INSERT INTO dbo.users (full_name, email, password_hash, phone, role)
        OUTPUT INSERTED.user_id, INSERTED.full_name, INSERTED.email, INSERTED.phone, INSERTED.role, INSERTED.created_at
        VALUES (?, ?, ?, ?, N\'PASSENGER\')
    ');
    $insertStmt->execute([$fullName, $email, $hash, $phone ?: null]);
    $user = $insertStmt->fetch();

    sendJson([
        'success' => true,
        'message' => 'Account registered successfully.',
        'token'   => generateSessionToken($user),
        'user'    => $user,
    ], 201);
}

if ($action === 'login') {
    $email    = strtolower(trim($body['email'] ?? ''));
    $password = (string) ($body['password'] ?? '');

    if ($email === '' || $password === '') {
        sendJson(['success' => false, 'error' => 'Email and password are required.'], 400);
    }

    $stmt = $pdo->prepare('
        SELECT user_id, full_name, email, password_hash, phone, role, created_at
        FROM dbo.users
        WHERE email = ?
    ');
    $stmt->execute([$email]);
    $userRow = $stmt->fetch();

    if (!$userRow) {
        sendJson(['success' => false, 'error' => 'Invalid email or password.'], 401);
    }

    $storedHash = $userRow['password_hash'];
    $valid = password_verify($password, $storedHash);

    // Support SHA2_256 seeded passwords from 02_insert_sample_data.sql and upgrade to bcrypt
    if (!$valid && strlen($storedHash) === 64) {
        $sha256 = strtoupper(hash('sha256', $password));
        if (hash_equals(strtoupper($storedHash), $sha256)) {
            $valid = true;
            $newBcrypt = password_hash($password, PASSWORD_BCRYPT);
            $upd = $pdo->prepare('UPDATE dbo.users SET password_hash = ? WHERE user_id = ?');
            $upd->execute([$newBcrypt, (int) $userRow['user_id']]);
        }
    }

    if (!$valid) {
        sendJson(['success' => false, 'error' => 'Invalid email or password.'], 401);
    }

    unset($userRow['password_hash']);

    sendJson([
        'success' => true,
        'message' => 'Signed in successfully.',
        'token'   => generateSessionToken($userRow),
        'user'    => $userRow,
    ]);
}

sendJson(['success' => false, 'error' => 'Invalid action specified.'], 400);
