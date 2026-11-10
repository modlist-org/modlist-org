-- An organization-owned mod has no author. author_id becomes nullable by swapping the column instead of
-- rebuilding the table: DROP TABLE `mods` would cascade-delete every version, branch and collaborator on D1.
DROP INDEX `mods_author_idx`;--> statement-breakpoint
ALTER TABLE `mods` RENAME COLUMN `author_id` TO `author_id_old`;--> statement-breakpoint
ALTER TABLE `mods` ADD `author_id` text;--> statement-breakpoint
UPDATE `mods` SET `author_id` = `author_id_old` WHERE `organization_id` IS NULL;--> statement-breakpoint
ALTER TABLE `mods` DROP COLUMN `author_id_old`;--> statement-breakpoint
CREATE INDEX `mods_author_idx` ON `mods` (`author_id`);
