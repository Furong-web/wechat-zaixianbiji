// utils/hash.js - 密码哈希函数
const bcrypt = require('bcryptjs');

class HashService {
  /**
   * 哈希密码
   * @param {string} password - 原始密码
   * @returns {Promise<string>} 哈希后的密码
   */
  async hashPassword(password) {
    const saltRounds = 10;
    return await bcrypt.hash(password, saltRounds);
  }

  /**
   * 验证密码
   * @param {string} password - 原始密码
   * @param {string} hashedPassword - 哈希后的密码
   * @returns {Promise<boolean>} 是否匹配
   */
  async comparePassword(password, hashedPassword) {
    return await bcrypt.compare(password, hashedPassword);
  }

  /**
   * 密码强度验证
   * @param {string} password - 密码
   * @returns {Object} 验证结果
   */
  validatePasswordStrength(password) {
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
      errors: errors
    };
  }
}

module.exports = new HashService();