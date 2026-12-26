-- 账号登录体系：邮箱+密码 → 用户名+密码
-- username 为登录名（可空，兼容历史账号）；email 列保留为内部唯一占位键。
ALTER TABLE auth_user ADD COLUMN username TEXT;
CREATE UNIQUE INDEX auth_user_username ON auth_user(username);

-- 历史管理员回填用户名 dapa（沿用原密码，auth_account 记录不动）。
UPDATE auth_user SET username = 'dapa' WHERE role = 'admin' AND username IS NULL;
