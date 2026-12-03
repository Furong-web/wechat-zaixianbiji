// utils/jwt.js - JWT工具函数
const jwt = require('jsonwebtoken');

class JWTService {
  constructor() {
    this.secret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    this.expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  }

  /**
   * 生成JWT令牌
   * @param {Object} payload - JWT负载
   * @returns {string} JWT令牌
   */
  generateToken(payload) {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  /**
   * 验证JWT令牌
   * @param {string} token - JWT令牌
   * @returns {Object} 解码后的负载或null
   */
  verifyToken(token) {
    try {
      return jwt.verify(token, this.secret);
    } catch (error) {
      console.error('JWT验证失败:', error.message);
      return null;
    }
  }

  /**
   * 从请求头中提取令牌
   * @param {Object} req - Express请求对象
   * @returns {string|null} 令牌或null
   */
  extractTokenFromHeader(req) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.substring(7);
  }

  /**
   * 认证中间件
   * @param {Object} req - Express请求对象
   * @param {Object} res - Express响应对象
   * @param {Function} next - Express下一个中间件
   */
  authenticate(req, res, next) {
    const token = this.extractTokenFromHeader(req);
    
    if (!token) {
      return res.status(401).json({
        success: false,
        error: '未提供认证令牌'
      });
    }

    const decoded = this.verifyToken(token);
    if (!decoded) {
      return res.status(401).json({
        success: false,
        error: '无效或过期的令牌'
      });
    }

    // 将用户信息添加到请求对象
    req.user = decoded;
    next();
  }

  /**
   * 生成用户令牌
   * @param {Object} user - 用户对象
   * @returns {string} JWT令牌
   */
  generateUserToken(user) {
    const payload = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role || 'user'
    };
    
    return this.generateToken(payload);
  }
}

module.exports = new JWTService();