-- 历史邮箱台账：所有创建过的邮箱地址履历长期留存。
-- 手动删除/释放仅在本表标记 released，不清记录；地址可被重新注册。
CREATE TABLE IF NOT EXISTS `mailbox_history` (
  `address` TEXT PRIMARY KEY NOT NULL,
  `domain` TEXT NOT NULL,
  `user_id` TEXT,
  `status` TEXT NOT NULL DEFAULT 'released',
  `created_at` INTEGER NOT NULL,
  `released_at` INTEGER,
  `last_message_at` INTEGER
);
CREATE INDEX IF NOT EXISTS `idx_mailbox_history_user` ON `mailbox_history` (`user_id`, `created_at`);
