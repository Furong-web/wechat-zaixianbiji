# 自律小筑 - 项目说明书

## 一、项目概述

| 项目属性 | 说明 |
|---------|------|
| **项目名称** | 自律小筑 |
| **项目类型** | 微信小程序 |
| **核心定位** | 专注自律打卡的本地笔记管理工具 |
| **数据存储** | 纯本地存储（LocalStorage） |

---

## 二、技术栈

| 类别 | 技术 | 说明 |
|------|------|------|
| **前端框架** | 微信小程序原生框架 | MINA架构 |
| **UI组件库** | Vant Weapp | v1.11.7 |
| **数据存储** | LocalStorage | 小程序本地缓存 |
| **后端服务** | 无 | 纯本地存储，无需后端 |

---

## 三、功能模块介绍

### 1. 首页模块
- **日历打卡**：月历视图展示，支持切换月份，今日打卡状态显示
- **统计数据**：累计打卡次数、连续打卡天数
- **数据图表**：柱状图/折线图/饼图展示近期打卡分布
- **每日提醒**：未打卡时弹出提醒弹窗
- **每日肯定语**：展示励志语录

### 2. 笔记管理模块
- **笔记列表**：活跃/归档/回收站三Tab切换
- **分类管理**：增删改分类，支持颜色标记
- **搜索功能**：标题/内容关键词搜索，高亮匹配
- **批量操作**：批量选择、归档、删除
- **导出功能**：支持 Word/Markdown/Text/JSON 格式导出
- **置顶/归档**：笔记状态管理

### 3. 心情记录模块
- **今日心情**：选择表情记录心情，可附加文字
- **随机名言**：励志语录展示与刷新
- **历史记录**：查看历史心情数据

### 4. 随程计划模块
- **时间轴展示**：以时间轴形式展示计划
- **月份导航**：按月查看和切换
- **计划管理**：添加、查看、展开/收起详情

### 5. 个人中心
- **用户信息**：登录/退出
- **数据统计**：笔记总数、活跃/归档/回收站数量
- **打卡记录**：累计打卡、连续天数
- **导出历史**：查看历史导出记录

---

## 四、数据库表结构

数据以 JSON 形式存储在小程序本地缓存中，主要数据结构如下：

| 存储Key | 数据类型 | 说明 |
|---------|---------|------|
| `notes` | Array | 笔记列表 |
| `categories` | Array | 分类列表 |
| `moods` | Array | 心情记录 |
| `checkins` | Object | 打卡记录 {日期: true} |
| `user_auth` | Object | 用户认证信息 |
| `operation_logs` | Array | 操作日志 |

### 笔记表 (notes)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 笔记唯一标识 |
| title | String | 笔记标题 |
| content | String | 笔记内容 |
| category | String | 所属分类 |
| images | Array | 图片列表 |
| pinned | Boolean | 是否置顶 |
| status | String | 状态：active/archived/deleted |
| isDeleted | Boolean | 是否删除 |
| createdAt | Number | 创建时间戳 |
| updatedAt | Number | 更新时间戳 |
| owner | String | 所有者手机号 |
| tags | Array | 标签列表 |
| history | Array | 版本历史 |
| sharedWith | Array | 协作用户 |

### 分类表 (categories)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 分类唯一标识 |
| name | String | 分类名称 |
| color | String | 分类颜色 |
| createdAt | Number | 创建时间戳 |

### 心情表 (moods)

| 字段 | 类型 | 说明 |
|------|------|------|
| id | String | 记录唯一标识 |
| emoji | String | 心情表情 |
| note | String | 心情备注 |
| date | Number | 记录日期时间戳 |

### 打卡表 (checkins)

| 字段 | 类型 | 说明 |
|------|------|------|
| key | String | 日期字符串（格式：YYYY-MM-DD） |
| value | Boolean | 是否已打卡 |

---

## 五、运行说明

### 环境要求
- 微信开发者工具（最新版）
- 微信小程序 AppID

### 运行步骤

1. **克隆/下载项目**
   ```bash
   git clone <项目地址>
   cd mini-program
   ```

2. **导入项目**
   - 打开微信开发者工具
   - 点击"导入项目"
   - 选择项目目录
   - 填写 AppID

3. **安装依赖**
   ```bash
   npm install
   ```

4. **编译运行**
   - 在微信开发者工具中点击"编译"
   - 即可在模拟器中预览效果

---

## 六、后端 API 接口文档

本项目为**纯本地存储**，无远程 API 调用。所有数据操作通过 `app.js` 中封装的方法实现：

### 核心接口列表

| 方法名 | 功能 | 参数 | 返回值 |
|--------|------|------|--------|
| `getNotes()` | 获取所有笔记 | 无 | Array |
| `saveNote(note)` | 创建笔记 | note: Object | Object |
| `updateNote(id, data)` | 更新笔记 | id: String, data: Object | Object |
| `deleteNote(id)` | 删除笔记 | id: String | Boolean |
| `permanentDelete(id)` | 永久删除 | id: String | Boolean |
| `togglePin(id)` | 切换置顶 | id: String | Object |
| `toggleArchive(id)` | 切换归档 | id: String | Object |
| `getCategories()` | 获取分类 | 无 | Array |
| `getMoods()` | 获取心情记录 | 无 | Array |
| `saveMood(mood)` | 保存心情 | mood: Object | Object |
| `checkinToday()` | 今日打卡 | 无 | Boolean |
| `isTodayCheckedIn()` | 检查打卡状态 | 无 | Boolean |
| `getCheckinStats()` | 获取打卡统计 | 无 | Object |

### 调用示例

```javascript
const app = getApp();

// 获取所有笔记
const notes = app.getNotes();

// 创建笔记
app.saveNote({
  title: '新笔记',
  content: '内容',
  category: '工作'
});

// 今日打卡
app.checkinToday();
```
