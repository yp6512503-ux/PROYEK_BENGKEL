<?php
// ════════════════════════════════════════════
//  ANTON BENGKEL – Barang (Produk) CRUD API
//
//  GET    /api/barang.php            → daftar semua barang
//  GET    /api/barang.php?id=1       → detail satu barang
//  POST   /api/barang.php            → tambah barang baru
//  PUT    /api/barang.php?id=1       → edit barang
//  DELETE /api/barang.php?id=1       → hapus barang
// ════════════════════════════════════════════
session_start();
require_once __DIR__ . '/config.php';
setApiHeaders();

$pdo    = getDB();
$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;

// ─── GET ──────────────────────────────────────
if ($method === 'GET') {
    if ($id) {
        // Detail satu barang
        $stmt = $pdo->prepare("
            SELECT b.*, k.nama AS kategori_nama
            FROM barang b
            LEFT JOIN kategori k ON b.kategori_id = k.id
            WHERE b.id = ?
        ");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) jsonResponse(false, 'Barang tidak ditemukan.', null, 404);
        jsonResponse(true, 'OK', $row);
    }

    // Daftar semua barang + kategori + status otomatis
    $search  = '%' . trim($_GET['search']  ?? '') . '%';
    $filter  = $_GET['filter'] ?? 'all';   // all | banyak | hampir | habis

    $sql = "
        SELECT b.*, k.nama AS kategori_nama,
               CASE
                 WHEN b.stok > 20 THEN 'banyak'
                 WHEN b.stok >= 10 THEN 'hampir'
                 ELSE 'habis'
               END AS status
        FROM barang b
        LEFT JOIN kategori k ON b.kategori_id = k.id
        WHERE b.nama LIKE ?
    ";
    $params = [$search];

    if ($filter !== 'all') {
        if ($filter === 'banyak') { $sql .= " AND b.stok > 20"; }
        elseif ($filter === 'hampir') { $sql .= " AND b.stok >= 10 AND b.stok <= 20"; }
        elseif ($filter === 'habis') { $sql .= " AND b.stok < 10"; }
    }
    $sql .= " ORDER BY b.created_at ASC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    // Statistik ringkasan
    $stmtStat = $pdo->query("
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN stok > 20 THEN 1 ELSE 0 END) AS banyak,
            SUM(CASE WHEN stok >= 10 AND stok <= 20 THEN 1 ELSE 0 END) AS hampir,
            SUM(CASE WHEN stok < 10 THEN 1 ELSE 0 END) AS habis
        FROM barang
    ");
    $stats = $stmtStat->fetch();

    jsonResponse(true, 'OK', ['items' => $rows, 'stats' => $stats]);
}

// ─── POST (Tambah) ────────────────────────────
if ($method === 'POST') {
    $body = getRequestBody();
    $nama = trim($body['nama'] ?? '');
    $stok = isset($body['stok']) ? (int)$body['stok'] : null;
    $kategori_id = $body['kategori_id'] ? (int)$body['kategori_id'] : null;
    $satuan      = trim($body['satuan'] ?? 'pcs');
    $harga       = isset($body['harga']) ? (float)$body['harga'] : 0;
    $keterangan  = trim($body['keterangan'] ?? '');

    if (!$nama) jsonResponse(false, 'Nama barang wajib diisi.', null, 400);
    if ($stok === null || $stok < 0) jsonResponse(false, 'Stok tidak valid.', null, 400);

    $stmt = $pdo->prepare("
        INSERT INTO barang (nama, kategori_id, stok, satuan, harga, keterangan)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([$nama, $kategori_id, $stok, $satuan, $harga, $keterangan ?: null]);
    $newId = (int)$pdo->lastInsertId();

    // Log
    $pdo->prepare("INSERT INTO log_stok (barang_id, user_id, aksi, stok_sebelum, stok_sesudah, keterangan) VALUES (?,?,?,?,?,?)")
        ->execute([$newId, $_SESSION['user_id'] ?? null, 'tambah', 0, $stok, 'Barang baru ditambahkan']);

    // Kembalikan data barang yang baru
    $stmt2 = $pdo->prepare("SELECT b.*, k.nama AS kategori_nama FROM barang b LEFT JOIN kategori k ON b.kategori_id=k.id WHERE b.id=?");
    $stmt2->execute([$newId]);
    jsonResponse(true, "Barang \"$nama\" berhasil ditambahkan.", $stmt2->fetch(), 201);
}

// ─── PUT (Edit) ───────────────────────────────
if ($method === 'PUT') {
    if (!$id) jsonResponse(false, 'ID barang diperlukan.', null, 400);
    $body = getRequestBody();

    // Ambil data lama untuk log
    $old = $pdo->prepare("SELECT * FROM barang WHERE id=?");
    $old->execute([$id]);
    $existing = $old->fetch();
    if (!$existing) jsonResponse(false, 'Barang tidak ditemukan.', null, 404);

    $nama        = trim($body['nama']        ?? $existing['nama']);
    $stok        = isset($body['stok'])       ? (int)$body['stok']       : $existing['stok'];
    $kategori_id = isset($body['kategori_id'])? ($body['kategori_id'] ? (int)$body['kategori_id'] : null) : $existing['kategori_id'];
    $satuan      = trim($body['satuan']      ?? $existing['satuan']);
    $harga       = isset($body['harga'])      ? (float)$body['harga']    : $existing['harga'];
    $keterangan  = trim($body['keterangan']  ?? ($existing['keterangan'] ?? ''));

    if (!$nama) jsonResponse(false, 'Nama barang wajib diisi.', null, 400);
    if ($stok < 0) jsonResponse(false, 'Stok tidak boleh negatif.', null, 400);

    $pdo->prepare("
        UPDATE barang SET nama=?, kategori_id=?, stok=?, satuan=?, harga=?, keterangan=?
        WHERE id=?
    ")->execute([$nama, $kategori_id, $stok, $satuan, $harga, $keterangan ?: null, $id]);

    // Log
    $pdo->prepare("INSERT INTO log_stok (barang_id, user_id, aksi, stok_sebelum, stok_sesudah, keterangan) VALUES (?,?,?,?,?,?)")
        ->execute([$id, $_SESSION['user_id'] ?? null, 'edit', $existing['stok'], $stok, "Diedit: $nama"]);

    // Kembalikan data terbaru
    $stmt2 = $pdo->prepare("SELECT b.*, k.nama AS kategori_nama FROM barang b LEFT JOIN kategori k ON b.kategori_id=k.id WHERE b.id=?");
    $stmt2->execute([$id]);
    jsonResponse(true, "Barang \"$nama\" berhasil diperbarui.", $stmt2->fetch());
}

// ─── DELETE ───────────────────────────────────
if ($method === 'DELETE') {
    if (!$id) jsonResponse(false, 'ID barang diperlukan.', null, 400);

    $stmt = $pdo->prepare("SELECT nama, stok FROM barang WHERE id=?");
    $stmt->execute([$id]);
    $existing = $stmt->fetch();
    if (!$existing) jsonResponse(false, 'Barang tidak ditemukan.', null, 404);

    // Log sebelum hapus (ON DELETE CASCADE akan hapus log juga, tapi kita log dulu)
    $pdo->prepare("INSERT INTO log_stok (barang_id, user_id, aksi, stok_sebelum, stok_sesudah, keterangan) VALUES (?,?,?,?,?,?)")
        ->execute([$id, $_SESSION['user_id'] ?? null, 'hapus', $existing['stok'], 0, "Dihapus: {$existing['nama']}"]);

    $pdo->prepare("DELETE FROM barang WHERE id=?")->execute([$id]);

    jsonResponse(true, "Barang \"{$existing['nama']}\" berhasil dihapus.");
}

jsonResponse(false, 'Method tidak didukung.', null, 405);
