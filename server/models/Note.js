// models/Note.js - 笔记模型
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const User = require('./User');

const Note = sequelize.define('Note', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [1, 255]
    }
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: User,
      key: 'id'
    }
  },
  category_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'categories',
      key: 'id'
    }
  },
  is_pinned: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_archived: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_public: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  tags: {
    type: DataTypes.STRING(500),
    allowNull: true,
    get() {
      const rawValue = this.getDataValue('tags');
      return rawValue ? rawValue.split(',') : [];
    },
    set(value) {
      if (Array.isArray(value)) {
        this.setDataValue('tags', value.join(','));
      } else if (typeof value === 'string') {
        this.setDataValue('tags', value);
      }
    }
  },
  word_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  view_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  }
}, {
  tableName: 'notes',
  timestamps: true,
  hooks: {
    beforeCreate: async (note) => {
      // 计算字数
      note.word_count = note.content ? note.content.split(/\s+/).length : 0;
    },
    beforeUpdate: async (note) => {
      if (note.changed('content')) {
        // 更新字数
        note.word_count = note.content ? note.content.split(/\s+/).length : 0;
      }
    },
    afterCreate: async (note) => {
      // 创建后逻辑（如发送通知等）
    }
  }
});

// 定义关联关系
Note.belongsTo(User, { foreignKey: 'user_id', as: 'author' });
User.hasMany(Note, { foreignKey: 'user_id', as: 'notes' });

// 范围方法
Note.scopes = {
  active: {
    where: {
      is_archived: false
    }
  },
  archived: {
    where: {
      is_archived: true
    }
  },
  pinned: {
    where: {
      is_pinned: true
    }
  },
  public: {
    where: {
      is_public: true
    }
  },
  ownedBy(userId) {
    return {
      where: {
        user_id: userId
      }
    };
  }
};

// 实例方法
Note.prototype.incrementViewCount = async function() {
  this.view_count += 1;
  return await this.save();
};

Note.prototype.togglePin = async function() {
  this.is_pinned = !this.is_pinned;
  return await this.save();
};

Note.prototype.toggleArchive = async function() {
  this.is_archived = !this.is_archived;
  return await this.save();
};

Note.prototype.togglePublic = async function() {
  this.is_public = !this.is_public;
  return await this.save();
};

// 静态方法
Note.findByUser = async function(userId, options = {}) {
  const { includeArchived = false, includePinned = true } = options;
  
  let where = { user_id: userId };
  
  if (!includeArchived) {
    where.is_archived = false;
  }
  
  if (!includePinned) {
    where.is_pinned = false;
  }
  
  return await this.findAll({
    where,
    order: [
      ['is_pinned', 'DESC'],
      ['updated_at', 'DESC']
    ]
  });
};

Note.searchByKeyword = async function(userId, keyword) {
  return await this.findAll({
    where: {
      user_id: userId,
      [sequelize.Op.or]: [
        { title: { [sequelize.Op.like]: `%${keyword}%` } },
        { content: { [sequelize.Op.like]: `%${keyword}%` } },
        { tags: { [sequelize.Op.like]: `%${keyword}%` } }
      ]
    },
    order: [['updated_at', 'DESC']]
  });
};

Note.getStats = async function(userId) {
  const results = await sequelize.query(
    `SELECT 
      COUNT(*) as total_notes,
      COUNT(CASE WHEN is_pinned = 1 THEN 1 END) as pinned_notes,
      COUNT(CASE WHEN is_archived = 1 THEN 1 END) as archived_notes,
      COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as today_notes,
      SUM(word_count) as total_words
    FROM notes 
    WHERE user_id = ? AND is_archived = 0`,
    {
      replacements: [userId],
      type: sequelize.QueryTypes.SELECT
    }
  );
  
  return results[0] || {
    total_notes: 0,
    pinned_notes: 0,
    archived_notes: 0,
    today_notes: 0,
    total_words: 0
  };
};

module.exports = Note;