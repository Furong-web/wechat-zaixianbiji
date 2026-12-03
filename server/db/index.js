// db/index.js - 数据库连接池管理
// 基于Sequelize的数据库连接配置

const { Sequelize } = require('sequelize');
const config = require('../config/database');

class Database {
  constructor() {
    this.sequelize = null;
    this.models = {};
    this.connected = false;
  }

  /**
   * 初始化数据库连接
   * @returns {Promise<Sequelize>} Sequelize实例
   */
  async init() {
    try {
      // 使用config/database.js中的配置
      this.sequelize = config.sequelize;

      // 测试连接
      await this.sequelize.authenticate();
      console.log('数据库连接成功');

      // 加载所有模型
      await this.loadModels();

      // 同步数据库模型（开发环境使用）
      const env = process.env.NODE_ENV || 'development';
      if (env === 'development') {
        await this.syncModels({ alter: true });
        console.log('数据库模型同步完成');
      }

      this.connected = true;
      return this.sequelize;
    } catch (error) {
      console.error('数据库连接失败:', error);
      throw error;
    }
  }

  /**
   * 加载所有数据模型
   */
  async loadModels() {
    const fs = require('fs');
    const path = require('path');
    const modelsPath = path.join(__dirname, '..', 'models');

    // 自动加载models目录下的所有模型
    fs.readdirSync(modelsPath)
      .filter(file => file.endsWith('.js') && file !== 'index.js')
      .forEach(file => {
        const modelPath = path.join(modelsPath, file);
        const model = require(modelPath);
        this.models[model.name] = model;
      });

    // 建立关联关系
    Object.keys(this.models).forEach(modelName => {
      if (this.models[modelName].associate) {
        this.models[modelName].associate(this.models);
      }
    });
  }

  /**
   * 同步数据库模型
   * @param {Object} options - Sequelize同步选项
   */
  async syncModels(options = {}) {
    try {
      await this.sequelize.sync(options);
    } catch (error) {
      console.error('数据库模型同步失败:', error);
      throw error;
    }
  }

  /**
   * 获取模型实例
   * @param {string} modelName - 模型名称
   * @returns {Model} Sequelize模型
   */
  getModel(modelName) {
    if (!this.models[modelName]) {
      throw new Error(`模型 ${modelName} 未找到`);
    }
    return this.models[modelName];
  }

  /**
   * 获取所有模型
   * @returns {Object} 模型集合
   */
  getModels() {
    return this.models;
  }

  /**
   * 关闭数据库连接
   */
  async close() {
    if (this.sequelize) {
      await this.sequelize.close();
      this.connected = false;
      console.log('数据库连接已关闭');
    }
  }

  /**
   * 执行原生SQL查询
   * @param {string} sql - SQL语句
   * @param {Array} replacements - 参数替换
   * @returns {Promise<Array>} 查询结果
   */
  async query(sql, replacements = []) {
    return await this.sequelize.query(sql, {
      replacements,
      type: this.sequelize.QueryTypes.SELECT
    });
  }

  /**
   * 开启事务
   * @returns {Promise<Transaction>} Sequelize事务对象
   */
  async beginTransaction() {
    return await this.sequelize.transaction();
  }

  /**
   * 健康检查
   * @returns {Promise<boolean>} 数据库是否健康
   */
  async healthCheck() {
    try {
      await this.sequelize.authenticate();
      return true;
    } catch (error) {
      console.error('数据库健康检查失败:', error);
      return false;
    }
  }
}

// 创建单例实例
const database = new Database();

module.exports = database;