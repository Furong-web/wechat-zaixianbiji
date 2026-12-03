// routes/notes.js - 笔记路由
const express = require('express');
const router = express.Router();
const { body, validationResult, query } = require('express-validator');
const Note = require('../models/Note');
const jwtService = require('../utils/jwt');

// 所有笔记路由都需要认证
router.use(jwtService.authenticate);

/**
 * @route GET /api/notes
 * @desc 获取用户的笔记列表
 * @access Private
 */
router.get('/', [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('页码必须为正整数')
    .toInt(),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('每页数量必须在1-100之间')
    .toInt(),
  
  query('category')
    .optional()
    .isInt({ min: 1 }).withMessage('分类ID必须为正整数')
    .toInt(),
  
  query('archived')
    .optional()
    .isBoolean().withMessage('archived参数必须为布尔值')
    .toBoolean(),
  
  query('pinned')
    .optional()
    .isBoolean().withMessage('pinned参数必须为布尔值')
    .toBoolean(),
  
  query('search')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage('搜索关键词长度必须在1-100个字符之间')
], async (req, res) => {
  try {
    // 验证查询参数
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array().map(err => err.msg)
      });
    }

    const userId = req.user.id;
    const {
      page = 1,
      limit = 20,
      category,
      archived = false,
      pinned,
      search
    } = req.query;
    const offset = (page - 1) * limit;

    let where = { user_id: userId };
    
    // 根据查询参数构建where条件
    if (category) {
      where.category_id = category;
    }
    
    if (archived !== undefined) {
      where.is_archived = archived;
    } else {
      // 默认不显示已归档的笔记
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
    let notes;
    if (search) {
      notes = await Note.searchByKeyword(userId, search);
    } else {
      // 获取笔记总数
      const total = await Note.count({ where });
      
      // 获取笔记列表
      notes = await Note.findAll({
        where,
        limit,
        offset,
        order,
        attributes: {
          exclude: ['content'] // 列表不需要完整内容
        }
      });

      res.status(200).json({
        success: true,
        data: {
          notes,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / limit)
          }
        }
      });
    }
  } catch (error) {
    console.error('获取笔记列表失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '获取笔记列表失败' : error.message
    });
  }
});

/**
 * @route GET /api/notes/stats
 * @desc 获取用户的笔记统计信息
 * @access Private
 */
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id;
    const stats = await Note.getStats(userId);

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('获取笔记统计失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '获取笔记统计失败' : error.message
    });
  }
});

/**
 * @route GET /api/notes/:id
 * @desc 获取单个笔记详情
 * @access Private
 */
router.get('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const noteId = req.params.id;

    const note = await Note.findOne({
      where: {
        id: noteId,
        user_id: userId
      }
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        error: '笔记不存在或无权访问'
      });
    }

    // 增加查看次数
    await note.incrementViewCount();

    res.status(200).json({
      success: true,
      data: { note }
    });
  } catch (error) {
    console.error('获取笔记详情失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '获取笔记详情失败' : error.message
    });
  }
});

/**
 * @route POST /api/notes
 * @desc 创建新笔记
 * @access Private
 */
router.post('/', [
  body('title')
    .trim()
    .notEmpty().withMessage('标题不能为空')
    .isLength({ max: 255 }).withMessage('标题不能超过255个字符'),
  
  body('content')
    .trim()
    .notEmpty().withMessage('内容不能为空'),
  
  body('category_id')
    .optional()
    .isInt({ min: 1 }).withMessage('分类ID必须为正整数')
    .toInt(),
  
  body('tags')
    .optional()
    .isArray().withMessage('标签必须是数组'),
  
  body('is_pinned')
    .optional()
    .isBoolean().withMessage('is_pinned必须是布尔值')
    .toBoolean(),
  
  body('is_public')
    .optional()
    .isBoolean().withMessage('is_public必须是布尔值')
    .toBoolean()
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

    const userId = req.user.id;
    const noteData = {
      ...req.body,
      user_id: userId
    };

    const note = await Note.create(noteData);

    res.status(201).json({
      success: true,
      data: { note },
      message: '笔记创建成功'
    });
  } catch (error) {
    console.error('创建笔记失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '创建笔记失败' : error.message
    });
  }
});

