// pages/journey/journey.js - 随程
var app = getApp();

var DEFAULT_PLANS = [
  { id: 'plan_demo_1', title: '今日学习计划', desc: '完成数学章节练习', date: '2026-06-08', expanded: false },
  { id: 'plan_demo_2', title: '晨间阅读', desc: '阅读《深度工作》第三章', date: '2026-06-07', expanded: false },
  { id: 'plan_demo_3', title: '项目复盘', desc: '整理本周项目进展和待办事项', date: '2026-06-05', expanded: false },
  { id: 'plan_demo_4', title: '运动打卡', desc: '跑步5公里 + 拉伸15分钟', date: '2026-06-03', expanded: false },
  { id: 'plan_demo_5', title: '周计划制定', desc: '制定下周学习与工作安排', date: '2026-06-01', expanded: false }
];

Page({
  data: {
    currentYear: 2026, currentMonth: 6, todayDate: '', todayWeekday: 0,
    todayYear: 2026, todayMonth: 6,
    weekHeaders: ['日', '一', '二', '三', '四', '五', '六'],
    plans: [], showPopup: false, newTitle: '', newDesc: '', newDate: '',
    // 详情弹窗
    showDetailPopup: false,
    selectedPlan: null
  },

  onLoad: function () { this.initData(); this.loadPlans(); },
  onShow: function () { this.loadPlans(); },

  initData: function () {
    var now = new Date();
    var year = now.getFullYear(), month = now.getMonth() + 1, day = now.getDate(), weekday = now.getDay();
    var dateStr = year + '-' + (month < 10 ? '0' + month : month) + '-' + (day < 10 ? '0' + day : day);
    this.setData({ 
      todayYear: year, 
      todayMonth: month,
      currentYear: year, 
      currentMonth: month, 
      todayDate: dateStr, 
      todayWeekday: weekday, 
      newDate: dateStr 
    });
  },

  loadPlans: function () {
    var plans = wx.getStorageSync('journey_plans');
    if (!plans || plans.length === 0) { plans = DEFAULT_PLANS; wx.setStorageSync('journey_plans', plans); }
    plans.sort(function (a, b) { if (a.date > b.date) return -1; if (a.date < b.date) return 1; return 0; });
    this.setData({ plans: plans });
  },

  savePlans: function (plans) { wx.setStorageSync('journey_plans', plans); },

  prevMonth: function () {
    var year = this.data.currentYear, month = this.data.currentMonth;
    if (month === 1) { year--; month = 12; } else { month--; }
    this.setData({ currentYear: year, currentMonth: month });
  },

  nextMonth: function () {
    var year = this.data.currentYear, month = this.data.currentMonth;
    if (month === 12) { year++; month = 1; } else { month++; }
    this.setData({ currentYear: year, currentMonth: month });
  },

  goToday: function () {
    var todayYear = this.data.todayYear;
    var todayMonth = this.data.todayMonth;
    this.setData({ currentYear: todayYear, currentMonth: todayMonth });
  },

  goBack: function () { wx.navigateBack(); },

  toggleExpand: function (e) {
    var id = e.currentTarget.dataset.id;
    var plans = this.data.plans;
    for (var i = 0; i < plans.length; i++) { if (plans[i].id === id) { plans[i].expanded = !plans[i].expanded; break; } }
    this.setData({ plans: plans });
  },

  showAddPopup: function () {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    this.setData({ showPopup: true, newTitle: '', newDesc: '' });
  },

  hideAddPopup: function () { this.setData({ showPopup: false }); },

  onTitleInput: function (e) { 
    console.log('onTitleInput 触发:', e.detail);
    this.setData({ newTitle: e.detail }); 
  },
  onDescInput: function (e) { 
    console.log('onDescInput 触发:', e.detail);
    this.setData({ newDesc: e.detail }); 
  },

  addPlan: function () {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    console.log('addPlan触发，newTitle值为:', this.data.newTitle);
    console.log('newTitle类型:', typeof this.data.newTitle);
    console.log('newTitle长度:', this.data.newTitle ? this.data.newTitle.length : 0);
    
    // 增强的trim，移除所有空白字符（包括全角空格）
    var rawTitle = this.data.newTitle || '';
    var title = rawTitle.replace(/[\s\u3000]+/g, ''); // 移除所有空白字符和全角空格
    console.log('rawTitle:', rawTitle);
    console.log('title after replace:', title);
    console.log('处理后长度:', title.length);
    
    if (!title) { 
      wx.showToast({ title: '请输入计划标题（不能为空或全是空格）', icon: 'none' }); 
      return; 
    }
    var plans = this.data.plans;
    var newPlan = {
      id: 'plan_' + new Date().getTime(),
      title: rawTitle.trim(), // 保存原始trim后的值
      desc: (this.data.newDesc || '').trim(),
      date: this.data.newDate || this.data.todayDate, expanded: false
    };
    plans.unshift(newPlan);
    plans.sort(function (a, b) { if (a.date > b.date) return -1; if (a.date < b.date) return 1; return 0; });
    this.savePlans(plans);
    this.setData({ plans: plans, showPopup: false, newTitle: '', newDesc: '' });
    wx.showToast({ title: '计划已添加', icon: 'success' });
  },

  viewPlanDetail: function (e) {
    var planId = e.currentTarget.dataset.id;
    var plans = this.data.plans;
    var plan = null;
    for (var i = 0; i < plans.length; i++) {
      if (plans[i].id === planId) {
        plan = plans[i];
        break;
      }
    }
    if (plan) {
      this.setData({
        selectedPlan: plan,
        showDetailPopup: true
      });
    }
  },

  closeDetailPopup: function () {
    this.setData({ showDetailPopup: false });
  },

  getDayNum: function (dateStr) {
    if (!dateStr) return '';
    var parts = dateStr.split('-');
    return parts[2] || '';
  }
});
