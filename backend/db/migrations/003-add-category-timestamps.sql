-- Migration 003: add created_at and updated_at to categories.
-- Run ONCE on a database that already ran migration 002. MySQL 8.0.13+.

USE `small_business_owner`;

ALTER TABLE `categories`
  ADD COLUMN `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'When the category was created',
  ADD COLUMN `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last time the category was modified (auto-update on change, including delete and restore)';

-- Check the result
-- DESCRIBE categories;
-- SELECT id, code, name, created_at, updated_at FROM categories;