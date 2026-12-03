-- 数据库种子数据
-- 注意：在实际使用前请修改密码哈希值

-- 清空表数据（谨慎操作）
-- DELETE FROM notes;
-- DELETE FROM categories;
-- DELETE FROM users;

-- 插入测试用户（密码：见对应 bcrypt 哈希（示例账户））
INSERT INTO users (username, email, password, bio) VALUES
('testuser', 'test@example.com', '$2a$10$ZQsTtLsFBs4BnJmFJXmd0eIkKui09buk0xyBqELZvxP.ZgQnX4w06', '测试用户'),
('alice', 'alice@example.com', '$2a$10$ZQsTtLsFBs4BnJmFJXmd0eIkKui09buk0xyBqELZvxP.ZgQnX4w06', '爱丽丝的账户'),
('bob', 'bob@example.com', '$2a$10$ZQsTtLsFBs4BnJmFJXmd0eIkKui09buk0xyBqELZvxP.ZgQnX4w06', '鲍勃的账户')
ON CONFLICT(username) DO NOTHING;

-- 插入测试笔记
INSERT INTO notes (title, content, user_id, category_id, is_pinned, tags, word_count) VALUES
('欢迎使用笔记系统', '这是一个示例笔记，欢迎使用我们的笔记系统！你可以在这里记录你的想法、计划和工作内容。', 1, 5, 1, '欢迎,介绍,示例', 25),
('项目计划', '1. 需求分析\n2. 系统设计\n3. 开发实现\n4. 测试验收\n5. 部署上线', 1, 1, 1, '项目,计划,工作', — 21),
('学习笔记：Node.js', 'Node.js 是一个基于 Chrome V8 引擎的 JavaScript 运行环境。它使用了一个事件驱动、非阻塞式 I/O 的模型，使其轻量又高效。', 1, 2, 0, 'Node.js,JavaScript,学习', 28),
('购物清单', '- 牛奶\n- 面包\n- 鸡蛋\n- 水果\n- 蔬菜', 2, 3, 0, '购物,生活,清单', 10),
('周末计划', '周末想去公园散步，然后看一场电影，晚上和朋友聚餐。', 2, 3, 0, '周末,计划,生活', 16),
('编程技巧', '1. 保持代码简洁\n2. 多写注释\n3. 定期重构\n4. 单元测试', 1, 2, 0, '编程,技巧,学习', 18),
('会议记录', '主题：项目进展汇报\n时间：2024-03-20 14:00\n参会人员：张三、李四、王五\n主要内容：讨论第一阶段完成情况，部署第二阶段任务。', 3, 1, 0, '会议,工作,记录', 35),
('读书笔记：《JavaScript高级程序设计》', '这是一本非常全面的JavaScript书籍，涵盖了从基础到高级的所有内容。', 3, 2, 1, '读书,JavaScript,学习', 22),
('健康建议', '1. 每天至少喝8杯水\n2. 保持规律作息\n3. 适当运动\n4. 均衡饮食', 2, 3, 0, '健康,生活,建议', 20),
('旅行计划', '目的地：云南\n时间：5天4夜\n预算：5000元\n行程安排：昆明-大理-丽江', 1, 3, 0, '旅行,计划,生活', 23)
ON CONFLICT DO NOTHING;

-- 更新笔记统计信息
UPDATE notes n
SET word_count = (
  SELECT LENGTH(content) - LENGTH(REPLACE(content, ' ', '')) + 1
  FROM notes WHERE id = n.id
)
WHERE word_count = 0;

-- 创建用户活动记录（模拟）
INSERT INTO notes (title, content, user_id, category_id, created_at) 
SELECT 
  '日记 ' || DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL n DAY), '%m-%d'),
  CONCAT('这是', DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL n DAY), '%Y年%m月%d日'), '的日记。'),
  1 + MOD(n, 3),
  3 + MOD(n, 3),
  DATE_SUB(CURDATE(), INTERVAL n DAY)
FROM (
  SELECT 0 as n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4
  UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9
) days
ON CONFLICT DO NOTHING;