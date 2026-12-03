// pages/index/index.js - 自律小筑首页
var app = getApp();

Page({
  data: {
    currentYear: 2026, currentMonth: 6, today: 6, todayDateStr: '',
    calendarDays: [], weekHeaders: ['日', '一', '二', '三', '四', '五', '六'],
    isCheckedIn: false,
    stats: { totalCheckins: 0, streak: 0, planCount: 804 },
    selectedDay: null,
    showCheckinModal: false,
    showAffirmationModal: false,
    affirmationText: '',
    // 图表相关
    chartType: 'bar', // bar, line, pie
    chartData: [] // 初始化为空数组，将在refreshData中填充
  },

  onLoad() { this.initData(); },
  onShow() {
    this.refreshData();
    this.checkDailyCheckinModal();
  },

  initData() {
    var now = new Date();
    var year = now.getFullYear(), month = now.getMonth() + 1, day = now.getDate();
    this.setData({ currentYear: year, currentMonth: month, today: day, todayDateStr: year + '年' + month + '月' + day + '日' });
    this.generateCalendar(year, month);
    this.refreshData();
  },

  refreshData() {
    var a = getApp();
    var isLoggedIn = a.checkLogin();
    var checkinStats = a.getCheckinStats();
    var plans = wx.getStorageSync('journey_plans') || [];
    var chartData = this.calcChartData();

    // 未登录时，强制显示"未打卡"状态
    var isCheckedIn = isLoggedIn ? a.isTodayCheckedIn() : false;
    // 未登录时，统计数据也清零
    var stats = {
      totalCheckins: isLoggedIn ? checkinStats.total : 0,
      streak: isLoggedIn ? checkinStats.streak : 0,
      planCount: isLoggedIn ? plans.length : 0
    };

    this.setData({
      isCheckedIn: isCheckedIn,
      stats: stats,
      chartData: chartData
    });

    // 刷新日历，更新已打卡状态
    if (this.data.currentYear && this.data.currentMonth) {
      this.generateCalendar(this.data.currentYear, this.data.currentMonth);
    }
  },

  // 计算图表数据（最近7天打卡分布）
  calcChartData() {
    var appInst = getApp();
    var checkins = appInst.getCheckins();
    var today = new Date();
    var chartData = [];
    var dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

    for (var i = 6; i >= 0; i--) {
      var d = new Date(today);
      d.setDate(d.getDate() - i);
      var key = appInst._getDateStr(d);
      var checked = checkins[key] === true;

      // 将打卡状态转换为数值：已打卡为8（高度64rpx），未打卡为1（高度8rpx）
      chartData.push({
        label: dayNames[d.getDay()],
        value: checked ? 8 : 1
      });
    }

    return chartData;
  },

  generateCalendar(year, month) {
    var days = [];
    var firstDay = new Date(year, month - 1, 1).getDay();
    var daysInMonth = new Date(year, month, 0).getDate();
    var prevMonthDays = new Date(year, month - 1, 0).getDate();
    var now = new Date(), todayYear = now.getFullYear(), todayMonth = now.getMonth() + 1, todayDay = now.getDate();

    var appInst = getApp();
    var isLoggedIn = appInst.checkLogin();
    var checkins = isLoggedIn ? appInst.getCheckins() : {};

    for (var i = firstDay - 1; i >= 0; i--)
      days.push({ day: prevMonthDays - i, isCurrentMonth: false, isToday: false, dateStr: '', isSelected: false, isChecked: false });
    for (var j = 1; j <= daysInMonth; j++) {
      var isToday = (year === todayYear && month === todayMonth && j === todayDay);
      var dateStr = year + '-' + (month < 10 ? '0' + month : month) + '-' + (j < 10 ? '0' + j : j);
      var isChecked = checkins[dateStr] === true;
      days.push({ day: j, isCurrentMonth: true, isToday: isToday, dateStr: dateStr, isSelected: false, isChecked: isChecked });
    }
    for (var k = 1, remaining = 42 - days.length; k <= remaining; k++)
      days.push({ day: k, isCurrentMonth: false, isToday: false, dateStr: '', isSelected: false, isChecked: false });
    this.setData({ calendarDays: days, selectedDay: null });
  },

  prevMonth() {
    var year = this.data.currentYear, month = this.data.currentMonth;
    if (month === 1) { year--; month = 12; } else { month--; }
    this.setData({ currentYear: year, currentMonth: month });
    this.generateCalendar(year, month);
  },

  nextMonth() {
    var year = this.data.currentYear, month = this.data.currentMonth;
    if (month === 12) { year++; month = 1; } else { month++; }
    this.setData({ currentYear: year, currentMonth: month });
    this.generateCalendar(year, month);
  },

  onDayTap(e) {
    var day = e.currentTarget.dataset.day;
    if (!day.isCurrentMonth) return;

    // 更新选中状态
    var calendarDays = this.data.calendarDays;
    var selectedDay = this.data.selectedDay;
    if (selectedDay && selectedDay.dateStr) {
      // 取消之前选中的状态
      for (var i = 0; i < calendarDays.length; i++) {
        if (calendarDays[i].dateStr === selectedDay.dateStr) {
          calendarDays[i].isSelected = false;
          break;
        }
      }
    }

    // 设置新的选中状态
    for (var j = 0; j < calendarDays.length; j++) {
      if (calendarDays[j].dateStr === day.dateStr) {
        calendarDays[j].isSelected = true;
        break;
      }
    }

    this.setData({
      calendarDays: calendarDays,
      selectedDay: day
    });

    var checkins = getApp().getCheckins();
    var dateStr = day.dateStr;
    var isChecked = checkins[dateStr] === true;

    wx.showToast({
      title: dateStr + (isChecked ? ' 已打卡' : ' 未打卡'),
      icon: 'none',
      duration: 2000
    });
  },

  handleCheckin(showAffirmation = true) {
    var a = getApp();
    if (!a.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    if (a.isTodayCheckedIn()) { wx.showToast({ title: '今日已打卡，继续保持！', icon: 'none' }); return; }
    a.checkinToday();
    this.setData({ isCheckedIn: true });
    this.refreshData();
    wx.showToast({ title: '打卡成功！', icon: 'success' });
    if (showAffirmation) {
      this.showAffirmation();
    }
  },

  goToNotes() {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    wx.switchTab({ url: '/pages/note/list' });
  },

  goToJourney() {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    wx.switchTab({ url: '/pages/journey/journey' });
  },

  goToCheckinStats() {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    wx.navigateTo({ url: '/pages/checkin-stats/stats' });
  },

  goToStreakDetail() {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    wx.navigateTo({ url: '/pages/checkin-stats/stats?tab=streak' });
  },

  goToDistribution() {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    wx.navigateTo({ url: '/pages/checkin-stats/stats?tab=distribution' });
  },

  // 检查是否需要显示每日打卡弹窗
  checkDailyCheckinModal() {
    var a = getApp();
    // 未登录时不显示打卡弹窗
    if (!a.checkLogin()) return;

    if (a.isTodayCheckedIn()) return; // 如果已打卡，不显示弹窗

    // 检查用户是否已经关闭过今天的弹窗
    var todayStr = new Date().getFullYear() + '-' + (new Date().getMonth() + 1) + '-' + new Date().getDate();
    var closedModal = wx.getStorageSync('checkinModalClosed_' + todayStr);
    if (!closedModal) {
      // 显示打卡弹窗
      this.setData({ showCheckinModal: true });
    }
  },

  // 弹窗内打卡
  handleModalCheckin() {
    var a = getApp();
    if (!a.checkLogin()) {
      wx.navigateTo({ url: '/pages/login/login' });
      this.closeCheckinModal();
      return;
    }
    if (a.isTodayCheckedIn()) {
      wx.showToast({ title: '今日已打卡，继续保持！', icon: 'none' });
      this.closeCheckinModal();
      return;
    }
    a.checkinToday();
    this.setData({ isCheckedIn: true });
    this.refreshData();
    this.closeCheckinModal();
    // 显示肯定语弹窗
    this.showAffirmation();
  },

  // 关闭打卡弹窗
  closeCheckinModal() {
    // 记录今天已关闭弹窗，避免重复显示
    var todayStr = new Date().getFullYear() + '-' + (new Date().getMonth() + 1) + '-' + new Date().getDate();
    wx.setStorageSync('checkinModalClosed_' + todayStr, true);
    this.setData({ showCheckinModal: false });
  },

  // 显示每日肯定语弹窗
  showAffirmation() {
    // 每日肯定语列表（与主题色一致）
    var affirmations = [
      '你今天的努力，是明天幸运的伏笔！',
      '自律给你自由，坚持成就未来！',
      '每一步都算数，每一天都值得！',
      '你今天的样子，藏着未来的影子！',
      '心怀希望，所向披靡！',
      '努力的人，终将闪闪发光！',
      '你的坚持，终将美好！',
      '今天也要全力以赴，成为更好的自己！'
    ];
    // 随机选择一条
    var randomIndex = Math.floor(Math.random() * affirmations.length);
    this.setData({
      showAffirmationModal: true,
      affirmationText: affirmations[randomIndex]
    });
  },

  // 关闭肯定语弹窗
  closeAffirmation() {
    this.setData({ showAffirmationModal: false });
  },

  // 切换图表类型
  switchChartType(e) {
    var type = e.currentTarget.dataset.type;
    this.setData({ chartType: type });
  }
});
