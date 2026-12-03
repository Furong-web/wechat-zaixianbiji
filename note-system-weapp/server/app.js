// app.js - 主应用文件
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { sequelize } = require('./config/database');
const responseHelper = require('./utils/response');
const authRoutes = require('./routes/auth');
const noteRoutes = require('./routes/notes');
const categoryRoutes = require('./routes/categories');

const app = express();
const PORT = process.env.PORT || 3000;

// 数据库连接测试
sequelize.authenticate()
  .then(() => {
    console.log('数据库连接成功');
    // 同步数据库模型
    return sequelize.sync({ alter: true });
  })
  .then(() => {
    console.log('数据库模型同步成功');
  })
  .catch(err => {
    console.error('数据库连接失败:', err);
  });

// 安全中间件
app.use(helmet());

// CORS配置
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true
}));

// 请求日志
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// 请求频率限制
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    code: 429,
    message: '请求过于频繁，请稍后再试',
    data: null
  }
});
app.use('/api/', limiter);

// 请求体解析
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 健康检查
app.get('/health', (req, res) => {
  res.status(200).json({
    code: 200,
    message: 'success',
    data: {
      timestamp: new Date(),
      uptime: process.uptime()
    }
  });
});

// API路由
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/categories', categoryRoutes);

// 404处理
app.use('*', (req, res) => {
  res.status(404).json(responseHelper.notFound('API端点不存在'));
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);

  // JWT认证错误
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json(responseHelper.unauthorized('无效或过期的令牌'));
  }

  // 验证错误
  if (err.name === 'ValidationError') {
    return res.status(400).json(responseHelper.fail(err.message));
  }

  // 数据库错误
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    return res.status(400).json(
      responseHelper.fail(err.errors.map(e => e.message).join(', '))
    );
  }

  // 默认错误
  res.status(err.status || 500).json(
    responseHelper.serverError(
      process.env.NODE_ENV === 'production' ? '服务器内部错误' : err.message
    )
  );
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
  console.log(`环境: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;