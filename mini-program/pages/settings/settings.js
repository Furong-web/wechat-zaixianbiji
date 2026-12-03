// pages/settings/settings.js - 数据管理页面（简化版，仅保留导出/导入功能）
var app = getApp();

Page({
  data: {
    // 导出/导入数据相关
    showExportModal: false,
    showImportModal: false,
    importData: '',
    exportData: null
  },

  onLoad: function () {
    // 不需要加载安全设置
  },

  onShow: function () {
    // 不需要重新加载
  },

  // 导出数据
  exportData: function () {
    var exportResult = app.exportAllData();
    this.setData({
      exportData: exportResult,
      showExportModal: true
    });
  },

  copyExportData: function () {
    var data = this.data.exportData;
    if (data && data.json) {
      wx.setClipboardData({
        data: data.json,
        success: () => {
          wx.showToast({
            title: '数据已复制到剪贴板',
            icon: 'success'
          });
        }
      });
    }
  },

  saveExportFile: function () {
    var data = this.data.exportData;
    if (data && data.json) {
      var fileName = '自律小筑备份_' + new Date().toLocaleDateString() + '.json';
      
      wx.getFileSystemManager().writeFile({
        filePath: wx.env.USER_DATA_PATH + '/' + fileName,
        data: data.json,
        encoding: 'utf8',
        success: function() {
          wx.showToast({
            title: '文件保存成功',
            icon: 'success'
          });
        },
        fail: function(err) {
          console.error('保存文件失败:', err);
          wx.showToast({
            title: '保存失败',
            icon: 'none'
          });
        }
      });
    }
  },

  // 导入数据
  showImportModal: function () {
    this.setData({
      showImportModal: true,
      importData: ''
    });
  },

  hideImportModal: function () {
    this.setData({
      showImportModal: false,
      importData: ''
    });
  },

  onImportDataInput: function (e) {
    this.setData({
      importData: e.detail.value
    });
  },

  importData: function () {
    var data = this.data.importData.trim();
    if (!data) {
      wx.showToast({
        title: '请输入要导入的数据',
        icon: 'none'
      });
      return;
    }
    
    wx.showModal({
      title: '导入数据',
      content: '导入将覆盖当前所有数据，确定要继续吗？',
      success: (res) => {
        if (res.confirm) {
          var success = app.importData(data);
          if (success) {
            this.hideImportModal();
            
            wx.showModal({
              title: '导入成功',
              content: '数据导入完成，建议重新启动应用',
              showCancel: false,
              confirmText: '确定'
            });
          }
        }
      }.bind(this)
    });
  },

  // 关闭模态框
  closeModal: function () {
    this.setData({
      showExportModal: false,
      showImportModal: false,
      exportData: null,
      importData: ''
    });
  },

  // 返回首页
  goBack: function () {
    wx.navigateBack();
  }
});