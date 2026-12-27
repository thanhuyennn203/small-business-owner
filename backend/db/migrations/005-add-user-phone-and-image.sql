-- SBO-78: Add optional phone and image columns to users

USE `small_business_owner`;

ALTER TABLE `users`
  ADD COLUMN `phone` VARCHAR(15) NULL DEFAULT NULL
    COMMENT 'Optional 10-digit phone number starting with 0, stored without spaces'
    AFTER `email`,
  ADD COLUMN `image` VARCHAR(255) NULL DEFAULT NULL
    COMMENT 'Optional path/URL of the user profile image, e.g. /uploads/users/<uuid>.jpg'
    AFTER `phone`;
