// components/note-form/note-form.js
Component({
  options: {
    multipleSlots: true
  },

  properties: {
    // 编辑模式下的笔记数据
    note: {
      type: Object,
      value: null
    },
    // 是否显示为编辑模式
    isEdit: {
      type: Boolean,
      value: false
    },
    // 分类列表
    categories: {
      type: Array,
      value: []
    },
    // 是否显示分类选择器
    showCategory: {
      type: Boolean,
      value: true
    }
  },

  data: {
    // 表单数据
    title: '',
    content: '',
    categoryId: '',
    tags: '',
    isPinned: false,
    isPublic: false,
    // 错误提示
    errors: {}
  },

  observers: {
    'note'(note) {
      if (note && this.properties.isEdit) {
        this.setData({
          title: note.title || '',
          content: note.content || '',
          categoryId: note.category_id || '',
          tags: Array.isArray(note.tags) ? note.tags.join(',') : (note.tags || ''),
          isPinned: note.is_pinned || false,
          isPublic: note.is_public || false
        });
      }
    }
  },

  methods: {
    /**
     * 标题输入
     */
    onTitleInput(e) {
      this.setData({
        title: e.detail.value,
        'errors.title': ''
      });
    },

    /**
     * 内容输入
     */
    onContentInput(e) {
      this.setData({
        content: e.detail.value,
        'errors.content': ''
      });
    },

    /**
     * 分类选择
     */
    onCategoryChange(e) {
      this.setData({ categoryId: e.detail.value });
    },

    /**
     * 标签输入
     */
    onTagsInput(e) {
      this.setData({ tags: e.detail.value });
    },

    /**
     * 切换置顶
     */
    onTogglePinned() {
      this.setData({ isPinned: !this.data.isPinned });
    },

    /**
     * 切换公开
     */
    onTogglePublic() {
      this.setData({ isPublic: !this.data.isPublic });
    },

    /**
     * 表单校验
     */
    validate() {
      const errors = {};

      if (!this.data.title.trim()) {
        errors.title = '请输入笔记标题';
      }
      if (!this.data.content.trim()) {
        errors.content = '请输入笔记内容';
      }

      this.setData({ errors });
      return Object.keys(errors).length === 0;
    },

    /**
     * 获取表单数据
     */
    getFormData() {
      return {
        title: this.data.title.trim(),
        content: this.data.content.trim(),
        category_id: this.data.categoryId || null,
        tags: this.data.tags ? this.data.tags.split(',').map(t => t.trim()).filter(t => t) : [],
        is_pinned: this.data.isPinned,
        is_public: this.data.isPublic
      };
    },

    /**
     * 提交表单
     */
    onSubmit() {
      if (!this.validate()) {
        return;
      }

      const formData = this.getFormData();
      this.triggerEvent('submit', { data: formData });
    },

    /**
     * 取消
     */
    onCancel() {
      this.triggerEvent('cancel');
    },

    /**
     * 重置表单
     */
    resetForm() {
      this.setData({
        title: '',
        content: '',
        categoryId: '',
        tags: '',
        isPinned: false,
        isPublic: false,
        errors: {}
      });
    }
  }
});