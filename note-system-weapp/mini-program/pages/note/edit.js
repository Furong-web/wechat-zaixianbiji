// pages/notes/edit.js - 纯本地存储版
var app = getApp();

Page({
  data: {
    noteId: '',
    title: '',
    content: '',
    category: '',
    categories: [],
    images: [],
    pinned: false,
    showPreview: false,
    formattedSegments: []
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ noteId: options.id, categories: app.getCategories() });
      this.loadNote(options.id);
    }
  },

  onUnload() {
    this.autoSave();
  },

  loadNote(id) {
    var notes = app.getNotes();
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === id) {
        var n = notes[i];
        this.setData({
          title: n.title || '',
          content: n.content || '',
          category: n.category || '',
          images: n.images || [],
          pinned: n.pinned || false,
          formattedSegments: this.parseContent(n.content || '')
        });
        return;
      }
    }
    wx.showToast({ title: '笔记不存在', icon: 'none' });
  },

  autoSave() {
    var title = this.data.title.trim();
    var content = this.data.content.trim();
    if ((title || content) && this.data.noteId) {
      app.updateNote(this.data.noteId, {
        title: title,
        content: content,
        category: this.data.category,
        images: this.data.images,
        pinned: this.data.pinned
      });
    }
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  onContentInput(e) {
    this.setData({ 
      content: e.detail.value,
      formattedSegments: this.parseContent(e.detail.value)
    });
  },

  onCategoryChange(e) {
    var idx = e.detail.value;
    var cats = this.data.categories;
    if (cats && cats[idx]) {
      this.setData({ category: cats[idx].name });
    } else {
      this.setData({ category: '' });
    }
  },

  insertImage() {
    var that = this;
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: function(res) {
        wx.getFileSystemManager().readFile({
          filePath: res.tempFilePaths[0],
          encoding: 'base64',
          success: function(r) {
            var images = that.data.images;
            images.push('data:image/jpeg;base64,' + r.data);
            that.setData({ images: images });
            wx.showToast({ title: '图片已插入', icon: 'success' });
          },
          fail: function() {
            wx.showToast({ title: '图片读取失败', icon: 'none' });
          }
        });
      }
    });
  },

  removeImage(e) {
    var idx = e.currentTarget.dataset.idx;
    var images = this.data.images;
    images.splice(idx, 1);
    this.setData({ images: images });
  },

  togglePinned() {
    this.setData({ pinned: !this.data.pinned });
  },

  handleSave() {
    var title = this.data.title.trim();
    if (!title) {
      wx.showToast({ title: '请输入标题', icon: 'none' });
      return;
    }
    this.autoSave();
    wx.showToast({ title: '更新成功', icon: 'success' });
    setTimeout(function() { wx.navigateBack({ delta: 1 }); }, 1000);
  },

  handleDelete() {
    var that = this;
    wx.showModal({
      title: '删除笔记',
      content: '确定要删除这条笔记吗？可在回收站恢复。',
      success: function(res) {
        if (res.confirm) {
          app.deleteNote(that.data.noteId);
          wx.showToast({ title: '已移到回收站', icon: 'success' });
          setTimeout(function() { wx.navigateBack({ delta: 1 }); }, 1000);
        }
      }
    });
  },

  /** Markdown解析器 */
  parseContent(content) {
    var segments = [];
    var lines = content.split('\n');
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      if (trimmed === '') {
        if (segments.length > 0 && segments[segments.length - 1].type !== 'break') {
          segments.push({ type: 'break' });
        }
        i++;
        continue;
      }

      // 标题: # 标题1 ## 标题2
      if (trimmed.startsWith('# ')) {
        segments.push({ type: 'heading', text: trimmed.substring(2) });
        i++;
        continue;
      }

      // 待办事项: - [ ] 任务 或 - [x] 已完成
      if (trimmed.match(/^- \[(x| )\] /)) {
        var todoMatch = trimmed.match(/^- \[(x| )\] (.+)/);
        if (todoMatch) {
          segments.push({ 
            type: 'todo-item', 
            text: todoMatch[2], 
            checked: todoMatch[1] === 'x' 
          });
        }
        i++;
        continue;
      }

      // 列表项: - 项目
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        var itemText = trimmed.substring(2);
        segments.push({ type: 'list-item', text: itemText });
        i++;
        continue;
      }

      // 代码块: ```语言\n代码\n```
      if (trimmed.startsWith('```')) {
        if (trimmed.length > 3) {
          // 带语言标识
          var lang = trimmed.substring(3);
          var codeContent = [];
          i++;
          while (i < lines.length && !lines[i].trim().startsWith('```')) {
            codeContent.push(lines[i]);
            i++;
          }
          if (i < lines.length) i++; // 跳过结束的```
          segments.push({ 
            type: 'code-block', 
            lang: lang,
            content: codeContent.join('\n') 
          });
        } else {
          // 简单代码块
          var codeContent = [];
          i++;
          while (i < lines.length && !lines[i].trim().startsWith('```')) {
            codeContent.push(lines[i]);
            i++;
          }
          if (i < lines.length) i++; // 跳过结束的```
          segments.push({ 
            type: 'code-block', 
            lang: '',
            content: codeContent.join('\n') 
          });
        }
        continue;
      }

      // 链接: [标签](网址)
      var linkMatch = trimmed.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        segments.push({ 
          type: 'link', 
          label: linkMatch[1], 
          url: linkMatch[2] 
        });
        i++;
        continue;
      }

      // 引用: > 内容
      if (trimmed.startsWith('> ')) {
        segments.push({ 
          type: 'quote', 
          text: trimmed.substring(2) 
        });
        i++;
        continue;
      }

      // 图片: ![alt](src)
      var imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (imgMatch) {
        segments.push({ 
          type: 'image', 
          alt: imgMatch[1], 
          src: imgMatch[2] 
        });
        i++;
        continue;
      }

      // 普通段落（支持粗体）
      var parts = this.renderBold(trimmed);
      segments.push({ type: 'paragraph', parts: parts });
      i++;
    }

    return segments;
  },

  /** 渲染粗体标记 **text** */
  renderBold(text) {
    var parts = [];
    var remaining = text;
    while (remaining.length > 0) {
      var startIdx = remaining.indexOf('**');
      if (startIdx === -1) {
        parts.push({ text: remaining, bold: false });
        break;
      }
      if (startIdx > 0) {
        parts.push({ text: remaining.substring(0, startIdx), bold: false });
      }
      var endIdx = remaining.indexOf('**', startIdx + 2);
      if (endIdx === -1) {
        parts.push({ text: remaining.substring(startIdx), bold: false });
        break;
      }
      parts.push({ text: remaining.substring(startIdx + 2, endIdx), bold: true });
      remaining = remaining.substring(endIdx + 2);
    }
    return parts;
  },

  /** 切换预览模式 */
  togglePreview() {
    this.setData({ 
      showPreview: !this.data.showPreview,
      formattedSegments: this.parseContent(this.data.content)
    });
  },

  insertBold() {
    var content = this.data.content;
    var cursor = this.getCursorPosition();
    if (cursor) {
      var newContent = content.substring(0, cursor.start) + '**粗体**' + content.substring(cursor.end);
      this.setData({ 
        content: newContent,
        formattedSegments: this.parseContent(newContent)
      });
    } else {
      this.setData({ 
        content: content + '**粗体**',
        formattedSegments: this.parseContent(content + '**粗体**')
      });
    }
  },

  insertItalic() {
    var content = this.data.content;
    var cursor = this.getCursorPosition();
    if (cursor) {
      var newContent = content.substring(0, cursor.start) + '*斜体*' + content.substring(cursor.end);
      this.setData({ 
        content: newContent,
        formattedSegments: this.parseContent(newContent)
      });
    } else {
      this.setData({ 
        content: content + '*斜体*',
        formattedSegments: this.parseContent(content + '*斜体*')
      });
    }
  },

  insertHeading() {
    this.setData({ 
      content: this.data.content + '\n# 一级标题',
      formattedSegments: this.parseContent(this.data.content + '\n# 一级标题')
    });
  },

  insertList() {
    this.setData({ 
      content: this.data.content + '\n- 列表项',
      formattedSegments: this.parseContent(this.data.content + '\n- 列表项')
    });
  },

  insertTodo() {
    this.setData({ 
      content: this.data.content + '\n- [ ] 待办任务',
      formattedSegments: this.parseContent(this.data.content + '\n- [ ] 待办任务')
    });
  },

  insertLink() {
    wx.showModal({
      title: '插入链接',
      editable: true,
      placeholderText: '请输入网址',
      success: (res) => {
        if (res.confirm && res.content) {
          var url = res.content;
          wx.showModal({
            title: '链接标签',
            editable: true,
            placeholderText: '请输入标签（可选）',
            success: (res2) => {
              var label = res2.content || url;
              var linkMarkdown = '[' + label + '](' + url + ')';
              this.setData({ 
                content: this.data.content + '\n' + linkMarkdown,
                formattedSegments: this.parseContent(this.data.content + '\n' + linkMarkdown)
              });
            }
          });
        }
      }
    });
  },

  insertCode() {
    wx.showModal({
      title: '插入代码块',
      editable: true,
      placeholderText: '请输入语言（如js、python，留空则无语言）',
      success: (res) => {
        var lang = res.content || '';
        var codeMarkdown = '```' + lang + '\n// 你的代码\n```';
        this.setData({ 
          content: this.data.content + '\n' + codeMarkdown,
          formattedSegments: this.parseContent(this.data.content + '\n' + codeMarkdown)
        });
      }
    });
  },

  insertQuote() {
    this.setData({ 
      content: this.data.content + '\n> 引用内容',
      formattedSegments: this.parseContent(this.data.content + '\n> 引用内容')
    });
  },

  insertNewline() {
    this.setData({ 
      content: this.data.content + '\n\n',
      formattedSegments: this.parseContent(this.data.content + '\n\n')
    });
  },

  /** 获取光标位置（简化版） */
  getCursorPosition() {
    // 小程序中获取光标位置较复杂，这里返回null表示在末尾插入
    return null;
  }
});
