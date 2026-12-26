USE `small_business_owner`;

ALTER TABLE `users`
  ADD COLUMN `phone` VARCHAR(15) NULL DEFAULT NULL
    COMMENT 'Optional 10-digit phone number starting with 0, stored without spaces'
    AFTER `email`;