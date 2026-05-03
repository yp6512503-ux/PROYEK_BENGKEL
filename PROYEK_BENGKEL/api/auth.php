<?php
// ════════════════════════════════════════════
//  ANTON BENGKEL – Auth API
//  POST /api/auth.php  { "action": "login"|"logout" }
// ════════════════════════════════════════════
session_start();
require_once __DIR__ . '/config.php';
setApiHeaders();

$body   = getRequestBody();
$action = $body['action'] ?? ($_GET['action'] ?? '');

// ─── LOGIN ───────────────────────────────────
if ($action === 'login') {
    $username = trim($body['username'] ?? '');
    $password = $body['password'] ?? '';

    if (!$username || !$password) {
        jsonResponse(false, 'Username dan password wajib diisi.', null, 400);
    }

    $pdo  = getDB();
    $stmt = $pdo->prepare("SELECT id, username, password, nama_lengkap, role FROM users WHERE username = ? LIMIT 1");
    $stmt->execute([$username]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password'])) {
        jsonResponse(false, 'Username atau password salah.', null, 401);
    }

    $_SESSION['user_id']   = $user['id'];
    $_SESSION['username']  = $user['username'];
    $_SESSION['role']      = $user['role'];

    unset($user['password']);
    jsonResponse(true, 'Login berhasil.', $user);
}

// ─── CHECK SESSION ────────────────────────────
if ($action === 'check') {
    if (!empty($_SESSION['user_id'])) {
        jsonResponse(true, 'Sesi aktif.', [
            'username' => $_SESSION['username'],
            'role'     => $_SESSION['role'],
        ]);
    }
    jsonResponse(false, 'Tidak ada sesi aktif.', null, 401);
}

// ─── LOGOUT ──────────────────────────────────
if ($action === 'logout') {
    session_destroy();
    jsonResponse(true, 'Logout berhasil.');
}

jsonResponse(false, 'Action tidak dikenal.', null, 400);
