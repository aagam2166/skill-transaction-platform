ALTER TABLE users
ADD COLUMN profile_pic VARCHAR(255) DEFAULT '',
ADD COLUMN bio TEXT;

ALTER TABLE users
ADD COLUMN refresh_token TEXT;

DESCRIBE users;

SELECT id, username, password FROM users WHERE id = 4;