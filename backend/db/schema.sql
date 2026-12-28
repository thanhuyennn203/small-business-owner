CREATE DATABASE IF NOT EXISTS `small_business_owner`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE `small_business_owner`;

CREATE TABLE `users` (
  `id` int PRIMARY KEY AUTO_INCREMENT COMMENT 'Unique user ID',
  `name` varchar(100) NOT NULL COMMENT 'Display name, e.g. Sarah',
  `email` varchar(255) UNIQUE NOT NULL COMMENT 'Login identifier. Must be unique (no duplicate registration)',
  `phone` varchar(15) DEFAULT NULL COMMENT 'Optional 10-digit phone number starting with 0, stored without spaces',
  `image` varchar(255) DEFAULT NULL COMMENT 'Optional path/URL of the user profile image, e.g. /uploads/users/<uuid>.jpg',
  `password` varchar(255) NOT NULL COMMENT 'bcrypt hash. NEVER store the plain-text password',
  `role` varchar(20) NOT NULL DEFAULT 'owner' COMMENT 'Allowed values: owner | staff. First registered user receives "owner"; subsequent users receive "staff". FE v1 does not gate screens or actions by role',
  `created_at` timestamp DEFAULT (CURRENT_TIMESTAMP) COMMENT 'Account creation time'
);

CREATE TABLE `categories` (
  `id` int PRIMARY KEY AUTO_INCREMENT COMMENT 'Unique category ID',
  `name` varchar(100) UNIQUE NOT NULL COMMENT 'Category name, e.g. Coffee, Dairy, Tea & Powder',
  `description` varchar(255) COMMENT 'Optional short description of the category, e.g. "Beans and ground coffee"',
  `image` varchar(255) COMMENT 'Optional path/URL of the category image, e.g. /uploads/categories/coffee.jpg'
);

CREATE TABLE `ingredients` (
  `id` int PRIMARY KEY AUTO_INCREMENT COMMENT 'Unique ingredient ID',
  `name` varchar(150) NOT NULL COMMENT 'Ingredient name, e.g. Coffee Beans, Fresh Milk',
  `category_id` int NOT NULL COMMENT 'FK to categories.id. Each ingredient belongs to exactly one category',
  `quantity` decimal(10,2) NOT NULL DEFAULT 0 COMMENT 'CURRENT amount in stock (in the unit below). Changes on every IN/OUT. Decimal allows values like 2.5 kg',
  `unit` varchar(20) NOT NULL COMMENT 'Unit of measure, e.g. kg, liters, bottles, pcs',
  `minimum_stock` decimal(10,2) NOT NULL DEFAULT 0 COMMENT 'Alert threshold set by the owner. If quantity <= minimum_stock, the item is Low Stock. Rarely changes',
  `image` varchar(255) COMMENT 'Optional path/URL of the ingredient image, e.g. /uploads/ingredients/coffee-beans.jpg',
  `is_deleted` boolean NOT NULL DEFAULT false COMMENT 'Soft delete flag. false = active, true = deleted (hidden from the app but the row and its history are kept). Set back to false to restore',
  `created_at` timestamp DEFAULT (CURRENT_TIMESTAMP) COMMENT 'When the ingredient was added',
  `updated_at` timestamp DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last time the ingredient was modified (auto-update on change)'
);

CREATE TABLE `stock_transactions` (
  `id` int PRIMARY KEY AUTO_INCREMENT COMMENT 'Unique transaction ID',
  `ingredient_id` int NOT NULL COMMENT 'FK to ingredients.id. One transaction affects exactly ONE ingredient',
  `user_id` int NOT NULL COMMENT 'FK to users.id. Who performed the action',
  `type` varchar(5) NOT NULL COMMENT 'Allowed values: IN | OUT | COUNT. IN = receive stock (adds to quantity). OUT = use/spoilage (subtracts from quantity). COUNT = real stock counted at closing time (sets quantity to the counted amount)',
  `quantity` decimal(10,2) NOT NULL COMMENT 'IN/OUT: amount changed, always POSITIVE; "type" decides whether to add or subtract. COUNT: the counted amount (>= 0), not the change',
  `quantity_before` decimal(10,2) NOT NULL COMMENT 'Ingredient stock just BEFORE this transaction. Set by the server, never by the client',
  `quantity_after` decimal(10,2) NOT NULL COMMENT 'Ingredient stock just AFTER this transaction. Set by the server. Equals ingredients.quantity for the latest row of an ingredient',
  `reason` varchar(30) NOT NULL COMMENT 'Fixed reason code. IN: purchase | other. OUT: usage | spoiled | other. COUNT: daily_count | correction',
  `note` varchar(255) COMMENT 'Optional free-text detail, e.g. "Delivery from Supplier A", "Bottle damaged". Required when reason = other. The reason code itself is in the reason column',
  `image` varchar(255) COMMENT 'Optional path/URL of a proof image, e.g. delivery receipt or photo of spoiled goods: /uploads/transactions/receipt-001.jpg',
  `created_at` timestamp DEFAULT (CURRENT_TIMESTAMP) COMMENT 'When the change happened'
);

CREATE INDEX `ingredients_index_0` ON `ingredients` (`name`);

CREATE INDEX `ingredients_index_1` ON `ingredients` (`category_id`);

CREATE INDEX `stock_transactions_index_2` ON `stock_transactions` (`ingredient_id`);

CREATE INDEX `stock_transactions_index_3` ON `stock_transactions` (`user_id`);

CREATE INDEX `stock_transactions_index_4` ON `stock_transactions` (`created_at`);

ALTER TABLE `users` COMMENT = 'Accounts that can log in. Auth uses JWT; logout only removes the token on the client, so no session/token table is needed.';

ALTER TABLE `categories` COMMENT = 'Groups ingredients. Used for the category filter: GET /api/ingredients?category_id=2';

ALTER TABLE `ingredients` COMMENT = 'Master list of ingredients together with their current stock level. Source for Dashboard, Search, Filter and Low Stock Alert. Rows are never physically deleted (see is_deleted).';

ALTER TABLE `stock_transactions` COMMENT = 'Stock history (audit log). Each row is one IN, OUT or COUNT event for one ingredient. Feeds Stock History page and Recent Stock Activities on Dashboard.';

ALTER TABLE `ingredients` ADD FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT;

ALTER TABLE `stock_transactions` ADD FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients` (`id`) ON DELETE RESTRICT;

ALTER TABLE `stock_transactions` ADD FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT;