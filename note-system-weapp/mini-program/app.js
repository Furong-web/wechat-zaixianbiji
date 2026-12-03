// app.js - 自律小筑（纯本地存储版）
App({
  globalData: {
    systemInfo: null,
    isLoggedIn: false,
    userInfo: null
  },

  onLaunch() {
    wx.getSystemInfo({
      success: function (res) {
        this.globalData.systemInfo = res;
      }.bind(this)
    });

    // 从 storage 读取登录状态
    var auth = wx.getStorageSync('user_auth');
    if (auth && auth.phone) {
      this.globalData.isLoggedIn = true;
      this.globalData.userInfo = auth;
    }

    // 检查是否需要安全验证
    this.checkAppStartSecurity();
  },

  /** 检查是否已登录 */
  checkLogin: function () {
    return this.globalData.isLoggedIn;
  },

  /** 设置登录状态 */
  setLogin: function (phone) {
    this.globalData.isLoggedIn = true;
    this.globalData.userInfo = {
      phone: phone,
      loginTime: Date.now()
    };
  },

  /** 退出登录 */
  logout: function () {
    this.globalData.isLoggedIn = false;
    this.globalData.userInfo = null;
    try {
      wx.removeStorageSync('user_auth');
    } catch (e) { }
  },

  /* ========== 笔记本地存储方法 ========== */

  /** 获取所有笔记 */
  getNotes() {
    var notes = wx.getStorageSync('notes');
    return notes || [];
  },

  /** 获取单个笔记 */
  getNote(id) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === id) {
        return notes[i];
      }
    }
    return null;
  },

  /** 保存笔记列表 */
  _saveNotes(notes) {
    wx.setStorageSync('notes', notes);
  },

  /** 新建笔记 */
  saveNote(note) {
    var notes = this.getNotes();
    var now = new Date().getTime();
    var newNote = {
      id: 'note_' + now + '_' + Math.floor(Math.random() * 10000),
      title: note.title || '',
      content: note.content || '',
      category: note.category || '',
      images: note.images || [],
      pinned: note.pinned || false,
      isDeleted: false,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      // 协作字段
      owner: this.globalData.userInfo ? this.globalData.userInfo.phone : 'guest',
      sharedWith: [], // 共享用户列表 {phone: '', permission: 'read'/'edit'}
      isPublic: false,
      version: 1,
      // 标签功能
      tags: note.tags || [],
      // 历史版本
      history: []
    };
    notes.unshift(newNote);
    this._saveNotes(notes);

    // 记录操作日志
    this.recordOperation({
      type: '笔记创建',
      targetType: 'note',
      targetId: newNote.id,
      targetName: newNote.title || '无标题笔记',
      details: {
        category: newNote.category,
        length: newNote.content ? newNote.content.length : 0,
        hasImages: newNote.images.length > 0
      }
    });

    return newNote;
  },

  /** 更新笔记 */
  updateNote(id, data) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === id) {
        // 创建历史版本
        var oldVersion = {
          title: notes[i].title,
          content: notes[i].content,
          category: notes[i].category,
          updatedAt: notes[i].updatedAt,
          version: notes[i].version,
          editor: this.globalData.userInfo ? this.globalData.userInfo.phone : 'guest'
        };

        // 检测操作类型
        var operationType = '笔记更新';
        var noteTitle = notes[i].title || '无标题笔记';

        if (data.isDeleted === true) {
          operationType = '笔记删除';
        } else if (data.isDeleted === false) {
          operationType = '笔记恢复';
        } else if (data.pinned !== undefined) {
          operationType = data.pinned ? '笔记置顶' : '笔记取消置顶';
        } else if (data.status === 'archived' || data.status === 'active') {
          operationType = data.status === 'archived' ? '笔记归档' : '笔记取消归档';
        } else if (data.isPublic !== undefined) {
          operationType = data.isPublic ? '设置公开' : '取消公开';
        }

        notes[i].title = data.title !== undefined ? data.title : notes[i].title;
        notes[i].content = data.content !== undefined ? data.content : notes[i].content;
        notes[i].category = data.category !== undefined ? data.category : notes[i].category;
        notes[i].images = data.images !== undefined ? data.images : notes[i].images;
        notes[i].pinned = data.pinned !== undefined ? data.pinned : notes[i].pinned;
        notes[i].status = data.status !== undefined ? data.status : notes[i].status;
        notes[i].isDeleted = data.isDeleted !== undefined ? data.isDeleted : notes[i].isDeleted;
        notes[i].tags = data.tags !== undefined ? data.tags : notes[i].tags;
        notes[i].isPublic = data.isPublic !== undefined ? data.isPublic : notes[i].isPublic;
        notes[i].sharedWith = data.sharedWith !== undefined ? data.sharedWith : notes[i].sharedWith;
        notes[i].updatedAt = new Date().getTime();
        notes[i].version = notes[i].version ? notes[i].version + 1 : 1;

        // 保存历史版本（最多保留10个）
        if (!notes[i].history) notes[i].history = [];
        notes[i].history.unshift(oldVersion);
        if (notes[i].history.length > 10) {
          notes[i].history.pop();
        }

        this._saveNotes(notes);

        // 记录操作日志
        this.recordOperation({
          type: operationType,
          targetType: 'note',
          targetId: notes[i].id,
          targetName: notes[i].title || noteTitle,
          details: {
            operation: operationType,
            changes: Object.keys(data),
            version: notes[i].version,
            category: notes[i].category
          }
        });

        return notes[i];
      }
    }
    return null;
  },

  /** 删除笔记（移到回收站） */
  deleteNote(id) {
    return this.updateNote(id, { isDeleted: true, status: 'deleted' });
  },

  /** 从回收站恢复 */
  restoreNote(id) {
    return this.updateNote(id, { isDeleted: false, status: 'active' });
  },

  /** 永久删除 */
  permanentDelete(id) {
    var notes = this.getNotes();
    var deletedNote = null;
    var newNotes = [];
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id !== id) {
        newNotes.push(notes[i]);
      } else {
        deletedNote = notes[i];
      }
    }

    if (deletedNote) {
      // 记录操作日志
      this.recordOperation({
        type: '永久删除',
        targetType: 'note',
        targetId: deletedNote.id,
        targetName: deletedNote.title || '无标题笔记',
        details: {
          category: deletedNote.category,
          createdTime: deletedNote.createdAt,
          lastUpdated: deletedNote.updatedAt,
          version: deletedNote.version
        }
      });
    }

    this._saveNotes(newNotes);
    return true;
  },

  /** 切换置顶 */
  togglePin(id) {
    var notes = this.getNotes();
    var target = null;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === id) {
        target = notes[i];
        break;
      }
    }
    if (target) {
      return this.updateNote(id, { pinned: !target.pinned });
    }
    return null;
  },

  /** 切换归档 */
  toggleArchive(id) {
    var notes = this.getNotes();
    var target = null;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === id) {
        target = notes[i];
        break;
      }
    }
    if (target) {
      var newStatus = target.status === 'archived' ? 'active' : 'archived';
      return this.updateNote(id, { status: newStatus });
    }
    return null;
  },

  /** 协作功能 */

  /** 分享笔记给其他用户 */
  shareNote(noteId, phone, permission) {
    permission = permission || 'read';
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        if (!notes[i].sharedWith) notes[i].sharedWith = [];

        // 检查是否已经共享
        var existing = -1;
        for (var j = 0; j < notes[i].sharedWith.length; j++) {
          if (notes[i].sharedWith[j].phone === phone) {
            existing = j;
            break;
          }
        }

        if (existing >= 0) {
          notes[i].sharedWith[existing].permission = permission;
        } else {
          notes[i].sharedWith.push({ phone: phone, permission: permission });
        }

        return this.updateNote(noteId, { sharedWith: notes[i].sharedWith });
      }
    }
    return null;
  },

  /** 取消分享 */
  unshareNote(noteId, phone) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        if (!notes[i].sharedWith) return notes[i];

        var newShared = [];
        for (var j = 0; j < notes[i].sharedWith.length; j++) {
          if (notes[i].sharedWith[j].phone !== phone) {
            newShared.push(notes[i].sharedWith[j]);
          }
        }

        return this.updateNote(noteId, { sharedWith: newShared });
      }
    }
    return null;
  },

  /** 设置笔记为公开 */
  setNotePublic(noteId, isPublic) {
    return this.updateNote(noteId, { isPublic: isPublic });
  },

  /** 检查用户是否有权限编辑笔记 */
  canEditNote(noteId, userPhone) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        // 如果是所有者
        if (notes[i].owner === userPhone) {
          return true;
        }

        // 如果是公开且允许编辑
        if (notes[i].isPublic) {
          return true;
        }

        // 检查共享权限
        if (notes[i].sharedWith) {
          for (var j = 0; j < notes[i].sharedWith.length; j++) {
            if (notes[i].sharedWith[j].phone === userPhone &&
              notes[i].sharedWith[j].permission === 'edit') {
              return true;
            }
          }
        }
        return false;
      }
    }
    return false;
  },

  /** 检查用户是否有权限读取笔记 */
  canReadNote(noteId, userPhone) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        // 如果是所有者
        if (notes[i].owner === userPhone) {
          return true;
        }

        // 如果是公开
        if (notes[i].isPublic) {
          return true;
        }

        // 检查共享权限
        if (notes[i].sharedWith) {
          for (var j = 0; j < notes[i].sharedWith.length; j++) {
            if (notes[i].sharedWith[j].phone === userPhone) {
              return true;
            }
          }
        }
        return false;
      }
    }
    return false;
  },

  /** 获取用户可见的笔记 */
  getVisibleNotes(userPhone) {
    var notes = this.getNotes();
    var visibleNotes = [];
    for (var i = 0; i < notes.length; i++) {
      // 如果是所有者，或者是guest创建的笔记（本地笔记），或者是公开笔记，或者是共享给该用户的
      if (notes[i].owner === userPhone ||
        notes[i].owner === 'guest' ||
        notes[i].isPublic ||
        this.canReadNote(notes[i].id, userPhone)) {
        visibleNotes.push(notes[i]);
      }
    }
    return visibleNotes;
  },

  /** 获取用户共享出去的笔记 */
  getSharedNotes(userPhone) {
    var notes = this.getNotes();
    var sharedNotes = [];
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].owner === userPhone &&
        (notes[i].isPublic || (notes[i].sharedWith && notes[i].sharedWith.length > 0))) {
        sharedNotes.push(notes[i]);
      }
    }
    return sharedNotes;
  },

  /** 获取他人共享给我的笔记 */
  getSharedWithMe(userPhone) {
    var notes = this.getNotes();
    var sharedWithMe = [];
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].owner !== userPhone && this.canReadNote(notes[i].id, userPhone)) {
        sharedWithMe.push(notes[i]);
      }
    }
    return sharedWithMe;
  },

  /** 标签功能 */

  /** 添加标签 */
  addTag(noteId, tag) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        if (!notes[i].tags) notes[i].tags = [];

        // 去重
        var tagExists = false;
        for (var j = 0; j < notes[i].tags.length; j++) {
          if (notes[i].tags[j].toLowerCase() === tag.toLowerCase()) {
            tagExists = true;
            break;
          }
        }

        if (!tagExists) {
          notes[i].tags.push(tag);
          return this.updateNote(noteId, { tags: notes[i].tags });
        }
        return notes[i];
      }
    }
    return null;
  },

  /** 移除标签 */
  removeTag(noteId, tag) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        if (!notes[i].tags) return notes[i];

        var newTags = [];
        for (var j = 0; j < notes[i].tags.length; j++) {
          if (notes[i].tags[j].toLowerCase() !== tag.toLowerCase()) {
            newTags.push(notes[i].tags[j]);
          }
        }

        return this.updateNote(noteId, { tags: newTags });
      }
    }
    return null;
  },

  /** 获取所有标签 */
  getAllTags(userPhone) {
    var notes = this.getVisibleNotes(userPhone);
    var tags = {};
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].tags) {
        for (var j = 0; j < notes[i].tags.length; j++) {
          var tag = notes[i].tags[j];
          tags[tag] = (tags[tag] || 0) + 1;
        }
      }
    }
    return tags;
  },

  /** 根据标签筛选笔记 */
  getNotesByTag(userPhone, tag) {
    var notes = this.getVisibleNotes(userPhone);
    var filtered = [];
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].tags) {
        for (var j = 0; j < notes[i].tags.length; j++) {
          if (notes[i].tags[j].toLowerCase() === tag.toLowerCase()) {
            filtered.push(notes[i]);
            break;
          }
        }
      }
    }
    return filtered;
  },

  /** 版本历史功能 */

  /** 获取笔记历史版本 */
  getNoteHistory(noteId) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        return notes[i].history || [];
      }
    }
    return [];
  },

  /** 恢复到指定版本 */
  restoreToVersion(noteId, versionIndex) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        var history = notes[i].history || [];
        if (versionIndex >= 0 && versionIndex < history.length) {
          var version = history[versionIndex];
          return this.updateNote(noteId, {
            title: version.title,
            content: version.content,
            category: version.category
          });
        }
      }
    }
    return null;
  },

  /** 导出功能 */

  /** 导出笔记为图片（Canvas渲染） */
  exportNoteToImage(noteId, callback) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        var note = notes[i];

        // 创建Canvas上下文
        const ctx = wx.createCanvasContext('exportCanvas');
        const dpr = wx.getSystemInfoSync().pixelRatio;
        const width = 600;
        const height = 800;

        // 背景
        ctx.setFillStyle('#FFFFFF');
        ctx.fillRect(0, 0, width, height);

        // 标题
        ctx.setFontSize(28);
        ctx.setFillStyle('#1A1D29');
        ctx.setTextAlign('left');
        ctx.fillText(note.title || '无标题', 40, 60);

        // 分类和日期
        ctx.setFontSize(18);
        ctx.setFillStyle('#6B7280');
        ctx.fillText(note.category || '未分类', 40, 100);
        ctx.fillText(this.formatTimeForExport(note.updatedAt), 200, 100);

        // 分隔线
        ctx.setStrokeStyle('#E5E7EB');
        ctx.setLineWidth(1);
        ctx.moveTo(40, 120);
        ctx.lineTo(width - 40, 120);
        ctx.stroke();

        // 内容
        ctx.setFontSize(20);
        ctx.setFillStyle('#374151');
        var lines = this.wrapText(ctx, note.content || '无内容', width - 80, 20);
        var y = 160;
        for (var j = 0; j < Math.min(lines.length, 30); j++) {
          ctx.fillText(lines[j], 40, y);
          y += 24;
        }

        // 页脚
        ctx.setFontSize(14);
        ctx.setFillStyle('#9CA3AF');
        ctx.fillText('导出自 "自律小筑"', 40, height - 40);
        ctx.fillText('导出时间: ' + this.formatTimeForExport(Date.now()), width - 200, height - 40);

        // 绘制并保存
        ctx.draw(false, () => {
          wx.canvasToTempFilePath({
            canvasId: 'exportCanvas',
            success: (res) => {
              callback && callback(null, res.tempFilePath);
            },
            fail: (err) => {
              callback && callback(err);
            }
          });
        });
        return;
      }
    }
    callback && callback(new Error('笔记不存在'));
  },

  /** 文本换行 */
  wrapText(ctx, text, maxWidth, fontSize) {
    var lines = [];
    var currentLine = '';
    var words = text.split('');

    for (var i = 0; i < words.length; i++) {
      var testLine = currentLine + words[i];
      var metrics = ctx.measureText(testLine);
      var testWidth = metrics.width;

      if (testWidth > maxWidth && currentLine !== '') {
        lines.push(currentLine);
        currentLine = words[i];
      } else {
        currentLine = testLine;
      }
    }
    lines.push(currentLine);
    return lines;
  },

  /** 格式化时间用于导出 */
  formatTimeForExport(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    var h = d.getHours();
    var min = d.getMinutes();
    return y + '年' + m + '月' + day + '日 ' + (h < 10 ? '0' + h : h) + ':' + (min < 10 ? '0' + min : min);
  },

  /** 导出笔记为文本 */
  exportNoteToText(noteId) {
    var notes = this.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === noteId) {
        var note = notes[i];
        var text = '';
        text += '标题: ' + (note.title || '无标题') + '\n';
        text += '分类: ' + (note.category || '未分类') + '\n';
        text += '创建时间: ' + this.formatTimeForExport(note.createdAt) + '\n';
        text += '更新时间: ' + this.formatTimeForExport(note.updatedAt) + '\n';
        text += '标签: ' + (note.tags ? note.tags.join(', ') : '无') + '\n';
        text += '\n--- 内容 ---\n\n';
        text += note.content || '无内容';
        text += '\n\n--- 导出自 "自律小筑" ---';
        return text;
      }
    }
    return '';
  },

  /** 关键词高亮搜索 */
  searchNotesWithHighlight(userPhone, keyword) {
    var notes = this.getVisibleNotes(userPhone);
    var results = [];
    keyword = keyword.toLowerCase();

    for (var i = 0; i < notes.length; i++) {
      var note = notes[i];
      var highlights = [];

      // 搜索标题
      if (note.title && note.title.toLowerCase().includes(keyword)) {
        highlights.push({
          field: 'title',
          content: this.highlightText(note.title, keyword),
          position: 0
        });
      }

      // 搜索内容
      if (note.content) {
        var content = note.content.toLowerCase();
        var position = content.indexOf(keyword);
        if (position >= 0) {
          var start = Math.max(0, position - 20);
          var end = Math.min(content.length, position + keyword.length + 40);
          var preview = note.content.substring(start, end);
          if (start > 0) preview = '...' + preview;
          if (end < note.content.length) preview = preview + '...';

          highlights.push({
            field: 'content',
            content: this.highlightText(preview, keyword),
            position: position
          });
        }
      }

      // 搜索标签
      if (note.tags) {
        for (var j = 0; j < note.tags.length; j++) {
          if (note.tags[j].toLowerCase().includes(keyword)) {
            highlights.push({
              field: 'tag',
              content: '#' + this.highlightText(note.tags[j], keyword),
              position: j
            });
          }
        }
      }

      if (highlights.length > 0) {
        results.push({
          note: note,
          highlights: highlights,
          matchCount: highlights.length
        });
      }
    }

    // 按匹配度排序
    results.sort(function (a, b) {
      return b.matchCount - a.matchCount;
    });

    return results;
  },

  /** 高亮文本 */
  highlightText(text, keyword) {
    var lowerText = text.toLowerCase();
    var lowerKeyword = keyword.toLowerCase();
    var result = '';
    var lastIndex = 0;
    var index = lowerText.indexOf(lowerKeyword);

    while (index >= 0) {
      result += text.substring(lastIndex, index);
      result += '【' + text.substring(index, index + keyword.length) + '】';
      lastIndex = index + keyword.length;
      index = lowerText.indexOf(lowerKeyword, lastIndex);
    }

    result += text.substring(lastIndex);
    return result;
  },

  /** 获取置顶笔记 */
  getPinnedNotes(userPhone) {
    var notes = this.getVisibleNotes(userPhone);
    var pinned = [];
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].pinned) {
        pinned.push(notes[i]);
      }
    }
    return pinned;
  },

  /** 批量操作 */

  /** 批量添加标签 */
  batchAddTag(noteIds, tag) {
    for (var i = 0; i < noteIds.length; i++) {
      this.addTag(noteIds[i], tag);
    }
    return true;
  },

  /** 批量删除 */
  batchDelete(noteIds) {
    for (var i = 0; i < noteIds.length; i++) {
      this.deleteNote(noteIds[i]);
    }
    return true;
  },

  /** 批量归档 */
  batchArchive(noteIds, archive) {
    for (var i = 0; i < noteIds.length; i++) {
      if (archive) {
        this.updateNote(noteIds[i], { status: 'archived' });
      } else {
        this.updateNote(noteIds[i], { status: 'active' });
      }
    }
    return true;
  },

  /** 获取分类列表 */
  getCategories() {
    var categories = wx.getStorageSync('categories');
    if (!categories || categories.length === 0) {
      // 初始化四个默认分类
      var now = Date.now();
      categories = [
        { id: 'cat_quadrant_1', name: '重要紧急', color: '#EF4444', isDefault: true, createdAt: now },
        { id: 'cat_quadrant_2', name: '不重要紧急', color: '#F59E0B', isDefault: true, createdAt: now },
        { id: 'cat_quadrant_3', name: '重要不紧急', color: '#3B82F6', isDefault: true, createdAt: now },
        { id: 'cat_quadrant_4', name: '不重要不紧急', color: '#10B981', isDefault: true, createdAt: now }
      ];
      wx.setStorageSync('categories', categories);
    }
    return categories;
  },

  /** 保存分类 */
  saveCategory(name) {
    var categories = this.getCategories();
    var now = new Date().getTime();
    var newCat = {
      id: 'cat_' + now,
      name: name,
      createdAt: now
    };
    categories.push(newCat);
    wx.setStorageSync('categories', categories);
    return newCat;
  },

  /** 删除分类 */
  deleteCategory(id) {
    var categories = this.getCategories();
    var newCats = [];
    for (var i = 0; i < categories.length; i++) {
      if (categories[i].id !== id) {
        newCats.push(categories[i]);
      }
    }
    wx.setStorageSync('categories', newCats);
    return true;
  },

  /** 更新分类 */
  updateCategory(id, newName) {
    var categories = this.getCategories();
    var updated = false;
    for (var i = 0; i < categories.length; i++) {
      if (categories[i].id === id) {
        categories[i].name = newName;
        categories[i].updatedAt = Date.now();
        updated = true;
        break;
      }
    }
    if (updated) {
      wx.setStorageSync('categories', categories);
    }
    return updated;
  },

  /** 获取心情记录 */
  getMoods() {
    var moods = wx.getStorageSync('moods');
    return moods || [];
  },

  /** 保存心情记录 */
  saveMood(mood) {
    var moods = this.getMoods();
    var now = new Date().getTime();
    var newMood = {
      id: 'mood_' + now,
      emoji: mood.emoji,
      note: mood.note || '',
      date: now
    };
    moods.unshift(newMood);
    wx.setStorageSync('moods', moods);
    return newMood;
  },

  /** 获取打卡记录 */
  getCheckins() {
    var checkins = wx.getStorageSync('checkins');
    return checkins || {};
  },

  /** 今日打卡 */
  checkinToday() {
    var checkins = this.getCheckins();
    var today = this._getDateStr();
    checkins[today] = true;
    wx.setStorageSync('checkins', checkins);
    return true;
  },

  /** 检查今日是否已打卡 */
  isTodayCheckedIn() {
    var checkins = this.getCheckins();
    var today = this._getDateStr();
    return checkins[today] === true;
  },

  /** 获取打卡统计 */
  getCheckinStats() {
    var checkins = this.getCheckins();
    var keys = Object.keys(checkins);
    var total = 0;
    for (var i = 0; i < keys.length; i++) {
      if (checkins[keys[i]] === true) total++;
    }
    return {
      total: total,
      streak: this._getStreak(checkins),
      thisMonth: this._getMonthCount(checkins)
    };
  },

  _getDateStr(d) {
    var date = d || new Date();
    var y = date.getFullYear();
    var m = date.getMonth() + 1;
    var day = date.getDate();
    return y + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  },

  _getStreak(checkins) {
    var streak = 0;
    var today = new Date();
    for (var i = 0; i < 365; i++) {
      var d = new Date(today);
      d.setDate(d.getDate() - i);
      var key = this._getDateStr(d);
      if (checkins[key] === true) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  },

  _getMonthCount(checkins) {
    var today = new Date();
    var y = today.getFullYear();
    var m = today.getMonth() + 1;
    var prefix = y + '-' + (m < 10 ? '0' + m : m);
    var count = 0;
    var keys = Object.keys(checkins);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].indexOf(prefix) === 0 && checkins[keys[i]] === true) {
        count++;
      }
    }
    return count;
  },

  /* ========== 数据管理功能（简化版） ========== */

  /** 安全设置（简化版，仅用于数据导出兼容性） */
  getSecuritySettings() {
    var settings = wx.getStorageSync('security_settings');
    if (!settings) {
      settings = {
        // 简化版，仅保留基本字段用于兼容性
        version: '2.0',
        exportTime: Date.now()
      };
      wx.setStorageSync('security_settings', settings);
    }
    return settings;
  },

  /** 保存安全设置（简化版） */
  saveSecuritySettings(settings) {
    wx.setStorageSync('security_settings', settings);
    return true;
  },

  /** 导出所有数据 */
  exportAllData() {
    var allData = {
      notes: this.getNotes(),
      categories: this.getCategories(),
      moods: this.getMoods(),
      checkins: this.getCheckins(),
      securitySettings: this.getSecuritySettings(),
      exportTime: Date.now(),
      version: '2.0'
    };

    var jsonStr = JSON.stringify(allData, null, 2);
    var base64Str = wx.arrayBufferToBase64(new TextEncoder().encode(jsonStr));

    return {
      json: jsonStr,
      base64: base64Str,
      size: jsonStr.length
    };
  },

  /** 导入数据 */
  importData(jsonData) {
    try {
      var data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;

      if (data.notes) wx.setStorageSync('notes', data.notes);
      if (data.categories) wx.setStorageSync('categories', data.categories);
      if (data.moods) wx.setStorageSync('moods', data.moods);
      if (data.checkins) wx.setStorageSync('checkins', data.checkins);
      if (data.securitySettings) wx.setStorageSync('security_settings', data.securitySettings);

      wx.showToast({
        title: '数据导入成功',
        icon: 'success'
      });

      return true;
    } catch (e) {
      console.error('导入数据失败:', e);
      wx.showToast({
        title: '导入失败，数据格式错误',
        icon: 'error'
      });
      return false;
    }
  },

  /* ========== 操作日志/审计日志功能 ========== */

  /** 记录操作日志 */
  recordOperation: function (operation) {
    if (!operation || typeof operation !== 'object') return false;

    var userPhone = this.globalData.userInfo ? this.globalData.userInfo.phone : 'guest';
    var now = Date.now();

    var logEntry = {
      id: 'log_' + now + '_' + Math.floor(Math.random() * 10000),
      timestamp: now,
      user: userPhone,
      operationType: operation.type || 'unknown',
      targetType: operation.targetType || 'unknown',
      targetId: operation.targetId || '',
      targetName: operation.targetName || '',
      details: operation.details || {},
      ip: operation.ip || '',
      deviceInfo: operation.deviceInfo || '',
      result: operation.result || 'success',
      duration: operation.duration || 0,
      metadata: operation.metadata || {}
    };

    // 获取现有日志
    var logs = wx.getStorageSync('operation_logs') || [];

    // 日志去重（避免重复记录）
    var duplicate = false;
    var timeWindow = 3000; // 3秒内的相同操作视为重复
    for (var i = logs.length - 1; i >= Math.max(0, logs.length - 10); i--) {
      if (logs[i].user === logEntry.user &&
        logs[i].operationType === logEntry.operationType &&
        logs[i].targetId === logEntry.targetId &&
        Math.abs(logs[i].timestamp - logEntry.timestamp) < timeWindow) {
        duplicate = true;
        break;
      }
    }

    if (!duplicate) {
      logs.push(logEntry);

      // 保留最多1000条日志
      if (logs.length > 1000) {
        logs = logs.slice(-1000);
      }

      wx.setStorageSync('operation_logs', logs);
    }

    return logEntry.id;
  },

  /** 获取操作日志列表 */
  getOperationLogs: function (options) {
    options = options || {};
    var limit = options.limit || 50;
    var offset = options.offset || 0;
    var filterType = options.filterType;
    var filterUser = options.filterUser;
    var filterTargetType = options.filterTargetType;
    var startTime = options.startTime;
    var endTime = options.endTime;

    var logs = wx.getStorageSync('operation_logs') || [];

    // 清理无效日志条目
    var validLogs = logs.filter(function (log) {
      // 确保日志有必需字段
      if (!log || typeof log !== 'object') return false;
      if (!log.timestamp || typeof log.timestamp !== 'number') return false;
      if (!log.operationType || typeof log.operationType !== 'string') return false;
      return true;
    });

    // 如果有无效日志，更新存储
    if (validLogs.length !== logs.length) {
      wx.setStorageSync('operation_logs', validLogs);
      logs = validLogs;
    }

    // 过滤
    var filteredLogs = logs.filter(function (log) {
      if (filterType && log.operationType !== filterType) return false;
      if (filterUser && log.user !== filterUser) return false;
      if (filterTargetType && log.targetType !== filterTargetType) return false;
      if (startTime && log.timestamp < startTime) return false;
      if (endTime && log.timestamp > endTime) return false;
      return true;
    });

    // 按时间倒序排列
    filteredLogs.sort(function (a, b) {
      return b.timestamp - a.timestamp;
    });

    // 分页
    var result = filteredLogs.slice(offset, offset + limit);

    return {
      logs: result,
      total: filteredLogs.length,
      offset: offset,
      limit: limit,
      hasMore: (offset + limit) < filteredLogs.length
    };
  },

  /** 获取日志统计信息 */
  getLogStats: function () {
    var logs = wx.getStorageSync('operation_logs') || [];
    var now = Date.now();
    var oneDayAgo = now - 24 * 60 * 60 * 1000;
    var oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;

    var todayLogs = logs.filter(function (log) {
      return log.timestamp >= oneDayAgo;
    });

    var weekLogs = logs.filter(function (log) {
      return log.timestamp >= oneWeekAgo;
    });

    // 按操作类型统计
    var typeStats = {
      '笔记创建': 0,
      '笔记更新': 0,
      '笔记删除': 0,
      '笔记共享': 0,
      '备份操作': 0,
      '安全设置': 0,
      '登录操作': 0,
      '其他操作': 0
    };

    logs.forEach(function (log) {
      var opType = log.operationType;
      if (opType in typeStats) {
        typeStats[opType]++;
      } else {
        typeStats['其他操作']++;
      }
    });

    return {
      totalLogs: logs.length,
      todayLogs: todayLogs.length,
      weekLogs: weekLogs.length,
      typeStats: typeStats,
      firstLogTime: logs.length > 0 ? logs[logs.length - 1].timestamp : null,
      lastLogTime: logs.length > 0 ? logs[0].timestamp : null
    };
  },

  /** 清除操作日志 */
  clearOperationLogs: function (daysToKeep) {
    if (daysToKeep === undefined || daysToKeep === null) {
      // 清除所有日志
      wx.removeStorageSync('operation_logs');
      return true;
    }

    // 清除指定天数之前的日志
    var cutoffTime = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);
    var logs = wx.getStorageSync('operation_logs') || [];
    var newLogs = logs.filter(function (log) {
      return log.timestamp >= cutoffTime;
    });

    wx.setStorageSync('operation_logs', newLogs);
    return newLogs.length;
  },

  /** 格式化日志时间 */
  formatLogTime: function (timestamp, format) {
    if (!timestamp) return '';

    format = format || 'datetime';
    var date = new Date(timestamp);
    var now = new Date();
    var diff = now.getTime() - timestamp;

    // 如果是今天
    if (date.toDateString() === now.toDateString()) {
      if (format === 'relative') {
        var minutes = Math.floor(diff / 60000);
        if (minutes < 1) return '刚刚';
        if (minutes < 60) return minutes + '分钟前';
        var hours = Math.floor(minutes / 60);
        return hours + '小时前';
      }

      var hours = date.getHours();
      var minutes = date.getMinutes();
      return '今天 ' + (hours < 10 ? '0' + hours : hours) + ':' + (minutes < 10 ? '0' + minutes : minutes);
    }

    // 如果是昨天
    var yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
      var hours = date.getHours();
      var minutes = date.getMinutes();
      return '昨天 ' + (hours < 10 ? '0' + hours : hours) + ':' + (minutes < 10 ? '0' + minutes : minutes);
    }

    // 如果是本周内
    var weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    if (date >= weekStart) {
      var weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      var weekDay = weekDays[date.getDay()];
      var hours = date.getHours();
      var minutes = date.getMinutes();
      return weekDay + ' ' + (hours < 10 ? '0' + hours : hours) + ':' + (minutes < 10 ? '0' + minutes : minutes);
    }

    // 其他情况
    var year = date.getFullYear();
    var month = date.getMonth() + 1;
    var day = date.getDate();
    var hours = date.getHours();
    var minutes = date.getMinutes();

    if (format === 'date') {
      return year + '-' + (month < 10 ? '0' + month : month) + '-' + (day < 10 ? '0' + day : day);
    }

    return year + '-' + (month < 10 ? '0' + month : month) + '-' + (day < 10 ? '0' + day : day) + ' ' +
      (hours < 10 ? '0' + hours : hours) + ':' + (minutes < 10 ? '0' + minutes : minutes);
  }
});
