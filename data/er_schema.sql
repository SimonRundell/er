-- ==================================================================
-- Electoral Roll — installation schema template
-- Simon Rundell for CodeMonkey Design Ltd.
-- ==================================================================
--
-- Creates the two application tables (tbler, tbluser) and seeds a
-- single admin login so a new installation can be logged into.
--
-- Usage:
--   mysql -u <user> -p <database> < er_schema.sql
--
-- IMPORTANT: this seeds a default admin account with a known
-- temporary password. Log in and change it immediately afterwards
-- via "My Account" — do not leave this account in place.
--
--   Email:               admin@example.com
--   Temporary password:  ChangeMe123!
--
-- ==================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------------
-- tbler: the parish Electoral Roll
-- ------------------------------------------------------------------
DROP TABLE IF EXISTS `tbler`;
CREATE TABLE `tbler` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(10) DEFAULT NULL,
  `firstName` varchar(255) DEFAULT NULL,
  `lastName` varchar(255) DEFAULT NULL,
  `address1` varchar(255) DEFAULT NULL,
  `address2` varchar(255) DEFAULT NULL,
  `address3` varchar(255) DEFAULT NULL,
  `address4` varchar(255) DEFAULT NULL,
  `postcode` varchar(15) DEFAULT NULL,
  `tel` varchar(255) DEFAULT NULL,
  `mobile` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `pcc` tinyint(4) DEFAULT 0 COMMENT '1 = yes',
  `resident` tinyint(4) DEFAULT 0 COMMENT '1 = yes',
  `communicant` tinyint(4) DEFAULT 0 COMMENT '1 = yes',
  `pccEnd` year(4) DEFAULT NULL,
  `dateAdded` datetime DEFAULT NULL,
  `lastUpdate` datetime DEFAULT NULL ON UPDATE current_timestamp(),
  `dateofBirth` datetime DEFAULT NULL,
  `er` tinyint(4) DEFAULT 0 COMMENT '1 = yes',
  `gdpr` tinyint(4) DEFAULT 0 COMMENT '1 = yes',
  `over70` tinyint(4) DEFAULT 0 COMMENT '1 = yes',
  `under18` tinyint(4) DEFAULT 0 COMMENT '1 = yes',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci ROW_FORMAT=DYNAMIC;

-- ------------------------------------------------------------------
-- tbluser: application logins
-- ------------------------------------------------------------------
DROP TABLE IF EXISTS `tbluser`;
CREATE TABLE `tbluser` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `passwordHash` varchar(255) NOT NULL,
  `userName` varchar(255) DEFAULT NULL,
  `admin` tinyint(4) NOT NULL DEFAULT 0 COMMENT '1 = admin',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci ROW_FORMAT=DYNAMIC;

-- ------------------------------------------------------------------
-- Seed: default admin account
-- Password hash below is MD5('ChangeMe123!'), matching the app's
-- existing MD5-hash-on-the-client login scheme (see src/login.jsx).
-- ------------------------------------------------------------------
INSERT INTO `tbluser` (`email`, `passwordHash`, `userName`, `admin`)
VALUES ('admin@example.com', '6dbfd506c9fd879cdaed329025cfca8e', 'Administrator', 1);

SET FOREIGN_KEY_CHECKS = 1;
