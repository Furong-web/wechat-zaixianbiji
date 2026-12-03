// middleware/permissions.js - 权限控制中间件
const User = require('../models/User');

/**
 * 检查用户角色权限
 * @param {...string} roles - 允许的角色
 * @returns {Function} Express中间件
 */
const requireRole = (...roles) => {
  return async (req, res, next) => {
    try {
      const user = await User.findByPk(req.user.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          error: '用户不存在'
        });
      }
      
      if (!roles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          error: '权限不足'
        });
      }
      
      next();
    } catch (error) {
      console.error('权限检查失败:', error);
      res.status(500).json({
        success: false,
        error: '权限检查失败'
      });
    }
  };
};

/**
 * 检查是否为资源所有者
 * @param {Function} getResourceOwnerId - 获取资源所有者ID的函数
 * @returns {Function} Express中间件
 */
const requireOwnership = (getResourceOwnerId) => {
  return async (req, res, next) => {
    try {
      const resourceOwnerId = await getResourceOwnerId(req);
      
      if (req.user.id !== resourceOwnerId) {
        return res.status(403).json({
          success: false,
          error: '无权访问此资源'
        });
      }
      
      next();
    } catch (error) {
      console.error('所有权检查失败:', error);
      res.status(500).json({
        success: false,
        error: '所有权检查失败'
      });
    }
  };
};

/**
 * 检查是否为笔记所有者
 * @returns {Function} Express中间件
 */
const requireNoteOwnership = () => {
  return requireOwnership(async (req) => {
    const { Note } = require('../models/Note');
    const note = await Note.findByPk(req.params.id);
    
    if (!note) {
      throw new Error('笔记不存在');
    }
    
    return note.user_id;
  });
};

/**
 * 检查是否为资源所有者或管理员
 * @param {Function} getResourceOwnerId - 获取资源所有者ID的函数
 * @returns {Function} Express中间件
 */
const requireOwnershipOrAdmin = (getResourceOwnerId) => {
  return async (req, res, next) => {
    try {
      const user = await User.findByPk(req.user.id);
      
      // 管理员有所有权限
      if (user.role === 'admin') {
        return next();
      }
      
      const resourceOwnerId = await getResourceOwnerId(req);
      
      if (req.user.id !== resourceOwnerId) {
        return res.status(403).json({
          success: false,
          error: '无权访问此资源'
        });
      }
      
      next();
    } catch (error) {
      console.error('权限检查失败:', error);
      res.status(500).json({
        success: false,
        error: '权限检查失败'
      });
    }
  };
};

/**
 * 检查笔记可见性（公开/私有）
 * @returns {Function} Express中间件
 */
const checkNoteVisibility = () => {
  return async (req, res, next) => {
    try {
      const { Note } = require('../models/Note');
      const note = await Note.findByPk(req.params.id);
      
      if (!note) {
        return res.status(404).json({
          success: false,
          error: '笔记不存在'
        });
      }
      
      // 公开笔记任何人都可以查看
      if (note.is_public) {
        return next();
      }
      
      // 私有笔记需要验证所有权
      if (req.user && req.user.id === note.user_id) {
        return next();
      }
      
      // 未登录用户或非所有者
      return res.status(403).json({
        success: false,
        error: '无权访问此笔记'
      });
    } catch (error) {
      console.error('可见性检查失败:', error);
      res.status(500).json({
        success: false,
        error: '可见性检查失败'
      });
    }
  };
};

/**
 * 验证用户状态（是否激活）
 * @returns {Function} Express中间件
 */
const requireActiveUser = () => {
  return async (req, res, next) => {
    try {
      const user = await User.findByPk(req.user.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          error: '用户不存在'
        });
      }
      
      if (!user.is_active) {
        return res.status(403).json({
          success: false,
          error: '账户已被禁用'
        });
      }
      
      next();
    } catch (error) {
      console.error('用户状态检查失败:', error);
      res.status(500).json({
        success: false,
        error: '用户状态检查失败'
      });
    }
  };
};

module.exports = {
  requireRole,
  requireOwnership,
  requireNoteOwnership,
  requireOwnershipOrAdmin,
  checkNoteVisibility,
  requireActiveUser
};