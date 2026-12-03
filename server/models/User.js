// models/User.js - 用户模型
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const hashService = require('../utils/hash');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  username: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    validate: {
      len: [3, 50],
      notEmpty: true
    }
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
      notEmpty: true
    }
  },
  password: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true
    }
  },
  role: {
    type: DataTypes.ENUM('user', 'admin'),
    defaultValue: 'user',
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  last_login: {
    type: DataTypes.DATE,
    allowNull: true
  },
  profile_picture: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  bio: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'users',
  timestamps: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        // 验证密码强度
        const validation = hashService.validatePasswordStrength(user.password);
        if (!validation.isValid) {
          throw new Error(`密码强度不足: ${validation.errors.join(', ')}`);
        }
        
        // 哈希密码
        user.password = await hashService.hashPassword(user.password);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        // 验证密码强度
        const validation = hashService.validatePasswordStrength(user.password);
        if (!validation.isValid) {
          throw new Error(`密码强度不足: ${validation.errors.join(', ')}`);
        }
        
        // 哈希密码
        user.password = await hashService.hashPassword(user.password);
      }
    }
  }
});

// 实例方法
User.prototype.toJSON = function() {
  const values = Object.assign({}, this.get());
  delete values.password;
  return values;
};

User.prototype.verifyPassword = async function(password) {
  return await hashService.comparePassword(password, this.password);
};

User.prototype.updateLastLogin = async function() {
  this.last_login = new Date();
  return await this.save();
};

// 静态方法
User.findByUsernameOrEmail = async function(identifier) {
  return await this.findOne({
    where: {
      [sequelize.Op.or]: [
        { username: identifier },
        { email: identifier }
      ]
    }
  });
};

User.findByEmail = async function(email) {
  return await this.findOne({ where: { email } });
};

User.findByUsername = async function(username) {
  return await this.findOne({ where: { username } });
};

User.getUserStats = async function(userId) {
  const user = await this.findByPk(userId, {
    attributes: [
      'id',
      'username',
      'email',
      'role',
      'created_at',
      'last_login'
    ]
  });
  
  return user;
};

module.exports = User;