# 使用 Navicat 配置 MySQL 数据库

## 🗄️ 第一步：连接 MySQL 服务器

1. **打开 Navicat**
2. **点击「连接」** → **选择「MySQL」**
3. **填写连接信息**：
   - 连接名：`本地MySQL`（可自定义）
   - 主机名/IP地址：`localhost` 或 `127.0.0.1`
   - 端口：`3306`
   - 用户名：`root`
   - 密码：`your_mysql_password`

4. **测试连接**：点击「连接测试」
5. **保存连接**：点击「确定」

## 📊 第二步：创建数据库

1. **右键点击连接** → **新建数据库**
2. **设置数据库属性**：
   - 数据库名：`note_system`
   - 字符集：`utf8mb4`
   - 排序规则：`utf8mb4_unicode_ci`
3. **点击「确定」** 创建数据库

## 📝 第三步：导入数据库结构

### 方法1：直接运行SQL文件
1. **右键点击 `note_system` 数据库** → **运行SQL文件**
2. **选择文件**：浏览到 `d:/桌面/note-system-weapp/db/schema.sql`
3. **编码**：选择 `UTF-8`
4. **点击「开始」** 执行SQL脚本

### 方法2：复制粘贴SQL内容
1. **打开SQL文件**：`d:/桌面/note-system-weapp/db/schema.sql`
2. **全选** SQL内容（Ctrl+A）
3. **打开Navicat的查询编辑器**：
   - 右键点击 `note_system` 数据库 → **新建查询**
4. **粘贴SQL代码**
5. **点击「运行」** 按钮（或按F9）

## ✅ 第四步：验证导入结果

1. **刷新数据库**：右键点击 `note_system` → **刷新**
2. **查看创建的表**：
   - 展开 `note_system` → **表**
   - 应该看到：`users`、`categories`、`notes`

3. **查看表数据**：
   - 双击 `users` 表，查看是否有 `admin` 和 `testuser` 用户
   - 双击 `categories` 表，查看默认分类

## 🔧 第五步：验证数据库配置

### 检查 `.env` 文件配置
确保 `d:/桌面/note-system-weapp/backend/.env` 文件包含：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=note_system
```

## 🚀 第六步：启动后端服务器

```bash
cd backend
npm run dev
```

服务器将在 **http://localhost:3005** 启动。

## 🔍 第七步：测试连接

### 1. 测试数据库连接
在 Navicat 中：
- 右键点击 `note_system` → **对象信息**
- 查看表数量和记录数

### 2. 测试API接口
打开浏览器访问：
.#### 如果数据库导入失败，请检查：

1. **MySQL服务未启动**
   - 打开「服务」应用（services.msc）
   - 查找 `MySQL80` 或 `MySQL` 服务
   - 右键 → **启动**

2. **密码错误**
   - 在 Navicat 中编辑连接
   - 使用正确的 MySQL root 密码

3. **端口冲突**
   - 检查 MySQL 是否运行在 3306 端口
   - 可以在 Navicat 连接属性中查看端口

4. **SQL语法错误**
   - Navicat 会显示具体的错误信息
   - 检查 `schema.sql` 文件是否有语法错误

## 📱 第八步：启动微信小程序

1. **打开微信开发者工具**
2. **导入项目**：选择 `mini-program` 目录
3. **确保配置正确**：
   - 检查 `app.js` 中的 `baseUrl: 'http://localhost:3005'`
4. **编译运行**

## 🔐 默认登录账户

| 用户名 | 密码 | 角色 | 说明 |
|--------|------|------|------|
| admin | your_mysql_password | 管理员 | 系统管理员账户 |
| testuser | Test@1234 | 普通用户 | 测试用账户 |

## 💡 小技巧

1. **备份数据库**：右键数据库 → **转储SQL文件** → **结构和数据**
2. **导入数据**：右键数据库 → **运行SQL文件**
3. **查看连接状态**：工具 → **服务器监控**
4. **优化查询**：使用「查询分析器」分析SQL性能

## 🆘 需要帮助？

如果在 Navicat 中遇到问题：
1. **查看错误日志**：工具 → **日志文件**
2. **检查连接状态**：工具 → **服务器监控**
3. **重置连接**：删除连接后重新创建