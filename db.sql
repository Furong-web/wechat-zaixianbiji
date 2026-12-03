-- =============================================
-- 微信小程序笔记系统 - 数据库初始化脚本
-- =============================================
-- 使用方法：
--   1. 创建数据库：CREATE DATABASE note_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--   2. 导入脚本：mysql -u root -p note_system < db.sql
-- =============================================

-- 设置字符集
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- =============================================
-- 1. 用户表
-- =============================================
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT COMMENT '用户ID',
  username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
  email VARCHAR(100) NOT NULL UNIQUE COMMENT '邮箱地址',
  password VARCHAR(255) NOT NULL COMMENT '加密密码',
  role ENUM('user', 'admin') DEFAULT 'user' NOT NULL COMMENT '角色：user普通用户, admin管理员',
  is_active BOOLEAN DEFAULT TRUE COMMENT '账户是否激活',
  last_login TIMESTAMP NULL COMMENT '最后登录时间',
  profile_picture VARCHAR(255) COMMENT '头像URL',
  bio TEXT COMMENT '个人简介',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_username (username),
  INDEX idx_email (email),
  INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';


-- =============================================
-- 2. 分类表
-- =============================================
CREATE TABLE IF NOT EXISTS categories (
  id INT PRIMARY KEY AUTO_INCREMENT COMMENT '分类ID',
  name VARCHAR(100) NOT NULL UNIQUE COMMENT '分类名称',
  description TEXT COMMENT '分类描述',
  color VARCHAR(7) DEFAULT '#07c160' COMMENT '分类颜色（#RRGGBB）',
  icon VARCHAR(50) COMMENT '分类图标',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='分类表';


-- =============================================
-- 3. 笔记表
-- =============================================
CREATE TABLE IF NOT EXISTS notes (
  id INT PRIMARY KEY AUTO_INCREMENT COMMENT '笔记ID',
  title VARCHAR(255) NOT NULL COMMENT '笔记标题',
  content TEXT NOT NULL COMMENT '笔记内容',
  user_id INT NOT NULL COMMENT '所属用户ID',
  category_id INT COMMENT '分类ID',
  is_pinned BOOLEAN DEFAULT FALSE COMMENT '是否置顶',
  is_archived BOOLEAN DEFAULT FALSE COMMENT '是否归档',
  is_public BOOLEAN DEFAULT FALSE COMMENT '是否公开',
  tags VARCHAR(500) COMMENT '标签（逗号分隔）',
  word_count INT DEFAULT 0 COMMENT '字数统计',
  view_count INT DEFAULT 0 COMMENT '查看次数',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='笔记表';


-- =============================================
-- 4. 插入默认分类
-- =============================================
INSERT INTO categories (name, description, color, icon) VALUES
('工作', '与工作相关的笔记', '#4285f4', 'work'),
('学习', '学习笔记', '#ea4335', 'study'),
('生活', '日常生活记录', '#34a853', 'life'),
('想法', '灵感和想法', '#fbbc05', 'idea'),
('其他', '其他分类', '#999999', 'other')
ON DUPLICATE KEY UPDATE name = name;


-- =============================================
-- 5. 创建视图：用户笔记统计
-- =============================================
CREATE OR REPLACE VIEW user_note_stats AS
SELECT 
  u.id AS user_id,
  u.username,
  COUNT(n.id) AS total_notes,
  COUNT(CASE WHEN n.is_pinned = 1 THEN 1 END) AS pinned_notes,
  COUNT(CASE WHEN n.is_archived = 1 THEN 1 END) AS archived_notes,
  COUNT(CASE WHEN DATE(n.created_at) = CURDATE() THEN 1 END) AS today_notes,
  COALESCE(SUM(n.word_count), 0) AS total_words
FROM users u
LEFT JOIN notes n ON u.id = n.user_id AND n.is_archived = 0
GROUP BY u.id, u.username;


SET FOREIGN_KEY_CHECKS = 1;