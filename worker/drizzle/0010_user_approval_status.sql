-- 用户准入状态：pending=待管理员批准, active=已批准可用
-- 封禁仍沿用 auth_user.banned 列
ALTER TABLE auth_user ADD COLUMN status TEXT NOT NULL DEFAULT 'pending';
UPDATE auth_user SET status = 'active' WHERE role = 'admin';
CREATE INDEX auth_user_status ON auth_user(status);
