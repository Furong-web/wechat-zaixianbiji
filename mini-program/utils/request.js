// API请求工具
const app = getApp();

/**
 * API请求封装
 * @param {Object} options - 请求配置
 * @returns {Promise} - Promise对象
 */
const request = (options) => {
  return app.request(options);
};

/**
 * GET请求
 * @param {string} url - 请求URL
 * @param {Object} data - 请求参数
 * @returns {Promise} - Promise对象
 */
const get = (url, data = {}) => {
  return request({
    url: `${app.globalData.baseUrl}${url}`,
    method: 'GET',
    data
  });
};

/**
 * POST请求
 * @param {string} url - 请求URL
 * @param {Object} data - 请求数据
 * @returns {Promise} - Promise对象
 */
const post = (url, data = {}) => {
  return request({
    url: `${app.globalData.baseUrl}${url}`,
    method: 'POST',
    data,
    header: {
      'Content-Type': 'application/json'
    }
  });
};

/**
 * PUT请求
 * @param {string} url - 请求URL
 * @param {Object} data - 请求数据
 * @returns {Promise} - Promise对象
 */
const put = (url, data = {}) => {
  return request({
    url: `${app.globalData.baseUrl}${url}`,
    method: 'PUT',
    data,
    header: {
      'Content-Type': 'application/json'
    }
  });
};

/**
 * DELETE请求
 * @param {string} url - 请求URL
 * @returns {Promise} - Promise对象
 */
const del = (url) => {
  return request({
    url: `${app.globalData.baseUrl}${url}`,
    method: 'DELETE'
  });
};

// 用户相关API
export const authAPI = {
  // 登录
  login: (credentials) => post('/auth/login', credentials),
  
  // 注册
  register: (userData) => post('/auth/register', userData),
  
  // 登出
  logout: () => post('/auth/logout'),
  
  // 获取用户信息
  getProfile: () => get('/auth/profile'),
  
  // 更新用户信息
  updateProfile: (userData) => put('/auth/profile', userData)
};

// 笔记相关API
export const notesAPI = {
  // 获取笔记列表
  getNotes: (params = {}) => get('/notes', params),
  
  // 获取单个笔记
  getNote: (id) => get(`/notes/${id}`),
  
  // 创建笔记
  createNote: (noteData) => post('/notes', noteData),
  
  // 更新笔记
  updateNote: (id, noteData) => put(`/notes/${id}`, noteData),
  
  // 删除笔记
  deleteNote: (id) => del(`/notes/${id}`),
  
  // 搜索笔记
  searchNotes: (keyword) => get('/notes/search', { keyword }),
  
  // 获取分类
  getCategories: () => get('/categories')
};

// 工具函数
export const formatTime = (timestamp) => {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const hour = date.getHours().toString().padStart(2, '0');
  const minute = date.getMinutes().toString().padStart(2, '0');
  
  return `${year}-${month}-${day} ${hour}:${minute}`;
};

export const truncateText = (text, length = 100) => {
  if (!text) return '';
  if (text.length <= length) return text;
  return text.substring(0, length) + '...';
};

export default {
  request,
  get,
  post,
  put,
  del,
  authAPI,
  notesAPI,
  formatTime,
  truncateText
};