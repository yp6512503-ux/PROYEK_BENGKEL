<?php
// ════════════════════════════════════════════
//  ANTON BENGKEL – Kategori API
//  GET /api/kategori.php → daftar semua kategori
// ════════════════════════════════════════════
require_once __DIR__ . '/config.php';
setApiHeaders();

$pdo = getDB();
$stmt = $pdo->query("SELECT * FROM kategori ORDER BY nama ASC");
jsonResponse(true, 'OK', $stmt->fetchAll());
