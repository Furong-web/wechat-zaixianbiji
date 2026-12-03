-- 脚本用于配置note_system数据库
-- 运行方式: mysql -u root -p < setup_mysql.sql

-- 创建数据库
CREATE DATABASE IF NOT EXISTS note_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 切换到新数据库
USE note_system;

-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') DEFAULT 'user' NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMP NULL,
  profile_picture VARCHAR(255),
  bio TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_username (username),
  INDEX idx_email (email),
  INDEX idx_role (role)
);

-- 创建分类表
CREATE TABLE IF NOT EXISTS categories (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  color VARCHAR(7) DEFAULT '#07c160',
  icon VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_name (name)
);

-- 创建笔记表
CREATE TABLE IF NOT EXISTS notes (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  user_id INT NOT NULL,
  category_id INT,
  is_pinned BOOLEAN DEFAULT FALSE,
  is_archived BOOLEAN DEFAULT FALSE,
  is_public BOOLEAN DEFAULT FALSE,
  tags VARCHAR(500),
  word_count INT DEFAULT 0,
  view_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  INDEX idx_user_id (user_id),
  INDEX idx_category_id (category_id),
  INDEX idx_is_pinned (is_pinned),
  INDEX idx_is_archived (is_archived),
  INDEX idx_is_public (is_public),
  INDEX idx_created_at (created_at),
  INDEX idx_user_pinned (user_id, is_pinned),
  FULLTEXT INDEX ft_search (title, content, tags)
);

-- 插入默认分类
INSERT INTO categories (name, description, color, icon) VALUES
('工作', '与工作相关的笔记', '#4285f4', '💼'),
('学习', '学习笔记', '#ea4335', '📚'),
('生活', '日常生活记录', '#34a853', '🏠'),
('想法', '灵感和想法', '#fbbc05', '💡'),
('其他', '其他分类', '#999999', '📝')
ON DUPLICATE KEY UPDATE name=name;

-- 插入管理员用户 (密码: your_mysql_password)
INSERT INTO users (username, email, password, role, bio) VALUES
('admin', 'admin@notesystem.com', '$2a$10$/20.IZrhBCCvJTkVRV96yOOoCDpCtJ0GgkYLNqTx4WblAD7KspZ6G', 'admin', '系统管理员')
ON DUPLICATE KEY UPDATE username=username;

-- 创建测试用户 (密码: 见对应 bcrypt 哈希（示例账户）)
INSERT INTO users (username, email, password, bio) VALUES
('testuser', 'test@notesystem.com', '$2a$10$xaRUtYQf8W4IZJZUmgfWVuEMZgdkOypyVe3qCV/63tf8fweHdJue6', '测试用户')
ON DUPLICATE KEY UPDATE username=username;

-- 显示创建的表
SHOW TABLES;

-- 显示表结构
DESCRIBE users;
DESCRIBE categories;
DESCRIBE notes;

-- 显示插入的数据
SELECT 'Users:' as TableName, COUNT(*) as Count FROM users
UNION ALL
SELECT 'Categories:', COUNT(*) FROM categories
UNION ALL
SELECT 'Notes:', COUNT(*) FROM notes;