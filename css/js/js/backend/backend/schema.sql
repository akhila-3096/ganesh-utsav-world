-- GANESH UTSAV WORLD — MySQL schema
CREATE DATABASE IF NOT EXISTS ganesh_utsav_world
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ganesh_utsav_world;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  points INT NOT NULL DEFAULT 0,
  coins INT NOT NULL DEFAULT 0,
  stars INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS scores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  game_id VARCHAR(30) NOT NULL,
  points INT NOT NULL DEFAULT 0,
  stars TINYINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_scores_user (user_id),
  INDEX idx_scores_date (created_at)
);

CREATE TABLE IF NOT EXISTS badges (
  user_id INT NOT NULL,
  badge_id VARCHAR(30) NOT NULL,
  awarded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, badge_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create the admin account after installing requirements:
--   python3 -c "from werkzeug.security import generate_password_hash; print(generate_password_hash('admin123'))"
-- then insert it with the printed hash:
-- INSERT INTO users (name, email, password_hash, is_admin)
-- VALUES ('Admin', 'admin@ganeshutsav.world', '<paste-hash-here>', 1);
