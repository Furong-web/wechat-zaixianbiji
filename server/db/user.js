// db/user.js - 用户相关SQL操作
// 提供用户数据的CRUD操作，使用原生SQL或Sequelize

const User = require('../models/User');

class UserRepository {
  /**
   * 根据ID查找用户
   * @param {number} userId - 用户ID
   * @returns {Promise<User|null>} 用户对象或null
   */
  static async findById(userId) {
    return await User.findByPk(userId, {
      attributes: {
        exclude: ['password']
      }
    });
  }

  /**
   * 根据用户名或邮箱查找用户
   * @param {string} identifier - 用户名或邮箱
   * @returns {Promise<User|null>} 用户对象或null
   */
  static async findByUsernameOrEmail(identifier) {
    return await User.findByUsernameOrEmail(identifier);
  }

  /**
   * 创建新用户
   * @param {Object} userData - 用户数据
   * @returns {Promise<User>} 创建的用户对象
   */
  static async create(userData) {
    return await User.create(userData);
  }

  /**
   * 更新用户信息
   * @param {number} userId - 用户ID
   * @param {Object} updates - 更新字段
   * @returns {Promise<[number, User[]]>} 更新结果
   */
  static async update(userId, updates) {
    return await User.update(updates, {
      where: { id: userId },
      returning: true,
      individualHooks: true
    });
  }

  /**
   * 删除用户（软删除）
   * @param {number} userId - 用户ID
   * @returns {Promise<number>} 删除的行数
   */
  static async delete(userId) {
    return await User.update(
      { is_active: false },
      { where: { id: userId } }
    );
  }

  /**
   * 获取用户统计信息
   * @param {number} userId - 用户ID
   * @returns {Promise<Object>} 用户统计信息
   */
  static async getStats(userId) {
    const user = await User.findByPk(userId, {
      attributes: [
        'id',
        'username',
        'email',
        'role',
        'is_active',
        'last_login',
        'created_at'
      ]
    });

    if (!user) {
      return null;
    }

    // 获取用户笔记统计
    const { sequelize } = require('../config/database');
    const [stats] = await sequelize.query(`
      SELECT 
        COUNT(*) as total_notes,
        COUNT(CASE WHEN is_pinned = 1 THEN 1 END) as pinned_notes,
        COUNT(CASE WHEN is_archived = 1 THEN 1 END) as archived_notes,
        COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as today_notes,
        SUM(word_count) as total_words
      FROM notes 
      WHERE user_id = ? AND is_archived = 0
    `, {
      replacements: [userId],
      type: sequelize.QueryTypes.SELECT
    });

    return {
      user: user.toJSON(),
      stats: stats || {
        total_notes: 0,
        pinned_notes: 0,
        archived_notes: 0,
        today_notes: 0,
        total_words: 0
      }
    };
  }

  /**
   * 检查用户名是否已存在
   * @param {string} username - 用户名
   * @returns {Promise<boolean>} 是否存在
   */
  static async usernameExists(username) {
    const count = await User.count({ where: { username } });
    return count > 0;
  }

  /**
   * 检查邮箱是否已存在
   * @param {string} email - 邮箱地址
   * @returns {Promise<boolean>} 是否存在
   */
  static async emailExists(email) {
    const count = await User.count({ where: { email } });
    return count > 0;
  }

  /**
   * 更新用户最后登录时间
   * @param {number} userId - 用户ID
   * @returns {Promise<void>}
   */
  static async updateLastLogin(userId) {
    await User.update(
      { last_login: new Date() },
      { where: { id: userId } }
    );
  }

  /**
   * 获取所有用户（分页）
   * @param {number} page - 页码
   * @param {number} limit - 每页数量
   * @returns {Promise<{users: User[], total: number, pages: number}>} 分页结果
   */
  static async getAllUsers(page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const total = await User.count();
    const users = await User.findAll({
      attributes: {
        exclude: ['password']
      },
      limit,
      offset,
      order: [['created_at', 'DESC']]
    });

    return {
      users,
      total,
      pages: Math.ceil(total / limit),
      page,
      limit
    };
  }

  /**
   * 搜索用户
   * @param {string} keyword - 搜索关键词
   * @param {number} page - 页码
   * @param {number} limit - 每页数量
   * @returns {Promise<{users: User[], total: number}>} 搜索结果
   */
  static async searchUsers(keyword, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    const { sequelize } = require('../config/database');

    const where = {
      [sequelize.Op.or]: [
        { username: { [sequelize.Op.like]: `%${keyword}%` } },
        { email: { [sequelize.Op.like]: `%${keyword}%` } }
      ]
    };

    const total = await User.count({ where });
    const users = await User.findAll({
      where,
      attributes: {
        exclude: ['password']
      },
      limit,
      offset,
      order: [['created_at', 'DESC']]
    });

    return {
      users,
      total,
      pages: Math.ceil(total / limit),
      page,
      limit
    };
  }
}

module.exports = UserRepository;