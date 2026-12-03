// components/note-card/note-card.js
Component({
  options: {
    multipleSlots: true
  },

  properties: {
    // 笔记数据
    note: {
      type: Object,
      value: {}
    },
    // 是否显示操作按钮
    showActions: {
      type: Boolean,
      value: true
    }
  },

  data: {
    // 格式化后的时间
    formattedTime: '',
    // 标签数组
    tagsArray: []
  },

  observers: {
    'note'(note) {
      if (note) {
        this.formatData(note);
      }
    }
  },

  lifetimes: {
    attached() {
      if (this.properties.note) {
        this.formatData(this.properties.note);
      }
    }
  },

  methods: {
    /**
     * 格式化笔记数据
     */
    formatData(note) {
      // 格式化时间
      const time = note.updated_at || note.created_at;
      if (time) {
        this.setData({
          formattedTime: this.formatTime(time)
        });
      }

      // 解析标签
      let tagsArray = [];
      if (note.tags) {
        if (Array.isArray(note.tags)) {
          tagsArray = note.tags;
        } else if (typeof note.tags === 'string') {
          tagsArray = note.tags.split(',').filter(t => t.trim());
        }
      }
      this.setData({ tagsArray });
    },

    /**
     * 格式化时间
     */
    formatTime(timestamp) {
      const date = new Date(timestamp);
      const now = new Date();
      const diff = now - date;
      const minute = 60 * 1000;
      const hour = 3600 * 1000;
      const day = 86400 * 1000;

      if (diff < minute) {
        return '刚刚';
      } else if (diff < hour) {
        return Math.floor(diff / minute) + '分钟前';
      } else if (diff < day) {
        return Math.floor(diff / hour) + '小时前';
      } else if (diff < 7 * day) {
        return Math.floor(diff / day) + '天前';
      }

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${d}`;
    },

    /**
     * 点击笔记卡片
     */
    onTap() {
      this.triggerEvent('tap', { note: this.properties.note });
    },

    /**
     * 点击置顶按钮
     */
    onPin(e) {
      e.stopPropagation();
      this.triggerEvent('pin', { note: this.properties.note });
    },

    /**
     * 点击删除按钮
     */
    onDelete(e) {
      e.stopPropagation();
      this.triggerEvent('delete', { note: this.properties.note });
    },

    /**
     * 点击归档按钮
     */
    onArchive(e) {
      e.stopPropagation();
      this.triggerEvent('archive', { note: this.properties.note });
    },

    /**
     * 点击更多按钮
     */
    onMore(e) {
      e.stopPropagation();
      this.triggerEvent('more', { note: this.properties.note });
    }
  }
});