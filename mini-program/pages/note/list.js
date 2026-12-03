// pages/notes/list.js - 纯本地存储版
var app = getApp();

Page({
  data: {
    notes: [], filteredNotes: [], categories: [],
    selectedCategory: '',
    activeTab: 'active', showCategoryPicker: false, newCategoryName: '',
    selectedQuadrant: '', showCategoryStats: false, categoryChartData: [],
    // 高级功能
    selectedNotes: [],
    showBatchMenu: false,
    showExportMenu: false,
    exportFormat: 'text',
    exportScope: 'current',
    // 导出功能重定向
    showExportRedirectModal: false,
    // 搜索
    searchValue: ''
  },

  onShow() { this.loadData(); },

  loadData() {
    console.log('loadData调用');
    var allNotes = app.getNotes();
    var categories = app.getCategories();

    console.log('加载的笔记数量:', allNotes.length);
    console.log('加载的分类数量:', categories.length);

    // 计算每个分类的笔记数量
    var categoryStats = {};
    var categoryLatestNotes = {};

    for (var i = 0; i < allNotes.length; i++) {
      var note = allNotes[i];
      // 仅统计活跃且未删除的笔记
      if (note.isDeleted || note.status === 'archived') continue;
      var catName = note.category || '';
      if (catName) {
        categoryStats[catName] = (categoryStats[catName] || 0) + 1;

        // 记录每个分类的最新笔记（按更新时间排序）
        if (!categoryLatestNotes[catName] ||
          (note.updatedAt || 0) > (categoryLatestNotes[catName].updatedAt || 0)) {
          categoryLatestNotes[catName] = note;
        }
      }
    }

    // 为每个分类添加count属性和最新笔记预览
    var categoriesWithCount = categories.map(function (cat) {
      var latestNote = categoryLatestNotes[cat.name];
      var preview = '';
      if (latestNote) {
        preview = latestNote.title || latestNote.content || '';
        if (preview.length > 12) {
          preview = preview.substring(0, 12) + '...';
        }
      }

      return Object.assign({}, cat, {
        count: categoryStats[cat.name] || 0,
        latestPreview: preview
      });
    });

    this.setData({ notes: allNotes, categories: categoriesWithCount });
    this.applyFilters();
  },

  applyFilters() {
    var notes = this.data.notes;
    var category = this.data.selectedCategory;
    var tab = this.data.activeTab;
    var search = (this.data.searchValue || '').toLowerCase().trim();
    var filtered = [];

    for (var i = 0; i < notes.length; i++) {
      var note = notes[i];
      if (tab === 'trash') { if (note.isDeleted) filtered.push(note); }
      else if (tab === 'archived') { if (!note.isDeleted && note.status === 'archived') filtered.push(note); }
      else { if (!note.isDeleted && note.status !== 'archived') filtered.push(note); }
    }

    if (category) {
      var catFiltered = [];
      for (var j = 0; j < filtered.length; j++) { if (filtered[j].category === category) catFiltered.push(filtered[j]); }
      filtered = catFiltered;
    }

    // 搜索过滤：按标题或内容匹配
    if (search) {
      var searchFiltered = [];
      for (var k = 0; k < filtered.length; k++) {
        var n = filtered[k];
        var title = (n.title || '').toLowerCase();
        var content = (n.content || '').toLowerCase();
        if (title.indexOf(search) !== -1 || content.indexOf(search) !== -1) {
          searchFiltered.push(n);
        }
      }
      filtered = searchFiltered;
    }

    filtered.sort(function (a, b) {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
    this.setData({ filteredNotes: filtered });
  },

  switchTab(e) {
    var tab = e.currentTarget.dataset.tab;
    this.setData({ activeTab: tab, selectedCategory: '' });
    this.applyFilters();
  },

  selectCategory(e) {
    var cat = e.currentTarget.dataset.cat;
    this.setData({
      selectedCategory: cat === this.data.selectedCategory ? '' : cat
    });
    this.applyFilters();
  },

  // 查看分类详情
  viewCategoryDetail(e) {
    var catName = e.currentTarget.dataset.cat;
    var notes = this.data.notes;
    var categoryNotes = [];

    for (var i = 0; i < notes.length; i++) {
      var note = notes[i];
      if (note.category === catName && !note.isDeleted && note.status !== 'archived') {
        categoryNotes.push(note);
      }
    }

    // 存储当前分类详情数据，供详情页面使用
    wx.setStorageSync('categoryDetail', {
      name: catName,
      notes: categoryNotes,
      count: categoryNotes.length
    });

    // 跳转到分类详情页面
    wx.navigateTo({
      url: '/pages/note/category-detail?category=' + catName
    });
  },

  showCategoryManager() { this.setData({ showCategoryPicker: true, newCategoryName: '' }); },
  hideCategoryPicker() { this.setData({ showCategoryPicker: false }); },
  onCategoryNameInput(e) {
    this.setData({ newCategoryName: e.detail.value });
  },

  addCategory() {
    var name = this.data.newCategoryName.trim();
    if (!name) { wx.showToast({ title: '请输入分类名', icon: 'none' }); return; }
    app.saveCategory(name);
    this.setData({ categories: app.getCategories(), newCategoryName: '' });
    wx.showToast({ title: '分类已添加', icon: 'success' });
  },

  deleteCategory(e) {
    var id = e.currentTarget.dataset.id;
    var that = this;
    wx.showModal({
      title: '删除分类', content: '确定删除该分类？笔记不会被删除。',
      success: function (res) { if (res.confirm) { app.deleteCategory(id); that.setData({ categories: app.getCategories() }); } }
    });
  },

  goToDetail(e) {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    wx.navigateTo({ url: '/pages/note/detail?id=' + e.currentTarget.dataset.id });
  },

  goToEdit(e) {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    wx.navigateTo({ url: '/pages/note/edit?id=' + e.currentTarget.dataset.id });
  },

  togglePin(e) { app.togglePin(e.currentTarget.dataset.id); this.loadData(); },
  toggleArchive(e) { app.toggleArchive(e.currentTarget.dataset.id); this.loadData(); },

  // 单条笔记导出 - 支持 Markdown / Word 格式
  exportSingleNote(e) {
    var noteId = e.currentTarget.dataset.id;
    var note = app.getNote(noteId);
    if (!note) {
      wx.showToast({ title: '笔记不存在', icon: 'none' });
      return;
    }

    var that = this;
    // 先选择导出格式
    wx.showActionSheet({
      itemList: ['Markdown 文件 (.md)', 'Word 文档 (.doc)'],
      success: function (res) {
        if (res.tapIndex === 0) {
          that.exportSingleNoteAsMarkdown(note);
        } else {
          that.exportSingleNoteAsWord(note);
        }
      }
    });
  },

  // 导出单条笔记为 Markdown
  exportSingleNoteAsMarkdown: function (note) {
    var that = this;
    wx.showLoading({ title: '正在导出 Markdown...', mask: true });

    var md = '';
    md += '# ' + (note.title || '无标题') + '\n\n';

    // 元数据
    md += '> **分类**：' + (note.category || '未分类') + '  \n';
    md += '> **创建时间**：' + this.formatTime(note.createdAt) + '  \n';
    md += '> **更新时间**：' + this.formatTime(note.updatedAt) + '  \n';
    if (note.tags && note.tags.length > 0) {
      md += '> **标签**：' + note.tags.map(function (t) { return '`' + t + '`'; }).join('、') + '  \n';
    }
    md += '> **状态**：' + (note.status === 'archived' ? '已归档' : '活跃') + '  \n';
    if (note.pinned) md += '> **置顶**：是  \n';
    md += '\n---\n\n';

    // 内容
    md += (note.content || '暂无内容') + '\n\n';
    md += '---\n\n';
    md += '*导出自 **自律小筑** — ' + new Date().toLocaleString() + '*\n';

    // 文件名 - 使用 .md.doc 后缀，微信支持打开 .doc 文件
    var fileName = (note.title || '无标题').replace(/[\/\?<>\\:\*\|"]/g, '_') + '.md.doc';
    var content = md;
    var dataSize = content.length;

    // 保存文件
    var filePath = wx.env.USER_DATA_PATH + '/' + fileName;
    wx.getFileSystemManager().writeFile({
      filePath: filePath,
      data: content,
      encoding: 'utf8',
      success: function () {
        // 记录导出历史
        that.recordExportHistory({
          type: 'markdown',
          name: fileName,
          time: Date.now(),
          size: dataSize,
          noteCount: 1,
          filePath: filePath,
          content: content
        });

        wx.hideLoading();

        wx.showModal({
          title: '✅ Markdown 导出成功',
          content: '文件：' + fileName + '\n\n📌 可选择打开预览文件，或复制内容到剪贴板。',
          confirmText: '打开文件',
          cancelText: '复制内容',
          success: function (res2) {
            if (res2.confirm) {
              // 打开文件（.doc 后缀，微信支持预览）
              wx.openDocument({
                filePath: filePath,
                showMenu: true,
                success: function () {
                  console.log('打开文档成功');
                },
                fail: function () {
                  wx.showToast({ title: '文件已保存，请在导出历史中查看', icon: 'none' });
                }
              });
            } else {
              // 复制内容
              wx.setClipboardData({
                data: content,
                success: function () {
                  wx.showToast({ title: 'Markdown 内容已复制', icon: 'success' });
                }
              });
            }
          }
        });
      },
      fail: function (err) {
        wx.hideLoading();
        console.error('导出失败:', err);
        // 降级方案 - 复制内容
        wx.setClipboardData({
          data: content,
          success: function () {
            wx.showToast({ title: '已复制Markdown到剪贴板', icon: 'success' });
          }
        });
      }
    });
  },

  // 导出单条笔记为 Word 文档（HTML 格式 .doc）
  exportSingleNoteAsWord: function (note) {
    var that = this;
    wx.showLoading({ title: '正在导出 Word 文档...', mask: true });

    var title = (note.title || '无标题').replace(/[\/\?<>\\:\*\|"]/g, '_');
    var html = '<!DOCTYPE html>\n';
    html += '<html>\n<head>\n';
    html += '<meta charset="utf-8">\n';
    html += '<title>' + title + '</title>\n';
    html += '<style>\n';
    html += 'body { font-family: "Microsoft YaHei", "微软雅黑", "PingFang SC", sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; color: #333; line-height: 1.8; }\n';
    html += 'h1 { color: #1A1D29; font-size: 24px; border-bottom: 2px solid #3B82F6; padding-bottom: 12px; margin-bottom: 20px; }\n';
    html += '.meta { background: #F8FAFC; padding: 16px 20px; border-radius: 8px; margin-bottom: 24px; font-size: 14px; color: #666; }\n';
    html += '.meta p { margin: 4px 0; }\n';
    html += '.meta strong { color: #333; }\n';
    html += '.tag { display: inline-block; background: #EFF6FF; color: #3B82F6; padding: 2px 10px; border-radius: 4px; font-size: 12px; margin: 2px; }\n';
    html += '.content { font-size: 16px; color: #333; line-height: 1.8; white-space: pre-wrap; }\n';
    html += '.footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #E5E7EB; font-size: 12px; color: #999; text-align: center; }\n';
    html += '</style>\n</head>\n<body>\n';

    html += '<h1>' + (note.title || '无标题') + '</h1>\n';

    html += '<div class="meta">\n';
    html += '<p><strong>分类：</strong>' + (note.category || '未分类') + '</p>\n';
    html += '<p><strong>创建时间：</strong>' + this.formatTime(note.createdAt) + '</p>\n';
    html += '<p><strong>更新时间：</strong>' + this.formatTime(note.updatedAt) + '</p>\n';
    if (note.tags && note.tags.length > 0) {
      html += '<p><strong>标签：</strong>';
      for (var i = 0; i < note.tags.length; i++) {
        html += '<span class="tag">' + note.tags[i] + '</span> ';
      }
      html += '</p>\n';
    }
    html += '<p><strong>状态：</strong>' + (note.status === 'archived' ? '已归档' : '活跃') + '</p>\n';
    if (note.pinned) html += '<p><strong>置顶：</strong>是</p>\n';
    html += '</div>\n';

    html += '<div class="content">';
    var content = (note.content || '暂无内容');
    var lines = content.split('\n');
    for (var j = 0; j < lines.length; j++) {
      var line = lines[j];
      if (line.trim() === '') {
        html += '<br>';
      } else if (line.trim().startsWith('## ')) {
        html += '<h2>' + line.trim().substring(3) + '</h2>';
      } else if (line.trim().startsWith('- ')) {
        html += '<li>' + line.trim().substring(2) + '</li>';
      } else {
        html += '<p>' + line + '</p>';
      }
    }
    html += '</div>\n';

    html += '<div class="footer">导出自 自律小筑 — ' + new Date().toLocaleString() + '</div>\n';
    html += '</body>\n</html>';

    var fileName = title + '.doc';
    var dataSize = html.length;

    // 保存文件
    var filePath = wx.env.USER_DATA_PATH + '/' + fileName;
    wx.getFileSystemManager().writeFile({
      filePath: filePath,
      data: html,
      encoding: 'utf8',
      success: function () {
        that.recordExportHistory({
          type: 'word',
          name: fileName,
          time: Date.now(),
          size: dataSize,
          noteCount: 1,
          filePath: filePath,
          content: html
        });

        wx.hideLoading();

        wx.showModal({
          title: '✅ Word 文档导出成功',
          content: '文件：' + fileName + '\n\n📌 去哪里查看？\n前往「我的 → 数据导出 → 导出历史」可查看所有导出记录。',
          confirmText: '打开文件',
          cancelText: '关闭',
          success: function (res2) {
            if (res2.confirm) {
              wx.openDocument({
                filePath: filePath,
                showMenu: true,
                success: function () {
                  console.log('打开文档成功');
                },
                fail: function (err) {
                  console.error('打开文档失败:', err);
                  wx.showToast({ title: '文件已保存，请手动打开', icon: 'none' });
                }
              });
            }
          }
        });
      },
      fail: function (err) {
        wx.hideLoading();
        console.error('导出失败:', err);
        wx.setClipboardData({
          data: html,
          success: function () {
            wx.showToast({ title: '已复制HTML到剪贴板', icon: 'success' });
          }
        });
      }
    });
  },

  // 记录导出历史（复用 export 页面的存储 key）
  recordExportHistory(exportInfo) {
    var history = wx.getStorageSync('export_history') || [];
    var historyItem = {
      id: 'export_' + exportInfo.time + '_' + Math.floor(Math.random() * 10000),
      type: exportInfo.type || 'text',
      name: exportInfo.name,
      time: exportInfo.time,
      size: exportInfo.size || 0,
      noteCount: exportInfo.noteCount || 0,
      filePath: exportInfo.filePath || '',
      content: exportInfo.content || ''
    };
    history.unshift(historyItem);
    if (history.length > 50) {
      history = history.slice(0, 50);
    }
    wx.setStorageSync('export_history', history);
  },

  handleDelete(e) {
    var id = e.currentTarget.dataset.id;
    var that = this;
    wx.showModal({
      title: '删除笔记', content: '确定要删除这条笔记吗？可在回收站恢复。',
      success: function (res) { if (res.confirm) { app.deleteNote(id); that.loadData(); wx.showToast({ title: '已移到回收站', icon: 'success' }); } }
    });
  },

  restoreNote(e) { app.restoreNote(e.currentTarget.dataset.id); this.loadData(); wx.showToast({ title: '已恢复', icon: 'success' }); },

  permanentDelete(e) {
    var id = e.currentTarget.dataset.id;
    var that = this;
    wx.showModal({
      title: '永久删除', content: '此操作不可恢复，确定永久删除？',
      success: function (res) { if (res.confirm) { app.permanentDelete(id); that.loadData(); wx.showToast({ title: '已永久删除', icon: 'success' }); } }
    });
  },

  onShareAppMessage() { return { title: '自律小筑 - 打卡自律，收纳日程', path: '/pages/index/index' }; },

  shareNote(e) {
    var id = e.currentTarget.dataset.id;
    var notes = this.data.filteredNotes;
    for (var i = 0; i < notes.length; i++) { if (notes[i].id === id) return { title: notes[i].title || '自律小筑笔记', path: '/pages/note/detail?id=' + id }; }
  },

  formatTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    var y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate(), h = d.getHours(), min = d.getMinutes();
    return y + '/' + (m < 10 ? '0' + m : m) + '/' + (day < 10 ? '0' + day : day) + ' ' + (h < 10 ? '0' + h : h) + ':' + (min < 10 ? '0' + min : min);
  },

  // 分类编辑功能
  editCategory(e) {
    var catId = e.currentTarget.dataset.id;
    var catName = e.currentTarget.dataset.name;
    var that = this;

    wx.showModal({
      title: '编辑分类',
      content: '请输入新的分类名称',
      editable: true,
      placeholderText: catName,
      success: function (res) {
        if (res.confirm && res.content && res.content.trim()) {
          var newName = res.content.trim();
          if (newName === catName) return;

          // 更新分类名称
          app.updateCategory(catId, newName);
          that.loadData();
          wx.showToast({ title: '分类已更新', icon: 'success' });
        }
      }
    });
  },

  // 分类统计柱形图
  showCategoryStats() {
    var categories = this.data.categories;
    if (categories.length === 0) {
      wx.showToast({ title: '暂无分类数据', icon: 'none' });
      return;
    }

    // 计算最大数量用于缩放柱形图高度
    var maxCount = 0;
    var totalNotes = 0;
    for (var i = 0; i < categories.length; i++) {
      var count = categories[i].count || 0;
      if (count > maxCount) {
        maxCount = count;
      }
      totalNotes += count;
    }

    // 生成柱形图数据
    var chartData = [];
    for (var j = 0; j < categories.length; j++) {
      var cat = categories[j];
      var count = cat.count || 0;
      var height = maxCount > 0 ? Math.max(20, (count / maxCount) * 100) : 20;
      chartData.push({
        name: cat.name,
        count: count,
        color: cat.color || '#3B82F6',
        height: height
      });
    }

    // 显示统计弹窗
    this.setData({
      showCategoryStats: true,
      categoryChartData: chartData,
      totalCategoryNotes: totalNotes
    });
  },

  hideCategoryStats() {
    this.setData({ showCategoryStats: false });
  },

  goToCreate: function () {
    if (!app.checkLogin()) { wx.navigateTo({ url: '/pages/login/login' }); return; }
    wx.navigateTo({ url: '/pages/note/create' });
  },

  // 搜索
  onSearch: function(e) {
    this.setData({ searchValue: e.detail.value || '' });
    this.applyFilters();
  },

  onSearchCancel: function() {
    this.setData({ searchValue: '' });
    this.applyFilters();
  },

  // 批量操作功能
  toggleBatchMode() {
    var currentMode = this.data.showBatchMenu;
    this.setData({
      showBatchMenu: !currentMode,
      selectedNotes: currentMode ? [] : this.data.selectedNotes
    });
  },

  toggleNoteSelection(e) {
    var id = e.currentTarget.dataset.id;
    var selectedNotes = this.data.selectedNotes;
    var index = selectedNotes.indexOf(id);

    if (index === -1) {
      selectedNotes.push(id);
    } else {
      selectedNotes.splice(index, 1);
    }

    this.setData({ selectedNotes: selectedNotes });
  },

  batchAddTag() {
    var selectedNotes = this.data.selectedNotes;
    var that = this;

    if (selectedNotes.length === 0) {
      wx.showToast({ title: '请选择笔记', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '批量添加标签',
      content: '请输入标签名称，用逗号分隔多个标签',
      editable: true,
      success: function (res) {
        if (res.confirm && res.content && res.content.trim()) {
          var tags = res.content.trim().split(',').map(function (tag) {
            return tag.trim();
          }).filter(function (tag) {
            return tag.length > 0;
          });

          if (tags.length === 0) {
            wx.showToast({ title: '请输入有效标签', icon: 'none' });
            return;
          }

          for (var i = 0; i < selectedNotes.length; i++) {
            var note = app.getNote(selectedNotes[i]);
            if (note) {
              // 添加新标签，避免重复
              var existingTags = note.tags || [];
              for (var j = 0; j < tags.length; j++) {
                if (existingTags.indexOf(tags[j]) === -1) {
                  existingTags.push(tags[j]);
                }
              }
              note.tags = existingTags;
              app.updateNote(note);
            }
          }

          that.loadData();
          that.setData({ showBatchMenu: false, selectedNotes: [] });
          wx.showToast({ title: '标签已添加', icon: 'success' });
        }
      }
    });
  },

  batchArchive() {
    var selectedNotes = this.data.selectedNotes;
    var that = this;

    if (selectedNotes.length === 0) {
      wx.showToast({ title: '请选择笔记', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '批量归档',
      content: '确定归档选中的' + selectedNotes.length + '条笔记？',
      success: function (res) {
        if (res.confirm) {
          for (var i = 0; i < that.data.selectedNotes.length; i++) {
            app.toggleArchive(that.data.selectedNotes[i]);
          }
          that.loadData();
          that.setData({ showBatchMenu: false, selectedNotes: [] });
          wx.showToast({ title: '笔记已归档', icon: 'success' });
        }
      }
    });
  },

  batchDelete() {
    var selectedNotes = this.data.selectedNotes;
    var that = this;

    if (selectedNotes.length === 0) {
      wx.showToast({ title: '请选择笔记', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '批量删除',
      content: '确定将选中的' + selectedNotes.length + '条笔记移到回收站？',
      success: function (res) {
        if (res.confirm) {
          for (var i = 0; i < that.data.selectedNotes.length; i++) {
            app.deleteNote(that.data.selectedNotes[i]);
          }
          that.loadData();
          that.setData({ showBatchMenu: false, selectedNotes: [] });
          wx.showToast({ title: '笔记已删除', icon: 'success' });
        }
      }
    });
  },

  // 导出功能
  showExportMenu() {
    var that = this;
    // 显示重定向模态框，引导用户到新的导出页面
    wx.showModal({
      title: '导出功能已升级',
      content: '笔记导出功能已移至专门的"数据导出"页面，提供更完整的导出选项和导出历史管理。',
      confirmText: '前往新页面',
      cancelText: '暂不使用',
      success: function (res) {
        if (res.confirm) {
          // 跳转到新的数据导出页面
          wx.navigateTo({
            url: '/pages/export/export'
          });
        } else {
          // 用户选择暂不使用，可以显示旧的导出菜单（可选）
          // that.setData({ showExportMenu: true });
        }
      }
    });
  },

  hideExportMenu() {
    this.setData({ showExportMenu: false });
  },

  onExportFormatChange(e) {
    this.setData({ exportFormat: e.detail.value });
  },

  exportSelected() {
    var selectedNotes = this.data.selectedNotes;
    if (selectedNotes.length === 0) {
      wx.showToast({ title: '请选择要导出的笔记', icon: 'none' });
      return;
    }

    var exportFormat = this.data.exportFormat;

    if (exportFormat === 'text') {
      this.exportAsText(selectedNotes);
    } else if (exportFormat === 'image') {
      this.exportAsImage(selectedNotes);
    }
  },

  exportAsText(selectedNotes) {
    var notes = [];
    for (var i = 0; i < selectedNotes.length; i++) {
      var note = app.getNote(selectedNotes[i]);
      if (note) {
        notes.push(note);
      }
    }

    if (notes.length === 0) {
      wx.showToast({ title: '没有可导出的笔记', icon: 'none' });
      return;
    }

    var text = '';
    text += '自律小筑笔记导出\n';
    text += '导出时间：' + new Date().toLocaleString() + '\n';
    text += '导出数量：' + notes.length + '条\n\n';

    for (var j = 0; j < notes.length; j++) {
      var note = notes[j];
      text += '='.repeat(50) + '\n';
      text += '标题：' + (note.title || '无标题') + '\n';
      text += '分类：' + (note.category || '未分类') + '\n';
      text += '创建时间：' + this.formatTime(note.createdAt) + '\n';
      text += '更新时间：' + this.formatTime(note.updatedAt) + '\n';
      if (note.tags && note.tags.length > 0) {
        text += '标签：' + note.tags.join(', ') + '\n';
      }
      text += '内容：\n';
      text += (note.content || '') + '\n\n';
    }

    // 创建文件并保存
    var fileName = 'notes_export_' + Date.now() + '.txt';
    var filePath = wx.env.USER_DATA_PATH + '/' + fileName;

    // 使用文件系统管理器写入文件
    wx.getFileSystemManager().writeFile({
      filePath: filePath,
      data: text,
      encoding: 'utf8',
      success: function () {
        wx.hideLoading();
        wx.showModal({
          title: '导出成功',
          content: '笔记已导出为文本文件，文件已保存',
          confirmText: '确定',
          showCancel: false,
          success: function () {
            // 可以尝试打开文件管理器或分享
            // 微信小程序中打开文件管理器需要用户交互
            wx.showToast({ title: '导出完成', icon: 'success' });
          }
        });
      },
      fail: function (err) {
        wx.hideLoading();
        console.error('导出失败:', err);
        wx.showToast({ title: '导出失败: ' + err.errMsg, icon: 'none' });
      }
    });
  },

  // 清空选择
  clearSelection() {
    this.setData({
      selectedNotes: [],
      showBatchMenu: false
    });
  },

  exportAsImage(selectedNotes) {
    if (selectedNotes.length === 0) {
      wx.hideLoading();
      wx.showToast({ title: '请选择要导出的笔记', icon: 'none' });
      return;
    }

    var notes = [];
    for (var i = 0; i < selectedNotes.length; i++) {
      var note = app.getNote(selectedNotes[i]);
      if (note) {
        notes.push(note);
      }
    }

    if (notes.length === 0) {
      wx.hideLoading();
      wx.showToast({ title: '没有可导出的笔记', icon: 'none' });
      return;
    }

    // 提示用户此功能需要截图或分享
    wx.showModal({
      title: '导出为图片',
      content: '将打开笔记详情页面，您可以截屏保存为图片。',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        wx.hideLoading();
        if (res.confirm) {
          // 跳转到详情页面
          if (notes.length === 1) {
            wx.navigateTo({
              url: '/pages/note/detail?id=' + notes[0].id
            });
          } else {
            wx.showToast({
              title: '已打开第一条笔记，请截屏',
              icon: 'none',
              duration: 2000
            });
            wx.navigateTo({
              url: '/pages/note/detail?id=' + notes[0].id
            });
          }
        }
      }
    });
  },

  // 设置导出范围
  setExportScope(e) {
    var scope = e.currentTarget.dataset.scope;
    this.setData({ exportScope: scope });
  },

  // 执行导出
  executeExport() {
    if (!app.checkLogin()) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '正在导出...', mask: true });

    var exportFormat = this.data.exportFormat;
    var exportScope = this.data.exportScope;
    var selectedNotes = this.data.selectedNotes;

    // 根据导出范围确定要导出的笔记
    var noteIds = [];
    if (exportScope === 'selected') {
      if (selectedNotes.length === 0) {
        wx.showToast({ title: '请选择要导出的笔记', icon: 'none' });
        return;
      }
      noteIds = selectedNotes;
    } else if (exportScope === 'current') {
      // 导出当前视图的笔记
      var filtered = this.data.filteredNotes;
      for (var i = 0; i < filtered.length; i++) {
        noteIds.push(filtered[i].id);
      }
      if (noteIds.length === 0) {
        wx.showToast({ title: '当前视图没有笔记', icon: 'none' });
        return;
      }
    } else if (exportScope === 'all') {
      // 导出所有笔记（排除回收站和已删除的）
      var allNotes = app.getNotes();
      for (var i = 0; i < allNotes.length; i++) {
        if (!allNotes[i].isDeleted && allNotes[i].status !== 'archived') {
          noteIds.push(allNotes[i].id);
        }
      }
      if (noteIds.length === 0) {
        wx.showToast({ title: '没有任何笔记', icon: 'none' });
        return;
      }
    }

    // 根据导出格式处理
    if (exportFormat === 'text') {
      this.exportAsText(noteIds);
    } else if (exportFormat === 'image') {
      this.exportAsImage(noteIds);
    } else if (exportFormat === 'multiple') {
      // 批量导出 - 默认使用文本格式
      this.exportAsText(noteIds);
    }

    // 关闭导出菜单
    this.setData({ showExportMenu: false });
  },

  // 复选框点击处理
  onCheckboxTap(e) {
    var id = e.currentTarget.dataset.id;
    this.toggleNoteSelection({ currentTarget: { dataset: { id: id } } });
  },

  // 停止事件冒泡
  stopPropagation(e) {
    // 小程序中事件冒泡会自动停止，这个方法只是占位符
    return;
  },

  // 全选/取消全选
  toggleSelectAll() {
    var filteredNotes = this.data.filteredNotes;
    var selectedNotes = this.data.selectedNotes;

    // 检查是否已经全选
    var allSelected = filteredNotes.length > 0 &&
      filteredNotes.every(note => selectedNotes.includes(note.id));

    if (allSelected) {
      // 取消全选
      this.setData({ selectedNotes: [] });
    } else {
      // 全选当前视图的笔记
      var allIds = filteredNotes.map(note => note.id);
      this.setData({ selectedNotes: allIds });
    }
  },

  // 显示置顶笔记（占位方法）
  showPinnedNotes() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    });
  }
});