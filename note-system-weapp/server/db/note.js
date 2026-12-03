// db/note.js - 笔记相关SQL操作
// 提供笔记数据的CRUD操作，使用原生SQL或Sequelize

const Note = require('../models/Note');
const { sequelize } = require('../config/database');

class NoteRepository {
  /**
   * 根据ID查找笔记
   * @param {number} noteId - 笔记ID
   * @param {number} userId - 用户ID（可选，用于权限验证）
   * @returns {Promise<Note|null>} 笔记对象或null
   */
  static async findById(noteId, userId = null) {
    const where = { id: noteId };
    if (userId !== null) {
      where.user_id = userId;
    }

    return await Note.findOne({ where });
  }

  /**
   * 获取用户笔记列表（分页）
   * @param {number} userId - 用户ID
   * @param {Object} options - 查询选项
   * @returns {Promise<{notes: Note[], pagination: Object}>} 分页结果
   */
  static async getUserNotes(userId, options = {}) {
    const {
      page = 1,
      limit = 20,
      categoryId = null,
      archived = false,
      pinned = null,
      search = null
    } = options;

    const offset = (page - 1) * limit;
    let where = { user_id: userId };

    // 构建查询条件
    if (categoryId) {
      where.category_id = categoryId;
    }

    if (archived !== undefined) {
      where.is_archived = archived;
    } else {
      where.is_archived = false;
    }

    if (pinned !== undefined) {
      where.is_pinned = pinned;
    }

    let order = [
      ['is_pinned', 'DESC'],
      ['updated_at', 'DESC']
    ];

    // 搜索功能
    if (search) {
      return await Note.searchByKeyword(userId, search);
    }

    // 获取总数
    const total = await Note.count({ where });

    // 获取笔记列表
    const notes = await Note.findAll({
      where,
      limit,
      offset,
      order,
      attributes: {
        exclude: ['content'] // 列表不需要完整内容
      }
    });

    return {
      notes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * 创建新笔记
   * @param {Object} noteData - 笔记数据
   * @returns {Promise<Note>} 创建的笔记对象
   */
  static async create(noteData) {
    return await Note.create(noteData);
  }

  /**
   * 更新笔记
   * @param {number} noteId - 笔记ID
   * @param {number} userId - 用户ID
   * @param {Object} updates - 更新字段
   * @returns {Promise<[number, Note[]]>} 更新结果
   */
  static async update(noteId, userId, updates) {
    return await Note.update(updates, {
      where: {
        id: noteId,
        user_id: userId
      },
      returning: true,
      individualHooks: true
    });
  }

  /**
   * 删除笔记（软删除：标记为归档）
   * @param {number} noteId - 笔记ID
   * @param {number} userId - 用户ID
   * @returns {Promise<number>} 删除的行数
   */
  static async delete(noteId, userId) {
    return await Note.update(
      { is_archived: true },
      {
        where: {
          id: noteId,
          user_id: userId
        }
      }
    );
  }

  /**
   * 切换笔记置顶状态
   * @param {number} noteId - 笔记ID
   * @param {number} userId - 用户ID
   * @returns {Promise<Note|null>} 更新后的笔记
   */
  static async togglePin(noteId, userId) {
    const note = await this.findById(noteId, userId);
    if (!note) return null;

    await note.togglePin();
    return note;
  }

  /**
   * 切换笔记归档状态
   * @param {number} noteId - 笔记ID
   * @param {number} userId - 用户ID
   * @returns {Promise<Note|null>} 更新后的笔记
   */
  static async toggleArchive(noteId, userId) {
    const note = await this.findById(noteId, userId);
    if (!note) return null;

    await note.toggleArchive();
    return note;
  }

  /**
   * 切换笔记公开状态
   * @param {number} noteId - 笔记ID
   * @param {number} userId - 用户ID
   * @returns {Promise<Note|null>} 更新后的笔记
   */
  static async togglePublic(noteId, userId) {
    const note = await this.findById(noteId, userId);
    if (!note) return null;

    await note.togglePublic();
    return note;
  }

  /**
   * 增加笔记查看次数
   * @param {number} noteId - 笔记ID
   * @returns {Promise<number>} 新的查看次数
   */
  static async incrementViewCount(noteId) {
    const note = await Note.findByPk(noteId);
    if (!note) return 0;

    await note.incrementViewCount();
    return note.view_count;
  }

  /**
   * 获取笔记统计信息
   * @param {number} userId - 用户ID
   * @returns {Promise<Object>} 统计信息
   */
  static async getStats(userId) {
    return await Note.getStats(userId);
  }

  /**
   * 搜索笔记
   * @param {number} userId - 用户ID
   * @param {string} keyword - 搜索关键词
   * @returns {Promise<Note[]>} 搜索结果
   */
  static async search(userId, keyword) {
    return await Note.searchByKeyword(userId, keyword);
  }

  /**
   * 获取公开笔记列表
   * @param {Object} options - 查询选项
   * @returns {Promise<{notes: Note[], pagination: Object}>} 分页结果
   */
  static async getPublicNotes(options = {}) {
    const {
      page = 1,
      limit = 20,
      categoryId = null,
      search = null
    } = options;

    const offset = (page - 1) * limit;
    let where = { is_public: true };

    if (categoryId) {
      where.category_id = categoryId;
    }

    if (search) {
      where[sequelize.Op.or] = [
        { title: { [sequelize.Op.like]: `%${search}%` } },
        { content: { [sequelize.Op.like]: `%${search}%` } },
        { tags: { [sequelize.Op.like]: `%${search}%` } }
      ];
    }

    const total = await Note.count({ where });
    const notes = await Note.findAll({
      where,
      limit,
      offset,
      order: [['updated_at', 'DESC']],
      attributes: {
        exclude: ['content'] // 列表不需要完整内容
      }
    });

    return {
      notes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * 获取最近更新的笔记
   * @param {number} userId - 用户ID
   * @param {number} limit - 返回数量
   * @returns {Promise<Note[]>} 最近更新的笔记
   */
  static async getRecentNotes(userId, limit = 10) {
    return await Note.findAll({
      where: {
        user_id: userId,
        is_archived: false
      },
      limit,
      order: [['updated_at', 'DESC']],
      attributes: ['id', 'title', 'updated_at', 'is_pinned']
    });
  }

  /**
   * 获取置顶笔记
   * @param {number} userId - 用户ID
   * @returns {Promise<Note[]>} 置顶笔记列表
   */
  static async getPinnedNotes(userId) {
    return await Note.findAll({
      where: {
        user_id: userId,
        is_pinned: true,
        is_archived: false
      },
      order: [['updated_at', 'DESC']]
    });
  }
}

module.exports = NoteRepository;