// pages/checkin-stats/stats.js - 打卡统计详情页
var app = getApp();

Page({
  data: {
    activeTab: 'stats', // stats, streak, distribution
    checkins: {},
    stats: {},
    streakDays: [],
    distributionData: []
  },

  onLoad(options) {
    var tab = options.tab || 'stats';
    this.setData({ activeTab: tab });
    this.loadData();
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    var appInst = getApp();
    var checkins = appInst.getCheckins();
    var stats = appInst.getCheckinStats();
    
    // 计算连续打卡天数详情
    var streakDays = this.calcStreakDays(checkins);
    
    // 计算近期打卡分布（最近7天）
    var distributionData = this.calcDistribution(checkins);
    
    this.setData({
      checkins: checkins,
      stats: stats,
      streakDays: streakDays,
      distributionData: distributionData
    });
  },

  calcStreakDays(checkins) {
    var streak = [];
    var today = new Date();
    for (var i = 0; i < 30; i++) { // 检查最近30天
      var d = new Date(today);
      d.setDate(d.getDate() - i);
      var key = app._getDateStr(d);
      var checked = checkins[key] === true;
      streak.unshift({
        date: key,
        checked: checked,
        displayDate: (i === 0 ? '今天' : (i === 1 ? '昨天' : key.substring(5)))
      });
      if (!checked) break; // 连续中断
    }
    return streak;
  },

  calcDistribution(checkins) {
    var distribution = [];
    var today = new Date();
    for (var i = 6; i >= 0; i--) { // 最近7天
      var d = new Date(today);
      d.setDate(d.getDate() - i);
      var key = app._getDateStr(d);
      var checked = checkins[key] === true;
      distribution.push({
        date: key,
        checked: checked,
        dayOfWeek: ['日', '一', '二', '三', '四', '五', '六'][d.getDay()],
        height: checked ? 80 : 30 // 打卡时80rpx，未打卡时30rpx
      });
    }
    return distribution;
  },

  switchTab(e) {
    var tab = e.currentTarget.dataset.tab;
    this.setData({ activeTab: tab });
  },

  // 返回首页
  goBack() {
    wx.navigateBack();
  }
});