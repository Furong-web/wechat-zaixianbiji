// utils/crypto.js - 密码加密比对工具
// 基于 bcryptjs 提供密码哈希和验证的封装

const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

class CryptoService {
  /**
   * 对密码进行哈希加密
   * @param {string} password - 原始密码
   * @returns {Promise<string>} 哈希后的密码
   */
  static async hashPassword(password) {
    if (!password) {
      throw new Error('密码不能为空');
    }
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    return await bcrypt.hash(password, salt);
  }

  /**
   * 比对明文密码与哈希密码
   * @param {string} password - 原始密码
   * @param {string} hashedPassword - 数据库中存储的哈希密码
   * @returns {Promise<boolean>} 是否匹配
   */
  static async comparePassword(password, hashedPassword) {
    if (!password || !hashedPassword) {
      return false;
    }
    return await bcrypt.compare(password, hashedPassword);
  }

  /**
   * 密码强度校验
   * @param {string} password - 待校验密码
   * @returns {{ isValid: boolean, errors: string[] }} 校验结果
   */
  static validatePasswordStrength(password) {
    const errors = [];

    if (!password || password.length < 8) {
      errors.push('密码长度至少8位');
    }
    if (!/(?=.*[a-z])/.test(password)) {
      errors.push('密码必须包含小写字母');
    }
    if (!/(?=.*[A-Z])/.test(password)) {
      errors.push('密码必须包含大写字母');
    }
    if (!/(?=.*\d)/.test(password)) {
      errors.push('密码必须包含数字');
    }
    if (!/(?=.*[@$!%*?&])/.test(password)) {
      errors.push('密码必须包含特殊字符 (@$!%*?&)');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

module.exports = CryptoService;