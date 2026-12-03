// pages/notes/detail.js - 纯本地存储版
var app = getApp();

Page({
  data: {
    note: null,
    noteId: '',
    formattedContent: '',
    formattedSegments: [],
    // 模态框状态
    showTagsModal: false,
    showShareModal: false,
    showHistoryModal: false,
    // 标签相关
    newTag: '',
    suggestedTags: ['工作', '学习', '生活', '灵感', '会议', '计划'],
    // 共享相关
    sharePhone: '',
    sharePermission: 'read'
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ noteId: options.id });
      this.loadNote(options.id);
    }
  },

  onShow() {
    if (this.data.noteId) {
      this.loadNote(this.data.noteId);
    }
  },

  loadNote(id) {
    var notes = app.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === id) {
        var note = JSON.parse(JSON.stringify(notes[i])); // 深拷贝避免修改原数据
        var segments = this.parseContent(note.content || '');

        // 预处理时间格式（WXML中不能直接调用JS方法）
        note.formattedCreatedAt = this.formatTime(note.createdAt);
        note.formattedUpdatedAt = this.formatTime(note.updatedAt);

        // 初始化历史版本数组（如果不存在）
        if (!note.history) note.history = [];

        // 预处理历史版本时间
        if (note.history.length > 0) {
          for (var j = 0; j < note.history.length; j++) {
            note.history[j].formattedUpdatedAt = this.formatTime(note.history[j].updatedAt);
          }
        }

        this.setData({
          note: note,
          formattedSegments: segments
        });
        return;
      }
    }
    this.setData({ note: null });
  },

  /** 解析标记语法为结构化段落 */
  parseContent(content) {
    var segments = [];
    var lines = content.split('\n');
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      if (trimmed === '') {
        // 空行 = 段落分隔，只在前一个不是空段落时添加
        if (segments.length > 0 && segments[segments.length - 1].type !== 'break') {
          segments.push({ type: 'break' });
        }
        i++;
        continue;
      }

      // 列表项 - 以 - 开头
      if (trimmed.indexOf('- ') === 0 || trimmed.indexOf('-') === 0) {
        var itemText = trimmed.substring(1).trim();
        segments.push({
          type: 'list-item',
          text: itemText,
          boldParts: this.renderBold(itemText)
        });
        i++;
        continue;
      }

      // 普通段落
      segments.push({
        type: 'paragraph',
        text: trimmed,
        boldParts: this.renderBold(trimmed)
      });
      i++;
    }

    return segments;
  },

  /** 渲染粗体标记 **text** */
  renderBold(text) {
    var parts = [];
    var remaining = text;
    while (remaining.length > 0) {
      var startIdx = remaining.indexOf('**');
      if (startIdx === -1) {
        parts.push({ text: remaining, bold: false });
        break;
      }
      if (startIdx > 0) {
        parts.push({ text: remaining.substring(0, startIdx), bold: false });
      }
      var endIdx = remaining.indexOf('**', startIdx + 2);
      if (endIdx === -1) {
        parts.push({ text: remaining.substring(startIdx), bold: false });
        break;
      }
      parts.push({ text: remaining.substring(startIdx + 2, endIdx), bold: true });
      remaining = remaining.substring(endIdx + 2);
    }
    return parts;
  },

  goToEdit() {
    wx.navigateTo({ url: '/pages/note/edit?id=' + this.data.noteId });
  },

  handleDelete() {
    var that = this;
    wx.showModal({
      title: '删除笔记',
      content: '确定要删除这条笔记吗？可在回收站恢复。',
      success: function (res) {
        if (res.confirm) {
          app.deleteNote(that.data.noteId);
          wx.showToast({ title: '已移到回收站', icon: 'success' });
          setTimeout(function () { wx.navigateBack({ delta: 1 }); }, 1000);
        }
      }
    });
  },

  onShareAppMessage() {
    var note = this.data.note;
    return {
      title: (note && note.title) || '自律小筑笔记',
      path: '/pages/note/detail?id=' + this.data.noteId
    };
  },

  formatTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    var h = d.getHours();
    var min = d.getMinutes();
    return y + '/' + (m < 10 ? '0' + m : m) + '/' + (day < 10 ? '0' + day : day) + ' ' + (h < 10 ? '0' + h : h) + ':' + (min < 10 ? '0' + min : min);
  },

  /** 标签功能 */

  openTagsModal() {
    this.setData({ showTagsModal: true });
  },

  closeTagsModal() {
    this.setData({ showTagsModal: false, newTag: '' });
  },

  stopPropagation(e) {
    // 阻止事件冒泡
  },

  onTagInput(e) {
    this.setData({ newTag: e.detail.value });
  },

  addTag() {
    var tag = this.data.newTag.trim();
    if (!tag) {
      wx.showToast({ title: '请输入标签', icon: 'none' });
      return;
    }

    app.addTag(this.data.noteId, tag);
    this.loadNote(this.data.noteId);
    this.setData({ newTag: '' });
    wx.showToast({ title: '标签已添加', icon: 'success' });
  },

  removeTag(e) {
    var tag = e.currentTarget.dataset.tag;
    var that = this;
    wx.showModal({
      title: '移除标签',
      content: '确定要移除标签 #' + tag + ' 吗？',
      success: function (res) {
        if (res.confirm) {
          app.removeTag(that.data.noteId, tag);
          that.loadNote(that.data.noteId);
          wx.showToast({ title: '标签已移除', icon: 'success' });
        }
      }
    });
  },

  useSuggestedTag(e) {
    var tag = e.currentTarget.dataset.tag;
    this.setData({ newTag: tag });
  },

  /** 共享功能 */

  openShareModal() {
    this.setData({
      showShareModal: true,
      sharePhone: '',
      sharePermission: 'read'
    });
  },

  closeShareModal() {
    this.setData({ showShareModal: false });
  },

  onSharePhoneInput(e) {
    this.setData({ sharePhone: e.detail.value });
  },

  onPermissionChange(e) {
    this.setData({ sharePermission: e.detail.value });
  },

  togglePublic(e) {
    var isPublic = e.detail.value;
    app.setNotePublic(this.data.noteId, isPublic);
    this.loadNote(this.data.noteId);
    wx.showToast({
      title: isPublic ? '笔记已设为公开' : '笔记已设为私有',
      icon: 'success'
    });
  },

  addShare() {
    var phone = this.data.sharePhone.trim();
    if (!phone || phone.length !== 11) {
      wx.showToast({ title: '请输入正确的11位手机号', icon: 'none' });
      return;
    }

    app.shareNote(this.data.noteId, phone, this.data.sharePermission);
    this.loadNote(this.data.noteId);
    this.setData({ sharePhone: '' });
    wx.showToast({
      title: '已共享给 ' + phone,
      icon: 'success'
    });
  },

  removeShare(e) {
    var phone = e.currentTarget.dataset.phone;
    var that = this;
    wx.showModal({
      title: '移除共享',
      content: '确定要移除对 ' + phone + ' 的共享吗？',
      success: function (res) {
        if (res.confirm) {
          app.unshareNote(that.data.noteId, phone);
          that.loadNote(that.data.noteId);
          wx.showToast({ title: '共享已移除', icon: 'success' });
        }
      }
    });
  },

  /** 版本历史功能 */

  openHistoryModal() {
    this.setData({ showHistoryModal: true });
  },

  closeHistoryModal() {
    this.setData({ showHistoryModal: false });
  },

  viewHistoryVersion(e) {
    var index = e.currentTarget.dataset.index;
    var historyItem = this.data.note.history[index];
    var that = this;

    wx.showModal({
      title: '查看历史版本 v' + historyItem.version,
      content: '是否要恢复到此版本？',
      confirmText: '恢复',
      cancelText: '仅查看',
      success: function (res) {
        if (res.confirm) {
          app.restoreToVersion(that.data.noteId, index);
          that.loadNote(that.data.noteId);
          that.setData({ showHistoryModal: false });
          wx.showToast({ title: '已恢复到版本 v' + historyItem.version, icon: 'success' });
        } else {
          // 显示版本详情
          wx.showModal({
            title: '历史版本 v' + historyItem.version,
            content: '标题: ' + (historyItem.title || '无标题') + '\n\n内容预览: ' +
              (historyItem.content ? historyItem.content.substring(0, 100) + '...' : '无内容'),
            showCancel: false,
            confirmText: '关闭'
          });
        }
      }
    });
  }
});
