ALTER TABLE `users` ADD `is_bot` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `bot_owner_id` text;--> statement-breakpoint
ALTER TABLE `users` ADD `bot_token_hash` text;--> statement-breakpoint
CREATE INDEX `users_bot_owner_idx` ON `users` (`bot_owner_id`);--> statement-breakpoint
CREATE INDEX `users_bot_token_hash_idx` ON `users` (`bot_token_hash`);