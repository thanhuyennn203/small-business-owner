-- SBO-41: Store ingredient soft-delete metadata

ALTER TABLE ingredients
    ADD COLUMN last_quantity DECIMAL(10,2) NULL DEFAULT NULL
        COMMENT 'Stock quantity immediately before deletion',

    ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL
        COMMENT 'Time of the latest deletion',

    ADD COLUMN deleted_by INT NULL DEFAULT NULL
        COMMENT 'User who deleted the ingredient',

    ADD CONSTRAINT fk_ingredients_deleted_by
        FOREIGN KEY (deleted_by)
        REFERENCES users(id)
        ON DELETE RESTRICT;