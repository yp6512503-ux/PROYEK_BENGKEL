-- ═══════════════════════════════════════════════
--  ANTON BENGKEL – Database Schema & Seed Data
--  Jalankan file ini di phpMyAdmin atau MySQL CLI
-- ═══════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS `anton_bengkel`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `anton_bengkel`;

-- ───────────────────────────────
--  Tabel: users (login)
-- ───────────────────────────────
CREATE TABLE IF NOT EXISTS `users` (
  `id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `username`   VARCHAR(100) NOT NULL UNIQUE,
  `password`   VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
  `nama_lengkap` VARCHAR(150) DEFAULT NULL,
  `role`       ENUM('admin','staff') NOT NULL DEFAULT 'staff',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed user: admin / admin123
INSERT INTO `users` (`username`, `password`, `nama_lengkap`, `role`) VALUES
('admin', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrator', 'admin');
-- Password hash di atas = "admin123" (password_hash bcrypt cost 12)
-- Jika ingin ganti password, generate hash baru dengan: password_hash('password_baru', PASSWORD_BCRYPT)

-- ───────────────────────────────
--  Tabel: kategori
-- ───────────────────────────────
CREATE TABLE IF NOT EXISTS `kategori` (
  `id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `nama`       VARCHAR(100) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `kategori` (`nama`) VALUES
('Oli & Pelumas'),
('Ban'),
('Kelistrikan'),
('Mesin'),
('Lain-lain');

-- ───────────────────────────────
--  Tabel: barang (stok utama)
-- ───────────────────────────────
CREATE TABLE IF NOT EXISTS `barang` (
  `id`          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `nama`        VARCHAR(200) NOT NULL,
  `kategori_id` INT UNSIGNED DEFAULT NULL,
  `stok`        INT NOT NULL DEFAULT 0,
  `satuan`      VARCHAR(30) NOT NULL DEFAULT 'pcs',
  `harga`       DECIMAL(15,2) DEFAULT 0.00,
  `keterangan`  TEXT DEFAULT NULL,
  `created_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`kategori_id`) REFERENCES `kategori`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed data awal
INSERT INTO `barang` (`nama`, `kategori_id`, `stok`, `satuan`, `harga`) VALUES
('Oli',            1, 20, 'liter',  35000.00),
('Ban Dalam',      2, 35, 'pcs',    45000.00),
('Ban Luar',       2, 15, 'pcs',   180000.00),
('Busi',           4,  45, 'pcs',   25000.00),
('Saringan Udara', 4,  10, 'pcs',   30000.00),
('Bering',         4,  15, 'pcs',   20000.00),
('Bola Lampu',     3,  10, 'pcs',   15000.00),
('Kampas Ganda',   4,   6, 'set',   75000.00);

-- ───────────────────────────────
--  Tabel: log_stok (riwayat perubahan)
-- ───────────────────────────────
CREATE TABLE IF NOT EXISTS `log_stok` (
  `id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `barang_id`  INT UNSIGNED NOT NULL,
  `user_id`    INT UNSIGNED DEFAULT NULL,
  `aksi`       ENUM('tambah','kurang','edit','hapus') NOT NULL,
  `stok_sebelum` INT DEFAULT 0,
  `stok_sesudah` INT DEFAULT 0,
  `keterangan` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`barang_id`) REFERENCES `barang`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`)   REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
