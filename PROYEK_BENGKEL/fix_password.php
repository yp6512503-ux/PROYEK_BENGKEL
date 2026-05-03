<?php
$hash = password_hash('admin123', PASSWORD_BCRYPT);
try {
    $pdo = new PDO('mysql:host=localhost;dbname=anton_bengkel;charset=utf8mb4', 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $stmt = $pdo->prepare('UPDATE users SET password = ? WHERE username = ?');
    $stmt->execute([$hash, 'admin']);
    echo "Hash berhasil diupdate!" . PHP_EOL;
    echo "Hash baru: " . $hash . PHP_EOL;
    echo "Verifikasi admin123: " . (password_verify('admin123', $hash) ? 'BENAR ✓' : 'SALAH ✗') . PHP_EOL;
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . PHP_EOL;
}
