// pages/mood/mood.js - 随缘心情记录
var app = getApp();

var quotes = [
  '自律是最高级的自由。——亚里士多德',
  '种一棵树最好的时间是十年前，其次是现在。',
  '千里之行，始于足下。——老子',
  '成功不是将来才有的，而是从决定去做的那一刻起，持续累积而成。',
  '不要等待，时机永远不会恰到好处。',
  '每一天都是一个新的开始，深呼吸，从头再来。',
  '你今天的努力，是幸运的伏笔。',
  '放弃不难，但坚持一定很酷。——东野圭吾',
  '自律即自由。——康德',
  '宝剑锋从磨砺出，梅花香自苦寒来。',
  '星光不问赶路人，时光不负有心人。',
  '只要路是对的，就不怕路远。',
  '不积跬步，无以至千里。——荀子',
  '业精于勤，荒于嬉。——韩愈',
  '每一个不曾起舞的日子，都是对生命的辜负。——尼采',
  '慢慢来，比较快。',
  '生活明朗，万物可爱，人间值得，未来可期。',
  '既然选择了远方，便只顾风雨兼程。',
  '世界以痛吻我，我要报之以歌。——泰戈尔',
  '心之所向，素履以往。'
];

var emojis = [
  { emoji: '😊', label: '开心' },
  { emoji: '😄', label: '超棒' },
  { emoji: '😐', label: '平静' },
  { emoji: '😔', label: '低落' },
  { emoji: '😢', label: '难过' }
];

Page({
  data: {
    quote: '',
    emojis: emojis,
    selectedEmoji: '',
    selectedLabel: '',
    moodNote: '',
    todayMood: null,
    historyMoods: []
  },

  onLoad() {
    this.randomQuote();
    this.loadTodayMood();
    this.loadHistory();
  },

  onShow() {
    this.loadTodayMood();
    this.loadHistory();
  },

  randomQuote() {
    var idx = Math.floor(Math.random() * quotes.length);
    this.setData({ quote: quotes[idx] });
  },

  loadTodayMood() {
    var moods = app.getMoods();
    var today = app._getDateStr();
    var todayMood = null;
    for (var i = 0; i < moods.length; i++) {
      var moodDate = app._getDateStr(new Date(moods[i].date));
      if (moodDate === today) {
        todayMood = moods[i];
        break;
      }
    }
    this.setData({ todayMood: todayMood });
  },

  loadHistory() {
    var moods = app.getMoods();
    var today = app._getDateStr();
    
    // 过滤掉今天的心情，只显示历史记录
    var history = moods.filter(function(mood) {
      var moodDate = app._getDateStr(new Date(mood.date));
      return moodDate !== today;
    }).slice(0, 20); // 显示最多20条历史记录
    
    this.setData({ historyMoods: history });
  },

  selectEmoji(e) {
    var emoji = e.currentTarget.dataset.emoji;
    var label = e.currentTarget.dataset.label;
    if (this.data.selectedEmoji === emoji) {
      this.setData({ selectedEmoji: '', selectedLabel: '' });
    } else {
      this.setData({ selectedEmoji: emoji, selectedLabel: label });
    }
  },

  onNoteInput(e) {
    this.setData({ moodNote: e.detail.value });
  },

  saveMood() {
    if (!this.data.selectedEmoji) {
      wx.showToast({ title: '请先选择一个心情', icon: 'none' });
      return;
    }
    app.saveMood({
      emoji: this.data.selectedEmoji,
      note: this.data.moodNote
    });
    this.setData({ selectedEmoji: '', selectedLabel: '', moodNote: '' });
    this.loadTodayMood();
    this.loadHistory();
    wx.showToast({ title: '心情已记录', icon: 'success' });
  },

  formatDate(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return m + '/' + day;
  },

  formatTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var h = d.getHours();
    var min = d.getMinutes();
    return (h < 10 ? '0' + h : h) + ':' + (min < 10 ? '0' + min : min);
  },

  onShareAppMessage() {
    return {
      title: '自律小筑 - 今天也要开心哦！',
      path: '/pages/mood/mood'
    };
  }
});
