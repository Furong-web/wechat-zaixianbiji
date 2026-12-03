// pages/notes/create.js - 纯本地存储版
var app = getApp();

Page({
  data: {
    title: '',
    content: '',
    category: '',
    categories: [],
    images: [],
    pinned: false,
    isSaved: false,
    showPreview: false,
    formattedSegments: []
  },

  onLoad() {
    this.setData({ categories: app.getCategories() });
  },

  onUnload() {
    // 自动保存：仅当未手动保存过且有内容时
    if (this.data.isSaved) return;
    var title = this.data.title.trim();
    var content = this.data.content.trim();
    if (title || content) {
      this.doSave();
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

  /** 分类选择 */
  onCategoryChange(e) {
    var idx = e.detail.value;
    var cats = this.data.categories;
    if (cats && cats[idx]) {
      this.setData({ category: cats[idx].name });
    } else {
      this.setData({ category: '' });
    }
  },

  /** 插入图片 */
  insertImage() {
    var that = this;
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: function (res) {
        var tempPath = res.tempFilePaths[0];
        // 先压缩图片以减少文件大小
        wx.compressImage({
          src: tempPath,
          quality: 80,
          success: function (compressRes) {
            // 转base64
            wx.getFileSystemManager().readFile({
              filePath: compressRes.tempFilePath,
              encoding: 'base64',
              success: function (r) {
                var images = that.data.images;
                images.push('data:image/jpeg;base64,' + r.data);
                that.setData({ images: images });
                wx.showToast({ title: '图片已插入', icon: 'success' });
              },
              fail: function (err) {
                console.error('图片读取失败:', err);
                wx.showToast({ title: '图片读取失败，请重试', icon: 'none' });
              }
            });
          },
          fail: function (err) {
            console.error('图片压缩失败:', err);
            // 压缩失败，尝试直接读取原图
            wx.getFileSystemManager().readFile({
              filePath: tempPath,
              encoding: 'base64',
              success: function (r) {
                var images = that.data.images;
                images.push('data:image/jpeg;base64,' + r.data);
                that.setData({ images: images });
                wx.showToast({ title: '图片已插入', icon: 'success' });
              },
              fail: function (err2) {
                console.error('图片读取失败:', err2);
                wx.showToast({ title: '图片读取失败，请选择其他图片', icon: 'none' });
              }
            });
          }
        });
      },
      fail: function (err) {
        wx.showToast({ title: '选择图片失败', icon: 'none' });
      }
    });
  },

  /** 删除图片 */
  removeImage(e) {
    var idx = e.currentTarget.dataset.idx;
    var images = this.data.images;
    images.splice(idx, 1);
    this.setData({ images: images });
  },

  /** 切换置顶 */
  togglePinned() {
    this.setData({ pinned: !this.data.pinned });
  },

  /** 保存 */
  doSave() {
    var title = this.data.title.trim();
    if (!title) return;

    app.saveNote({
      title: title,
      content: this.data.content.trim(),
      category: this.data.category,
      images: this.data.images,
      pinned: this.data.pinned
    });
  },

  /** 手动保存 */
  handleSave() {
    var title = this.data.title.trim();
    if (!title) {
      wx.showToast({ title: '请输入标题', icon: 'none' });
      return;
    }
    this.doSave();
    this.setData({ isSaved: true });
    wx.showToast({ title: '保存成功', icon: 'success' });
    wx.navigateBack({ delta: 1 });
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

  /** 格式化工具栏 */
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
