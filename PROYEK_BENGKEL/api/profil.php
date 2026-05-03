<?php
// ════════════════════════════════════════════
//  ANTON BENGKEL – Profil API
//  GET  /api/profil.php        → ambil data profil
//  POST /api/profil.php        → update nama / password
// ════════════════════════════════════════════
session_start();
require_once __DIR__ . '/config.php';
setApiHeaders();

// Wajib login
if (empty($_SESSION['user_id'])) {
    jsonResponse(false, 'Belum login.', null, 401);
}

$pdo    = getDB();
$userId = (int)$_SESSION['user_id'];
$method = $_SERVER['REQUEST_METHOD'];

// ─── GET: ambil profil ───────────────────────
if ($method === 'GET') {
    $stmt = $pdo->prepare("SELECT id, username, nama_lengkap, role, created_at FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    if (!$user) jsonResponse(false, 'User tidak ditemukan.', null, 404);
    jsonResponse(true, 'OK', $user);
}

// ─── POST: update profil ─────────────────────
if ($method === 'POST') {
    $body        = getRequestBody();
    $action      = $body['action'] ?? 'update_nama';

    // Update nama lengkap
    if ($action === 'update_nama') {
        $nama = trim($body['nama_lengkap'] ?? '');
        if (!$nama) jsonResponse(false, 'Nama lengkap tidak boleh kosong.', null, 400);
        if (mb_strlen($nama) > 150) jsonResponse(false, 'Nama terlalu panjang (maks 150 karakter).', null, 400);

        $pdo->prepare("UPDATE users SET nama_lengkap = ? WHERE id = ?")->execute([$nama, $userId]);
        $_SESSION['nama_lengkap'] = $nama;

        // Kembalikan data terbaru
        $stmt = $pdo->prepare("SELECT id, username, nama_lengkap, role, created_at FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        jsonResponse(true, 'Nama berhasil diperbarui!', $stmt->fetch());
    }

    // Ganti password
    if ($action === 'ganti_password') {
        $lama  = $body['password_lama']  ?? '';
        $baru  = $body['password_baru']  ?? '';
        $ulang = $body['password_ulang'] ?? '';

        if (!$lama || !$baru) jsonResponse(false, 'Semua field password wajib diisi.', null, 400);
        if (strlen($baru) < 6) jsonResponse(false, 'Password baru minimal 6 karakter.', null, 400);
        if ($baru !== $ulang) jsonResponse(false, 'Konfirmasi password tidak cocok.', null, 400);

        // Verifikasi password lama
        $stmt = $pdo->prepare("SELECT password FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $row = $stmt->fetch();
        if (!$row || !password_verify($lama, $row['password'])) {
            jsonResponse(false, 'Password lama salah.', null, 401);
        }

        $hash = password_hash($baru, PASSWORD_BCRYPT);
        $pdo->prepare("UPDATE users SET password = ? WHERE id = ?")->execute([$hash, $userId]);
        jsonResponse(true, 'Password berhasil diperbarui!');
    }

    jsonResponse(false, 'Action tidak dikenal.', null, 400);
}

jsonResponse(false, 'Method tidak didukung.', null, 405);
