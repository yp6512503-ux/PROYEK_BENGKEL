-- ================================================================
--  ANTON BENGKEL - Database SQL
--  Sistem Manajemen Bengkel Motor
-- ================================================================
--  CARA IMPORT DI phpMyAdmin:
--  1. Buka http://localhost/phpmyadmin
--  2. Klik tab "Import" (tanpa pilih database dulu)
--  3. Pilih file ini -> klik "Go"
--
--  CARA IMPORT DI MySQL CLI:
--  mysql -u root < database.sql
-- ================================================================

SET FOREIGN_KEY_CHECKS = 0;
SET NAMES utf8mb4;

-- ----------------------------------------------------------------
--  Buat / Gunakan Database
-- ----------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS `anton_bengkel`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `anton_bengkel`;

-- ================================================================
--  DROP tabel (urutan: anak dulu, baru induk)
-- ================================================================

DROP TABLE IF EXISTS `log_stok`;
DROP TABLE IF EXISTS `barang`;
DROP TABLE IF EXISTS `kategori`;
DROP TABLE IF EXISTS `users`;

-- ================================================================
--  TABEL: users
-- ================================================================

CREATE TABLE `users` (
  `id`             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `username`       VARCHAR(100)  NOT NULL,
  `password`       VARCHAR(255)  NOT NULL,
  `nama_lengkap`   VARCHAR(150)  DEFAULT NULL,
  `role`           ENUM('admin','staff') NOT NULL DEFAULT 'staff',
  `created_at`     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Login: admin / admin123
INSERT INTO `users` VALUES
(1, 'admin', '$2y$10$bf9UprXg5qRIfUZ/rFaibOgPk8Tuuzyzt7LZtTTs0MS27cYmuDXke', 'Administrator', 'admin', NOW(), NOW());

-- ================================================================
--  TABEL: kategori
-- ================================================================

CREATE TABLE `kategori` (
  `id`          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `nama`        VARCHAR(100)  NOT NULL,
  `created_at`  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `kategori` VALUES
(1, 'Oli & Pelumas', NOW()),
(2, 'Ban',           NOW()),
(3, 'Kelistrikan',   NOW()),
(4, 'Mesin',         NOW()),
(5, 'Lain-lain',     NOW());

-- ================================================================
--  TABEL: barang
-- ================================================================

CREATE TABLE `barang` (
  `id`           INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  `nama`         VARCHAR(200)   NOT NULL,
  `kategori_id`  INT UNSIGNED   DEFAULT NULL,
  `stok`         INT            NOT NULL DEFAULT 0,
  `satuan`       VARCHAR(30)    NOT NULL DEFAULT 'pcs',
  `harga`        DECIMAL(15,2)  NOT NULL DEFAULT 0.00,
  `keterangan`   TEXT           DEFAULT NULL,
  `created_at`   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_barang_kategori` (`kategori_id`),
  CONSTRAINT `fk_barang_kategori`
    FOREIGN KEY (`kategori_id`) REFERENCES `kategori` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `barang` (`id`, `nama`, `kategori_id`, `stok`, `satuan`, `harga`) VALUES
(1, 'Oli',            1, 20, 'liter', 35000.00),
(2, 'Ban Dalam',      2, 35, 'pcs',   45000.00),
(3, 'Ban Luar',       2, 15, 'pcs',  180000.00),
(4, 'Busi',           4, 45, 'pcs',   25000.00),
(5, 'Saringan Udara', 4, 10, 'pcs',   30000.00),
(6, 'Bering',         4, 15, 'pcs',   20000.00),
(7, 'Bola Lampu',     3, 10, 'pcs',   15000.00),
(8, 'Kampas Ganda',   4,  6, 'set',   75000.00);

-- ================================================================
--  TABEL: log_stok
-- ================================================================

CREATE TABLE `log_stok` (
  `id`            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `barang_id`     INT UNSIGNED  NOT NULL,
  `user_id`       INT UNSIGNED  DEFAULT NULL,
  `aksi`          ENUM('tambah','kurang','edit','hapus') NOT NULL,
  `stok_sebelum`  INT           NOT NULL DEFAULT 0,
  `stok_sesudah`  INT           NOT NULL DEFAULT 0,
  `keterangan`    VARCHAR(255)  DEFAULT NULL,
  `created_at`    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_log_barang` (`barang_id`),
  KEY `fk_log_user`   (`user_id`),
  CONSTRAINT `fk_log_barang`
    FOREIGN KEY (`barang_id`) REFERENCES `barang` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_log_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ================================================================
--  SELESAI! Login: admin / admin123
-- ================================================================
