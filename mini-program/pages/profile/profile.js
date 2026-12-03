// pages/profile/profile.js - 纯本地版
var app = getApp();

Page({
  data: {
    isLoggedIn: false, maskedPhone: '', loginTime: '',
    stats: { totalNotes: 0, activeNotes: 0, archivedNotes: 0, trashNotes: 0 },
    checkinStats: { total: 0, streak: 0 },
    showExportHistory: false,
    exportHistory: [],
    showContentPreview: false,
    previewContentText: '',
    _previewItemId: null,
    showShareModal: false,
    _shareItemId: null,
    _shareFilePath: '',
    _shareFileName: ''
  },

  onShow() { this.checkLoginState(); this.loadStats(); },

  checkLoginState: function () {
    var loggedIn = app.checkLogin();
    var userInfo = app.globalData.userInfo;
    var maskedPhone = '', loginTime = '';
    if (loggedIn && userInfo) {
      var phone = userInfo.phone || '';
      if (phone.length >= 7) {
        maskedPhone = phone.substring(0, 3) + '****' + phone.substring(phone.length - 4);
      } else { maskedPhone = phone; }
      var dt = new Date(userInfo.loginTime);
      loginTime = dt.getFullYear() + '-' + (dt.getMonth() + 1 < 10 ? '0' + (dt.getMonth() + 1) : dt.getMonth() + 1) + '-' + (dt.getDate() < 10 ? '0' + dt.getDate() : dt.getDate()) + ' ' + (dt.getHours() < 10 ? '0' + dt.getHours() : dt.getHours()) + ':' + (dt.getMinutes() < 10 ? '0' + dt.getMinutes() : dt.getMinutes());
    }
    this.setData({ isLoggedIn: loggedIn, maskedPhone: maskedPhone, loginTime: loginTime });
  },

  goToLogin: function () { wx.navigateTo({ url: '/pages/login/login' }); },

  handleLogout: function () {
    var that = this;
    wx.showModal({
      title: '退出登录', content: '确定要退出登录吗？',
      success: function (res) { if (res.confirm) { app.logout(); that.checkLoginState(); wx.showToast({ title: '已退出登录', icon: 'success' }); } }
    });
  },

  loadStats() {
    var notes = app.getNotes();
    var checkinStats = app.getCheckinStats();
    var active = 0, archived = 0, trash = 0;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].isDeleted) trash++; else if (notes[i].status === 'archived') archived++; else active++;
    }
    this.setData({ stats: { totalNotes: notes.length, activeNotes: active, archivedNotes: archived, trashNotes: trash }, checkinStats: checkinStats });
  },

  goToNotes() { wx.switchTab({ url: '/pages/note/list' }); },
  goToMood() { wx.navigateTo({ url: '/pages/mood/mood' }); },

  // 导出历史相关方法
  // 根据 id 获取导出记录
  _getExportItem: function (id) {
    var history = this.data.exportHistory;
    for (var i = 0; i < history.length; i++) {
      if (history[i].id === id) return history[i];
    }
    return null;
  },

  openExportHistory: function () {
    var history = wx.getStorageSync('export_history') || [];
    // 按时间倒序排列
    history.sort(function (a, b) { return b.time - a.time; });
    var formattedHistory = history.map(function (item) {
      // 检查文件是否存在
      var exists = false;
      if (item.filePath) {
        try {
          wx.getFileSystemManager().accessSync(item.filePath);
          exists = true;
        } catch (e) { }
      }
      return {
        id: item.time,
        type: item.type || 'unknown',
        name: item.name || '未命名',
        time: item.time,
        timeStr: this.formatTime(item.time),
        size: item.size || 0,
        sizeStr: this.formatFileSize(item.size || 0),
        noteCount: item.noteCount || 0,
        filePath: item.filePath || '',
        content: item.content || '',
        fileExists: exists
      };
    }.bind(this));
    this.setData({ showExportHistory: true, exportHistory: formattedHistory });
  },

  closeExportHistory: function () {
    this.setData({ showExportHistory: false, showContentPreview: false, previewContentText: '' });
  },

  // 打开分享弹窗
  openShareModal: function (e) {
    var id = e.currentTarget.dataset.id;
    var item = this._getExportItem(id);
    this.setData({
      showShareModal: true,
      _shareItemId: id,
      _shareFilePath: item ? item.filePath : '',
      _shareFileName: item ? item.name : ''
    });
  },

  // 关闭分享弹窗
  closeShareModal: function () {
    this.setData({ showShareModal: false });
  },

  // 分享到朋友圈
  shareToTimeline: function () {
    var item = this.data._shareItemId ? this._getExportItem(this.data._shareItemId) : null;
    wx.shareToTimeline({
      title: item ? item.name : '导出文件'
    });
    this.closeShareModal();
  },

  // 复制文件路径
  copyShareFilePath: function () {
    if (this.data._shareFilePath) {
      wx.setClipboardData({
        data: this.data._shareFilePath,
        success: function () {
          wx.showToast({ title: '文件路径已复制', icon: 'success' });
        }
      });
      this.closeShareModal();
    } else {
      wx.showToast({ title: '文件路径为空', icon: 'none' });
    }
  },

  openHistoryFile: function (e) {
    wx.showToast({ title: '查看文件', icon: 'none', duration: 800 });
    var item = this._getExportItem(e.currentTarget.dataset.id);
    if (!item || !item.filePath) {
      wx.showToast({ title: '文件路径无效', icon: 'none' });
      return;
    }
    var filePath = item.filePath;
    if (item.type === 'markdown' && filePath.endsWith('.md') && !filePath.endsWith('.doc')) {
      wx.showModal({
        title: '文件格式不支持预览',
        content: '该记录是早期导出的 .md 文件，微信不支持直接预览。\n您可以点击「复制内容」获取 Markdown 源码。',
        showCancel: false,
        confirmText: '知道了'
      });
      return;
    }
    wx.openDocument({
      filePath: filePath,
      showMenu: true,
      success: function () { console.log('打开文档成功'); },
      fail: function (err) {
        console.error('打开文件失败:', err);
        wx.showModal({
          title: '无法打开文件',
          content: '文件格式不支持。\n您可以点击「复制内容」获取文件内容。',
          showCancel: false,
          confirmText: '知道了'
        });
      }
    });
  },

  copyHistoryContent: function (e) {
    wx.showToast({ title: '复制内容', icon: 'none', duration: 800 });
    var item = this._getExportItem(e.currentTarget.dataset.id);
    if (!item || !item.content) {
      wx.showToast({ title: '内容为空', icon: 'none' });
      return;
    }
    wx.setClipboardData({
      data: item.content,
      success: function () { wx.showToast({ title: '内容已复制', icon: 'success' }); }
    });
  },

  // 下载文件（重新生成文件到本地）
  downloadFile: function (e) {
    wx.showToast({ title: '下载文件', icon: 'none', duration: 800 });
    var item = this._getExportItem(e.currentTarget.dataset.id);
    if (!item || !item.content) {
      wx.showToast({ title: '内容为空，无法下载', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '下载中...' });
    var that = this;
    var fs = wx.getFileSystemManager();
    var fileName = item.name || ('导出笔记_' + item.time + '.' + (item.type === 'word' ? 'doc' : item.type === 'markdown' ? 'md' : item.type === 'json' ? 'json' : 'txt'));
    var filePath = wx.env.USER_DATA_PATH + '/' + fileName;
    var writePath = filePath;
    if (item.type === 'markdown' && !filePath.endsWith('.doc')) {
      writePath = filePath + '.doc';
    }
    var encoding = 'utf8';
    if (item.type === 'word') { encoding = 'base64'; }
    fs.writeFile({
      filePath: writePath,
      data: item.content,
      encoding: encoding,
      success: function () {
        wx.hideLoading();
        var history = wx.getStorageSync('export_history') || [];
        for (var i = 0; i < history.length; i++) {
          if (history[i].time === item.id) {
            history[i].filePath = writePath;
            try {
              var stat = fs.statSync(writePath);
              history[i].size = stat.size;
            } catch (e) { }
            break;
          }
        }
        wx.setStorageSync('export_history', history);
        // 重新加载列表（更新 fileExists 状态）
        that.openExportHistory();
        wx.showToast({ title: '下载成功', icon: 'success' });
      },
      fail: function (err) {
        wx.hideLoading();
        console.error('下载文件失败:', err);
        wx.showToast({ title: '下载失败', icon: 'none' });
      }
    });
  },

  // 显示内容预览弹框
  showContentPreview: function (e) {
    wx.showToast({ title: '预览内容', icon: 'none', duration: 800 });
    var item = this._getExportItem(e.currentTarget.dataset.id);
    if (!item || !item.content) {
      wx.showToast({ title: '内容为空', icon: 'none' });
      return;
    }
    var text = item.content;
    var previewText = text.length > 2000 ? text.substring(0, 2000) + '\n\n...(内容过长，已截断，请下载或复制完整内容)' : text;
    this.setData({ showContentPreview: true, previewContentText: previewText, _previewItemId: item.id });
  },

  // 关闭内容预览弹框
  closeContentPreview: function () {
    this.setData({ showContentPreview: false });
  },

  // 分享文件 - 通过分享弹窗内的 button open-type="share" 或右上角菜单触发
  onShareAppMessage: function (e) {
    var id = null;
    if (e.target && e.target.dataset) {
      id = e.target.dataset.id;
    }
    if (!id) id = this.data._shareItemId;
    var item = id ? this._getExportItem(id) : null;
    this.closeShareModal();
    return {
      title: (item ? item.name : '导出笔记'),
      path: '/pages/profile/profile'
    };
  },

  deleteHistory: function (e) {
    var id = e.currentTarget.dataset.id;
    if (!id) return;
    var that = this;
    wx.showModal({
      title: '删除记录',
      content: '确定要删除这条导出记录吗？',
      success: function (res) {
        if (res.confirm) {
          var history = wx.getStorageSync('export_history') || [];
          history = history.filter(function (item) { return item.time !== id; });
          wx.setStorageSync('export_history', history);
          that.openExportHistory();
          wx.showToast({ title: '已删除', icon: 'success' });
        }
      }
    });
  },

  clearAllHistory: function () {
    var that = this;
    wx.showModal({
      title: '清空历史',
      content: '确定要清空所有导出历史记录吗？',
      success: function (res) {
        if (res.confirm) {
          wx.setStorageSync('export_history', []);
          that.setData({ exportHistory: [] });
          wx.showToast({ title: '已清空', icon: 'success' });
        }
      }
    });
  },

  formatTime: function (timestamp) {
    var d = new Date(timestamp);
    var year = d.getFullYear();
    var month = (d.getMonth() + 1 < 10 ? '0' + (d.getMonth() + 1) : d.getMonth() + 1);
    var day = (d.getDate() < 10 ? '0' + d.getDate() : d.getDate());
    var hour = (d.getHours() < 10 ? '0' + d.getHours() : d.getHours());
    var minute = (d.getMinutes() < 10 ? '0' + d.getMinutes() : d.getMinutes());
    return year + '-' + month + '-' + day + ' ' + hour + ':' + minute;
  },

  formatFileSize: function (bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  },

  clearAllData() {
    var that = this;
    wx.showModal({
      title: '清除所有数据', content: '此操作将永久删除所有本地笔记、分类、打卡和心情数据，不可恢复！',
      success: function (res) { if (res.confirm) { wx.clearStorageSync(); that.loadStats(); wx.showToast({ title: '已清除所有数据', icon: 'success' }); } }
    });
  }
});
