// middleware/auth.js - JWT校验中间件
// 从请求头 Authorization: Bearer <token> 中提取并验证JWT

const jwtService = require('../utils/jwt');
const responseHelper = require('../utils/response');

/**
 * JWT认证中间件
 * 验证请求头中的Bearer令牌，将解码后的用户信息挂载到 req.user
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  // 检查Authorization头是否存在
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json(
      responseHelper.unauthorized('未提供认证令牌')
    );
  }

  // 提取Token
  const token = authHeader.substring(7);

  if (!token) {
    return res.status(401).json(
      responseHelper.unauthorized('认证令牌不能为空')
    );
  }

  // 验证Token
  const decoded = jwtService.verifyToken(token);

  if (!decoded) {
    return res.status(401).json(
      responseHelper.unauthorized('无效或过期的认证令牌')
    );
  }

  // 将用户信息挂载到请求对象
  req.user = decoded;
  next();
}

/**
 * 可选认证中间件
 * 如果请求包含有效Token则挂载用户信息，否则继续执行（不阻断）
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.substring(7);

  if (token) {
    const decoded = jwtService.verifyToken(token);
    if (decoded) {
      req.user = decoded;
    }
  }

  next();
}

module.exports = {
  authMiddleware,
  optionalAuth
};