/**
 * @route PUT /api/notes/:id
 * @desc 更新笔记
 * @access Private
 */
router.put('/:id', [
  body('title')
    .optional()
    .trim()
    .notEmpty().withMessage('标题不能为空')
    .isLength({ max: 255 }).withMessage('标题不能超过255个字符'),
  
  body('content')
    .optional()
    .trim()
    .notEmpty().withMessage('内容不能为空'),
  
  body('category_id')
    .optional()
    .isInt({ min: 1 }).withMessage('分类ID必须为正整数')
    .toInt(),
  
  body('tags')
    .optional()
    .isArray().withMessage('标签必须是数组'),
  
  body('is_pinned')
    .optional()
    .isBoolean().withMessage('is_pinned必须是布尔值')
    .toBoolean(),
  
  body('is_archived')
    .optional()
    .isBoolean().withMessage('is_archived必须是布尔值')
    .toBoolean(),
  
  body('is_public')
    .optional()
    .isBoolean().withMessage('is_public必须是布尔值')
    .toBoolean()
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

    const userId = req.user.id;
    const noteId = req.params.id;

    // 查找笔记
    const note = await Note.findOne({
      where: {
        id: noteId,
        user_id: userId
      }
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        error: '笔记不存在或无权访问'
      });
    }

    // 更新笔记
    await note.update(req.body);

    res.status(200).json({
      success: true,
      data: { note },
      message: '笔记更新成功'
    });
  } catch (error) {
    console.error('更新笔记失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '更新笔记失败' : error.message
    });
  }
});

/**
 * @route DELETE /api/notes/:id
 * @desc 删除笔记
 * @access Private
 */
router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const noteId = req.params.id;

    // 查找笔记
    const note = await Note.findOne({
      where: {
        id: noteId,
        user_id: userId
      }
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        error: '笔记不存在或无权访问'
      });
    }

    // 删除笔记（软删除：标记为已归档）
    await note.update({ is_archived: true });

    res.status(200).json({
      success: true,
      message: '笔记已删除'
    });
  } catch (error) {
    console.error('删除笔记失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '删除笔记失败' : error.message
    });
  }
});

/**
 * @route POST /api/notes/:id/toggle-pin
 * @desc 切换笔记置顶状态
 * @access Private
 */
router.post('/:id/toggle-pin', async (req, res) => {
  try {
    const userId = req.user.id;
    const noteId = req.params.id;

    const note = await Note.findOne({
      where: {
        id: noteId,
        user_id: userId
      }
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        error: '笔记不存在或无权访问'
      });
    }

    await note.togglePin();

    res.status(200).json({
      success: true,
      data: { note },
      message: `笔记已${note.is_pinned ? '置顶' : '取消置顶'}`
    });
  } catch (error) {
    console.error('切换置顶状态失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '切换置顶状态失败' : error.message
    });
  }
});

/**
 * @route POST /api/notes/:id/toggle-archive
 * @desc 切换笔记归档状态
 * @access Private
 */
router.post('/:id/toggle-archive', async (req, res) => {
  try {
    const userId = req.user.id;
    const noteId = req.params.id;

    const note = await Note.findOne({
      where: {
        id: noteId,
        user_id: userId
      }
    });

    if (!note) {
      return res.status(404).json({
        success: false,
        error: '笔记不存在或无权访问'
      });
    }

    await note.toggleArchive();

    res.status(200).json({
      success: true,
      data: { note },
      message: `笔记已${note.is_archived ? '归档' : '恢复'}`
    });
  } catch (error) {
    console.error('切换归档状态失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '切换归档状态失败' : error.message
    });
  }
});

/**
 * @route GET /api/notes/search
 * @desc 搜索笔记
 * @access Private
 */
router.get('/search', [
  query('keyword')
    .trim()
    .notEmpty().withMessage('搜索关键词不能为空')
    .isLength({ max: 100 }).withMessage('搜索关键词不能超过100个字符')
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

    const userId = req.user.id;
    const { keyword } = req.query;

    const notes = await Note.searchByKeyword(userId, keyword);

    res.status(200).json({
      success: true,
      data: { notes }
    });
  } catch (error) {
    console.error('搜索笔记失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '搜索笔记失败' : error.message
    });
  }
});

module.exports = router;