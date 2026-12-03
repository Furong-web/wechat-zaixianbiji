# 自律小筑 · 在线笔记（微信小程序）

微信小程序课程大作业：**自律小筑**——打卡 + 笔记 + 心情 + 计划管理。
小程序端采用**纯本地存储（wx.Storage）**，下载后无需后端即可直接运行；仓库同时附带可选的 Node.js + MySQL 后端源码，供扩展学习使用。

---

## 一、目录结构

```
wechat-zaixianbiji/
├─ mini-program/          # 微信小程序源码（可直接导入运行）
│  ├─ pages/              # 首页、笔记、心情、随程、我的等页面
│  ├─ components/         # note-card、note-form 自定义组件
│  ├─ images/             # 图标与图片资源
│  ├─ utils/              # 请求工具
│  ├─ miniprogram_npm/    # 已构建好的 Vant Weapp 组件（随仓库附带）
│  └─ project.config.json # 小程序项目配置（含 AppID）
├─ server/                # 可选后端：Express + Sequelize + MySQL
│  ├─ routes/ models/ middleware/ config/ utils/
│  ├─ .env.example        # 环境变量模板
│  ├─ setup_mysql.sql     # 数据库初始化脚本
│  └─ start.bat           # Windows 一键启动脚本
├─ db/                    # schema.sql / seeds.sql
├─ db.sql                 # 完整建表 + 种子数据
├─ docs/                  # 项目说明书、演示录屏
└─ project.config.json    # 根目录项目配置
```

---

## 二、方式 A：直接运行小程序（推荐，零后端）

1. 安装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。
2. 打开开发者工具 → **导入项目** → 项目目录选择本仓库的 `mini-program/` 目录。
3. 配置里使用游客 AppID `touristappid`，可直接编译；如需正式账号，把 `project.config.json` 中的 `appid` 换成你自己的小程序 AppID。
4. 点击「编译」即可运行。仓库已附带 `miniprogram_npm/`，Vant 组件可直接使用，无需先构建 npm。

> 数据保存在小程序本地缓存中（notes / categories / moods / checkins 等），清除缓存会重置数据。

如果修改或删除了 `miniprogram_npm/`，在 `mini-program/` 下执行：

```bash
npm install
```

然后在微信开发者工具菜单：**工具 → 构建 npm**，再重新编译。

---

## 三、方式 B：启动可选后端（Express + MySQL）

小程序主体不依赖后端；以下步骤仅用于运行 `server/` 中的 API 服务。

### 1. 准备环境

- Node.js ≥ 16
- MySQL ≥ 5.7（或 8.0）

### 2. 初始化数据库

```bash
# 登录 MySQL 后执行
CREATE DATABASE note_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

然后导入 `db.sql`：

```bash
mysql -u root -p note_system < db.sql
```

也可使用 `server/setup_mysql.sql` 或 `db/schema.sql` + `db/seeds.sql`。

### 3. 配置环境变量

复制 `server/.env.example` 为 `server/.env`，按本机情况修改：

```ini
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的MySQL密码
DB_NAME=note_system
JWT_SECRET=自定义密钥
PORT=3000
```

> 出于安全考虑，真实的 `.env` 未上传到 GitHub，仓库只保留 `.env.example` 模板。

### 4. 安装依赖并启动

```bash
cd server
npm install
npm start
```

Windows 用户也可双击仓库根目录的 `启动后端.bat`。

启动成功标志：终端输出「数据库连接成功」和 `服务器运行在 http://localhost:3000`。
健康检查地址：<http://localhost:3000/health>。

### 5. 真机调试提示

小程序端若要调用后端接口，需把 `localhost` 改为电脑的局域网 IP，并在微信开发者工具中勾选
「不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书」。
手机与电脑需处于同一 Wi-Fi，并放行防火墙的 3000 端口。

---

## 四、常见问题

| 问题 | 解决 |
|---|---|
| 导入后提示 AppID 无效 | 改用测试号，或在 `project.config.json` 中换成自己的 AppID |
| Vant 组件找不到 | 执行「工具 → 构建 npm」，或保留仓库自带的 `miniprogram_npm/` |
| 后端启动报数据库连接失败 | 检查 MySQL 是否启动、`.env` 中密码/库名是否正确、`db.sql` 是否已导入 |
| 端口被占用 | 修改 `server/.env` 中的 `PORT`（默认 3000） |
| 提示 404 / 接口不存在 | 确认请求前缀为 `/api`，如 `/api/auth/login` |

---

## 五、其他资料

- `docs/项目说明书.md`：功能模块、数据结构与 API 说明
- `docs/演示录屏.mp4`：项目运行演示视频

---

**技术栈**：微信小程序原生框架 + Vant Weapp + LocalStorage；可选 Express + Sequelize + MySQL + JWT。
