// routes/auth.js - 认证路由
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const jwtService = require('../utils/jwt');
const hashService = require('../utils/hash');

/**
 * @route POST /api/auth/register
 * @desc 用户注册
 * @access Public
 */
router.post('/register', [
  body('username')
    .trim()
    .notEmpty().withMessage('用户名不能为空')
    .isLength({ min: 3, max: 50 }).withMessage('用户名长度必须在3-50个字符之间')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('用户名只能包含字母、数字和下划线'),
  
  body('email')
    .trim()
    .notEmpty().withMessage('邮箱不能为空')
    .isEmail().withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  
  body('password')
    .notEmpty().withMessage('密码不能为空')
    .isLength({ min: 8 }).withMessage('密码长度至少8位')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/)
    .withMessage('密码必须包含大小写字母、数字和特殊字符 (@$!%*?&)'),
  
  body('confirmPassword')
    .notEmpty().withMessage('确认密码不能为空')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('两次输入的密码不一致')
], async (req, res) => {
  try {
    // 验证输入
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array().map(err => err.msg)
      });
    }

    const { username, email, password } = req.body;

    // 检查用户是否已存在
    const existingUser = await User.findOne({
      where: {
        [require('sequelize').Op.or]: [
          { username },
          { email }
        ]
      }
    });

    if (existingUser) {
      const field = existingUser.username === username ? '用户名' : '邮箱';
      return res.status(400).json({
        success: false,
        error: `${field}已存在`
      });
    }

    // 创建用户
    const user = await User.create({
      username,
      email,
      password
    });

    // 生成JWT令牌
    const token = jwtService.generateUserToken(user);

    res.status(201).json({
      success: true,
      data: {
        user: user.toJSON(),
        token
      },
      message: '注册成功'
    });
  } catch (error) {
    console.error('注册失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '注册失败' : error.message
    });
  }
});

/**
 * @route POST /api/auth/login
 * @desc 用户登录
 * @access Public
 */
router.post('/login', [
  body('identifier')
    .trim()
    .notEmpty().withMessage('用户名或邮箱不能为空'),
  
  body('password')
    .notEmpty().withMessage('密码不能为空')
], async (req, res) => {
  try {
    // 验证输入
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array().map(err => err.msg)
      });
    }

    const { identifier, password } = req.body;

    // 查找用户（通过用户名或邮箱）
    const user = await User.findByUsernameOrEmail(identifier);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: '用户名或密码错误'
      });
    }

    // 检查用户是否激活
    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        error: '账户已被禁用'
      });
    }

    // 验证密码
    const isPasswordValid = await user.verifyPassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: '用户名或密码错误'
      });
    }

    // 更新最后登录时间
    await user.updateLastLogin();

    // 生成JWT令牌
    const token = jwtService.generateUserToken(user);

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON(),
        token
      },
      message: '登录成功'
    });
  } catch (error) {
    console.error('登录失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '登录失败' : error.message
    });
  }
});

/**
 * @route POST /api/auth/logout
 * @desc 用户登出
 * @access Private
 */
router.post('/logout', jwtService.authenticate, async (req, res) => {
  try {
    // 在实际应用中，这里可能会将令牌加入黑名单
    // 对于无状态JWT，客户端只需删除令牌即可
    
    res.status(200).json({
      success: true,
      message: '登出成功'
    });
  } catch (error) {
    console.error('登出失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '登出失败' : error.message
    });
  }
});

/**
 * @route GET /api/auth/profile
 * @desc 获取当前用户信息
 * @access Private
 */
router.get('/profile', jwtService.authenticate, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: {
        exclude: ['password']
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        user
      }
    });
  } catch (error) {
    console.error('获取用户信息失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '获取用户信息失败' : error.message
    });
  }
});

/**
 * @route PUT /api/auth/profile
 * @desc 更新用户信息
 * @access Private
 */
router.put('/profile', jwtService.authenticate, [
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 50 }).withMessage('用户名长度必须在3-50个字符之间')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('用户名只能包含字母、数字和下划线'),
  
  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('个人简介不能超过500个字符'),
  
  body('currentPassword')
    .optional()
    .notEmpty().withMessage('当前密码不能为空'),
  
  body('newPassword')
    .optional()
    .notEmpty().withMessage('新密码不能为空')
    .isLength({ min: 8 }).withMessage('新密码长度至少8位')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/)
    .withMessage('新密码必须包含大小写字母、数字和特殊字符 (@$!%*?&)')
], async (req, res) => {
  try {
    // 验证输入
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array().map(err => err.msg)
      });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: '用户不存在'
      });
    }

    const updates = {};
    const { username, email, bio, currentPassword, newPassword } = req.body;

    // 更新基本信息
    if (username && username !== user.username) {
      // 检查用户名是否已存在
      const existingUser = await User.findByUsername(username);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: '用户名已存在'
        });
      }
      updates.username = username;
    }

    if (email && email !== user.email) {
      // 检查邮箱是否已存在
      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: '邮箱已存在'
        });
      }
      updates.email = email;
    }

    if (bio !== undefined) {
      updates.bio = bio;
    }

    // 更新密码
    if (currentPassword && newPassword) {
      // 验证当前密码
      const isCurrentPasswordValid = await user.verifyPassword(currentPassword);
      if (!isCurrentPasswordValid) {
        return res.status(401).json({
          success: false,
          error: '当前密码不正确'
        });
      }
      updates.password = newPassword;
    }

    // 如果有更新，保存用户
    if (Object.keys(updates).length > 0) {
      await user.update(updates);
    }

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON()
      },
      message: '用户信息更新成功'
    });
  } catch (error) {
    console.error('更新用户信息失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '更新用户信息失败' : error.message
    });
  }
});

module.exports = router;