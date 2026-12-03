// pages/login/login.js - 自律小筑登录页
var app = getApp();

Page({
  data: {
    phone: '',
    code: '',
    agreed: false,
    countdown: 0,
    countdownTimer: null
  },

  onUnload: function () {
    if (this.data.countdownTimer) {
      clearInterval(this.data.countdownTimer);
      this.data.countdownTimer = null;
    }
  },

  /** 协议勾选 */
  onAgreeChange: function (e) {
    this.setData({ agreed: e.detail });
  },

  /** 发送验证码 */
  sendCode: function () {
    if (this.data.countdown > 0) return;

    var phone = this.data.phone.trim();
    if (!phone) {
      wx.showToast({ title: '请输入手机号码', icon: 'none' });
      return;
    }
    if (phone.length < 11) {
      wx.showToast({ title: '请输入正确的手机号码', icon: 'none' });
      return;
    }

    // 设置固定验证码123456
    this.setData({ code: '123456' });
    wx.showToast({ title: '验证码已发送: 123456', icon: 'success' });
    this.setData({ countdown: 60 });

    var that = this;
    var timer = setInterval(function () {
      var count = that.data.countdown - 1;
      if (count <= 0) {
        clearInterval(timer);
        that.setData({ countdown: 0, countdownTimer: null });
      } else {
        that.setData({ countdown: count });
      }
    }, 1000);
    this.data.countdownTimer = timer;
  },

  /** 登录 */
  handleLogin: function () {
    var phone = this.data.phone.trim();
    var code = this.data.code.trim();

    if (!phone) {
      wx.showToast({ title: '请输入手机号码', icon: 'none' });
      return;
    }
    if (phone.length < 11) {
      wx.showToast({ title: '请输入正确的手机号码', icon: 'none' });
      return;
    }
    if (!code) {
      wx.showToast({ title: '请输入验证码', icon: 'none' });
      return;
    }
    if (code !== '123456') {
      wx.showToast({ title: '验证码错误，请输入123456', icon: 'none' });
      return;
    }
    if (!this.data.agreed) {
      wx.showToast({ title: '请先同意用户协议', icon: 'none' });
      return;
    }

    // 模拟登录成功
    wx.showLoading({ title: '登录中...' });

    var that = this;
    setTimeout(function () {
      wx.hideLoading();

      // 保存登录状态
      app.setLogin(phone);
      wx.setStorageSync('user_auth', {
        phone: phone,
        loginTime: Date.now()
      });

      wx.showToast({ title: '登录成功', icon: 'success' });

      // 跳转到目标页面，默认跳"我的"
      setTimeout(function () {
        wx.switchTab({ url: '/pages/profile/profile' });
      }, 800);
    }, 1000);
  },

  /** 微信授权登录 */
  handleWechatLogin: function () {
    if (!this.data.agreed) {
      wx.showToast({ title: '请先同意用户协议', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '授权中...' });

    var that = this;
    // 模拟微信登录
    setTimeout(function () {
      wx.hideLoading();

      var phone = '138****0000';
      app.setLogin(phone);
      wx.setStorageSync('user_auth', {
        phone: phone,
        loginTime: Date.now()
      });

      wx.showToast({ title: '登录成功', icon: 'success' });

      setTimeout(function () {
        wx.switchTab({ url: '/pages/profile/profile' });
      }, 800);
    }, 1000);
  }
});
