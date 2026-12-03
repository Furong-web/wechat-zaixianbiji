# MySQL 安装和配置指南

## 🔧 第一步：安装 MySQL

### 选项1：使用 MySQL Installer（推荐）
1. 下载 [MySQL Installer for Windows](https://dev.mysql.com/downloads/mysql/)
2. 运行安装程序，选择 "Developer Default"
3. 设置 root 密码（自己设定，稍后写入 `server/.env`）
4. 完成安装

### 选项2：使用 XAMPP/WAMP（简单）
1. 下载 [XAMPP](https://www.apachefriends.org/) 或 [WAMP](http://www.wampserver.com/)
2. 安装并启动 MySQL 服务
3. 默认用户名：`root`，密码为空

## 📊 第二步：配置数据库

### 方法1：使用 SQL 脚本
```bash
# 进入后端目录
cd 仓库根目录

# 先创建数据库：CREATE DATABASE note_system CHARACTER SET utf8mb4;
# 再导入完整脚本
mysql -u root -p note_system < db.sql

# 或交互式导入
mysql -u root -p
# 然后执行：source db/schema.sql
```

### 方法2：使用 MySQL Workbench
1. 打开 MySQL Workbench
2. 连接到 localhost:3306（用户：root，密码：你设置的 root 密码）
3. 执行 `db/schema.sql` 文件内容

## ⚙️ 第三步：配置环境变量

确保 `server/.env` 文件包含正确的数据库配置：
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=note_system
```

## 🚀 第四步：启动后端服务器

```bash
cd server
npm install     # 确保依赖已安装
npm start       # 启动开发服务器
```

服务器将在 **http://localhost:3000** 启动。

## 🔍 第五步：测试连接

1. **测试数据库连接**：
   ```bash
   mysql -u root -p -e "USE note_system; SHOW TABLES;"
   ```

2. **测试API接口**：
   - 打开浏览器访问：`http://localhost:3000/api/health`
   - 应返回包含 `code: 200` 的 JSON

## 🐛 常见问题解决

### 1. MySQL服务无法启动
```
错误：Access denied for user 'root'@'localhost'
```
**解决方案**：
```sql
-- 重置 root 密码
ALTER USER 'root'@'localhost' IDENTIFIED BY '你设置的root密码';
FLUSH PRIVILEGES;
```

### 2. 端口被占用
```
错误：Error: listen EADDRINUSE: address already in use :::3000
```
**解决方案**：
```bash
# 查找占用3000端口的进程
netstat -ano | findstr :3000
# 结束进程
taskkill /PID <进程ID> /F
```

### 3. Sequelize连接失败
```
错误：SequelizeAccessDeniedError: Access denied
```
**解决方案**：
1. 检查 `.env` 文件中的密码
2. 确保MySQL服务正在运行
3. 验证用户权限

### 4. 小程序无法连接
```
错误：request:fail unable to connect to server
```
**解决方案**：
1. 在小程序开发工具中，点击右上角 **详情**
2. 选择 **本地设置**
3. 勾选 **不校验合法域名、web-view（业务域名）、TLS版本**

## 📱 第六步：启动微信小程序

1. 打开 **微信开发者工具**
2. 导入项目：选择 `mini-program` 目录
3. 本项目的 `mini-program` 为本地存储版，无需配置后端地址
4. 编译运行

## 🔐 默认账户

| 用户名 | 密码 | 角色 |
|--------|------|------|
| admin | 见 db.sql 中的 bcrypt 哈希 | 管理员 |
| testuser | 见 db.sql 中的 bcrypt 哈希 | 普通用户 |

## 📊 数据库结构

- `users` - 用户表
- `categories` - 分类表  
- `notes` - 笔记表

详细表结构见 `db/schema.sql`。

## 🆘 需要帮助？

如果遇到问题：
1. 检查 MySQL 服务是否运行：`services.msc`
2. 查看后端日志：`cd server && npm start`
3. 查看小程序控制台错误信息