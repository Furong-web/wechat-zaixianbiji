// utils/response.js - 统一响应格式
// 成功：{ code: 200, message: "success", data: {...} }
// 失败：{ code: 400, message: "错误信息", data: null }

class ResponseHelper {
  /**
   * 成功响应
   * @param {Object} data - 响应数据
   * @param {string} message - 提示消息
   * @returns {Object} 统一响应对象
   */
  success(data = {}, message = 'success') {
    return {
      code: 200,
      message,
      data
    };
  }

  /**
   * 失败响应
   * @param {string} message - 错误信息
   * @param {number} code - 错误码
   * @returns {Object} 统一响应对象
   */
  fail(message = '操作失败', code = 400) {
    return {
      code,
      message,
      data: null
    };
  }

  /**
   * 未授权响应
   * @param {string} message - 错误信息
   * @returns {Object} 统一响应对象
   */
  unauthorized(message = '未提供认证令牌或令牌已过期') {
    return {
      code: 401,
      message,
      data: null
    };
  }

  /**
   * 禁止访问响应
   * @param {string} message - 错误信息
   * @returns {Object} 统一响应对象
   */
  forbidden(message = '无权访问此资源') {
    return {
      code: 403,
      message,
      data: null
    };
  }

  /**
   * 资源不存在响应
   * @param {string} message - 错误信息
   * @returns {Object} 统一响应对象
   */
  notFound(message = '资源不存在') {
    return {
      code: 404,
      message,
      data: null
    };
  }

  /**
   * 服务器错误响应
   * @param {string} message - 错误信息
   * @returns {Object} 统一响应对象
   */
  serverError(message = '服务器内部错误') {
    return {
      code: 500,
      message,
      data: null
    };
  }

  /**
   * Express中间件：包装res.send方法，自动转换为统一格式
   * 使用方式：app.use(responseHelper.middleware)
   */
  middleware() {
    return (req, res, next) => {
      // 保存原始send/json方法
      const originalJson = res.json.bind(res);

      // 重写json方法
      res.json = function (body) {
        // 如果已经是统一格式则不转换
        if (body && body.hasOwnProperty('code') && body.hasOwnProperty('message')) {
          return originalJson(body);
        }
        // 根据状态码自动包装
        if (res.statusCode >= 200 && res.statusCode < 300) {
          return originalJson({
            code: res.statusCode,
            message: 'success',
            data: body
          });
        }
        return originalJson({
          code: res.statusCode,
          message: body && body.error ? body.error : '操作失败',
          data: null
        });
      };

      // 快捷方法
      res.success = function (data, message) {
        res.status(200).json(this.success(data, message));
      }.bind(this);

      res.fail = function (message, code) {
        res.status(code || 400).json(this.fail(message, code));
      }.bind(this);

      next();
    };
  }
}

module.exports = new ResponseHelper();