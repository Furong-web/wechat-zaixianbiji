// routes/categories.js - 分类路由
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Category = require('../models/Category');

/**
 * @route GET /api/categories
 * @desc 获取所有分类
 * @access Public
 */
router.get('/', async (req, res) => {
  try {
    const categories = await Category.findAll({
      order: [['name', 'ASC']]
    });

    res.status(200).json({
      success: true,
      data: { categories }
    });
  } catch (error) {
    console.error('获取分类列表失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '获取分类列表失败' : error.message
    });
  }
});

/**
 * @route GET /api/categories/:id
 * @desc 获取单个分类
 * @access Public
 */
router.get('/:id', async (req, res) => {
  try {
    const categoryId = req.params.id;

    const category = await Category.findByPk(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        error: '分类不存在'
      });
    }

    res.status(200).json({
      success: true,
      data: { category }
    });
  } catch (error) {
    console.error('获取分类失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '获取分类失败' : error.message
    });
  }
});

/**
 * @route POST /api/categories
 * @desc 创建新分类（需要管理员权限）
 * @access Admin only
 */
router.post('/', [
  body('name')
    .trim()
    .notEmpty().withMessage('分类名称不能为空')
    .isLength({ max: 100 }).withMessage('分类名称不能超过100个字符'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('分类描述不能超过500个字符'),
  
  body('color')
    .optional()
    .trim()
    .matches(/^#[0-9A-Fa-f]{6}$/i).withMessage('颜色格式不正确，应为#RRGGBB格式'),
  
  body('icon')
    .optional()
    .trim()
    .isLength({ max: 50 }).withMessage('图标名称不能超过50个字符')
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

    // 检查分类是否已存在
    const existingCategory = await Category.findOne({
      where: { name: req.body.name }
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        error: '分类名称已存在'
      });
    }

    const category = await Category.create(req.body);

    res.status(201).json({
      success: true,
      data: { category },
      message: '分类创建成功'
    });
  } catch (error) {
    console.error('创建分类失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '创建分类失败' : error.message
    });
  }
});

/**
 * @route PUT /api/categories/:id
 * @desc 更新分类（需要管理员权限）
 * @access Admin only
 */
router.put('/:id', [
  body('name')
    .optional()
    .trim()
    .notEmpty().withMessage('分类名称不能为空')
    .isLength({ max: 100 }).withMessage('分类名称不能超过100个字符'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('分类描述不能超过500个字符'),
  
  body('color')
    .optional()
    .trim()
    .matches(/^#[0-9A-Fa-f]{6}$/i).withMessage('颜色格式不正确，应为#RRGGBB格式'),
  
  body('icon')
    .optional()
    .trim()
    .isLength({ max: 50 }).withMessage('图标名称不能超过50个字符')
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

    const categoryId = req.params.id;

    // 查找分类
    const category = await Category.findByPk(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        error: '分类不存在'
      });
    }

    // 检查名称是否冲突
    if (req.body.name && req.body.name !== category.name) {
      const existingCategory = await Category.findOne({
        where: { name: req.body.name }
      });

      if (existingCategory) {
        return res.status(409).json({
          success: false,
          error: '分类名称已存在'
        });
      }
    }

    await category.update(req.body);

    res.status(200).json({
      success: true,
      data: { category },
      message: '分类更新成功'
    });
  } catch (error) {
    console.error('更新分类失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '更新分类失败' : error.message
    });
  }
});

/**
 * @route DELETE /api/categories/:id
 * @desc 删除分类（需要管理员权限）
 * @access Admin only
 */
router.delete('/:id', async (req, res) => {
  try {
    const categoryId = req.params.id;

    const category = await Category.findByPk(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        error: '分类不存在'
      });
    }

    // 检查是否有笔记使用此分类
    const { Note } = require('../models/Note');
    const noteCount = await Note.count({
      where: { category_id: categoryId }
    });

    if (noteCount > 0) {
      return res.status(409).json({
        success: false,
        error: `该分类下有${noteCount}篇笔记，无法删除`
      });
    }

    await category.destroy();

    res.status(200).json({
      success: true,
      message: '分类删除成功'
    });
  } catch (error) {
    console.error('删除分类失败:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? '删除分类失败' : error.message
    });
  }
});

module.exports = router;