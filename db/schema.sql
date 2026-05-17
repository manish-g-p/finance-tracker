-- ============================================================
--  Finance Tracker Database Schema (MySQL)
-- ============================================================

CREATE DATABASE IF NOT EXISTS finance_tracker;
USE finance_tracker;

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(100)        NOT NULL,
  email        VARCHAR(150)        NOT NULL UNIQUE,
  password     VARCHAR(255)        NOT NULL,
  created_at   TIMESTAMP           DEFAULT CURRENT_TIMESTAMP
);

-- ── Categories ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT                 NOT NULL,
  name         VARCHAR(100)        NOT NULL,
  type         ENUM('income','expense') NOT NULL,
  color        VARCHAR(7)          DEFAULT '#6366f1',
  icon         VARCHAR(50)         DEFAULT '💰',
  created_at   TIMESTAMP           DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Accounts ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS accounts (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT                 NOT NULL,
  name         VARCHAR(100)        NOT NULL,
  type         ENUM('cash','bank','credit','investment') NOT NULL DEFAULT 'bank',
  balance      DECIMAL(12,2)       NOT NULL DEFAULT 0.00,
  currency     VARCHAR(10)         DEFAULT 'USD',
  created_at   TIMESTAMP           DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Transactions ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT                 NOT NULL,
  account_id   INT                 NOT NULL,
  category_id  INT,
  type         ENUM('income','expense') NOT NULL,
  amount       DECIMAL(12,2)       NOT NULL,
  description  VARCHAR(255)        NOT NULL,
  date         DATE                NOT NULL,
  created_at   TIMESTAMP           DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)     REFERENCES users(id)       ON DELETE CASCADE,
  FOREIGN KEY (account_id)  REFERENCES accounts(id)    ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id)  ON DELETE SET NULL
);

-- ── Seed: default categories (inserted per user via API) ─────
-- (No global seed needed; default categories are created on register)
