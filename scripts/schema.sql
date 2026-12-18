CREATE DATABASE IF NOT EXISTS pogoprogress;
USE pogoprogress;

CREATE TABLE IF NOT EXISTS users (
  username VARCHAR(100) DEFAULT NULL,
  id INT NOT NULL AUTO_INCREMENT,
  date_added TIMESTAMP NULL DEFAULT NULL,
  date_updated TIMESTAMP NULL DEFAULT NULL,
  team VARCHAR(50) DEFAULT NULL,
  google_id VARCHAR(255) DEFAULT NULL,
  default_unit VARCHAR(10) DEFAULT 'km',
  show_fun_facts TINYINT(1) DEFAULT '1',
  display_tutorial TINYINT(1) DEFAULT '1',
  is_deleted TINYINT(1) DEFAULT '0',
  PRIMARY KEY (id),
  KEY idx_users_google_id (google_id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS stats (
  id INT NOT NULL AUTO_INCREMENT,
  distance_walked DECIMAL(10,1) DEFAULT NULL,
  caught INT DEFAULT NULL,
  stop_visited INT DEFAULT NULL,
  total_xp BIGINT DEFAULT NULL,
  stardust BIGINT DEFAULT NULL,
  username VARCHAR(100) DEFAULT NULL,
  level INT DEFAULT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  entry_name VARCHAR(100) DEFAULT NULL,
  uploaded_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) DEFAULT '0',
  PRIMARY KEY (id),
  KEY idx_stats_username_created (username, is_deleted, created_at)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
