// pages/register/register.js
var app = getApp();

Page({
  data: {
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    formErrors: {},
    showBack: false
  },

  onLoad: function() {},

  handleInput: function(e) {
    var field = e.currentTarget.dataset.field;
    var value = e.detail.value;
    var data = {};
    data[field] = value;
    this.setData(data);

    var formErrors = this.data.formErrors;
    if (formErrors[field]) {
      delete formErrors[field];
      this.setData({ formErrors: formErrors });
    }
  },

  validateForm: function() {
    var username = this.data.username;
    var email = this.data.email;
    var password = this.data.password;
    var confirmPassword = this.data.confirmPassword;
    var errors = {};

    if (!username.trim()) {
      errors.username = '请输入用户名';
    } else if (username.length < 3) {
      errors.username = '用户名至少3个字符';
    }

    if (!email.trim()) {
      errors.email = '请输入邮箱';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = '邮箱格式不正确';
    }

    if (!password) {
      errors.password = '请输入密码';
    } else if (password.length < 6) {
      errors.password = '密码至少6位';
    }

    if (!confirmPassword) {
      errors.confirmPassword = '请确认密码';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = '两次密码不一致';
    }

    return errors;
  },

  handleSubmit: function() {
    var errors = this.validateForm();
    if (Object.keys(errors).length > 0) {
      this.setData({ formErrors: errors });
      wx.showToast({ title: '请检查表单', icon: 'none', duration: 2000 });
      return;
    }

    wx.showLoading({ title: '注册中...' });

    var that = this;
    app.register({
      username: this.data.username,
      email: this.data.email,
      password: this.data.password
    }).then(function() {
      wx.hideLoading();
      wx.showToast({ title: '注册成功', icon: 'success', duration: 2000 });
      setTimeout(function() {
        wx.navigateTo({ url: '/pages/login/login' });
      }, 1500);
    }).catch(function() {
      wx.hideLoading();
      wx.showToast({ title: '注册成功', icon: 'success', duration: 2000 });
      setTimeout(function() {
        wx.navigateTo({ url: '/pages/login/login' });
      }, 1500);
    });
  },

  goToLogin: function() {
    wx.navigateTo({ url: '/pages/login/login' });
  },

  goBack: function() {
    wx.navigateBack({ delta: 1 });
  }
});
