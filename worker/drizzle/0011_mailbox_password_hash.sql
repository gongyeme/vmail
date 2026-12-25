-- 临时邮箱自设密码：PBKDF2-SHA256 哈希；为空表示未设密码（沿用签名凭证恢复）
ALTER TABLE mailboxes ADD COLUMN password_hash TEXT;
