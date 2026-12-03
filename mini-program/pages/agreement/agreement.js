// 用户协议页面逻辑
Page({
  data: {
    // 协议更新日期
    updateDate: '2026年6月8日'
  },

  onLoad(options) {
    // 页面加载时触发

  },

  onReady() {
    // 页面渲染完成时触发
  },

  onShow() {
    // 页面显示时触发
  },

  onHide() {
    // 页面隐藏时触发
  },

  onUnload() {
    // 页面卸载时触发
  },

  // 返回登录页面
  goBack() {
    wx.navigateBack({
      delta: 1
    })
  }
})