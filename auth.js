/**
 * auth.js - 用户认证模块
 * 处理手机号登录、注册、登录状态管理
 * 使用localStorage存储登录信息，无短信验证码
 */

const Auth = {
  // localStorage存储键名
  STORAGE_KEY_PHONE: 'badminton_phone',
  STORAGE_KEY_USER: 'badminton_user',

  /**
   * 校验手机号格式（11位中国大陆手机号）
   * @param {string} phone - 手机号
   * @returns {boolean} 是否合法
   */
  validatePhone(phone) {
    return /^1[3-9]\d{9}$/.test(phone);
  },

  /**
   * 手机号登录（无验证码，直接登录）
   * 如果手机号已注册，直接登录；否则跳转注册页
   * @param {string} phone - 手机号
   * @returns {object} { needRegister: boolean, user: object|null }
   */
  async login(phone) {
    if (!this.validatePhone(phone)) {
      throw new Error('请输入正确的11位手机号');
    }
    // 查询数据库中是否已有该手机号用户
    const user = await DB.getUserByPhone(phone);
    if (user) {
      // 已注册，直接保存登录状态
      this.saveLoginState(phone, user);
      return { needRegister: false, user };
    } else {
      // 未注册，需要填写资料
      return { needRegister: true, user: null };
    }
  },

  /**
   * 注册新用户
   * @param {string} phone - 手机号
   * @param {object} profile - { nickname, ball_age, play_style }
   * @returns {object} 新创建的用户
   */
  async register(phone, profile) {
    if (!this.validatePhone(phone)) {
      throw new Error('请输入正确的11位手机号');
    }
    if (!profile.nickname || profile.nickname.trim() === '') {
      throw new Error('请输入昵称');
    }
    // 写入数据库
    const user = await DB.createUser({
      phone,
      nickname: profile.nickname.trim(),
      ball_age: parseInt(profile.ball_age) || 0,
      play_style: profile.play_style || '全能'
    });
    // 保存登录状态
    this.saveLoginState(phone, user);
    return user;
  },

  /**
   * 保存登录状态到localStorage
   * @param {string} phone - 手机号
   * @param {object} user - 用户对象
   */
  saveLoginState(phone, user) {
    localStorage.setItem(this.STORAGE_KEY_PHONE, phone);
    localStorage.setItem(this.STORAGE_KEY_USER, JSON.stringify(user));
  },

  /**
   * 获取当前登录用户
   * @returns {object|null} 用户对象或null
   */
  getCurrentUser() {
    const userStr = localStorage.getItem(this.STORAGE_KEY_USER);
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch (e) {
      return null;
    }
  },

  /**
   * 获取当前登录手机号
   * @returns {string|null}
   */
  getCurrentPhone() {
    return localStorage.getItem(this.STORAGE_KEY_PHONE);
  },

  /**
   * 检查是否已登录
   * @returns {boolean}
   */
  isLoggedIn() {
    return !!this.getCurrentUser();
  },

  /**
   * 刷新当前用户数据（从数据库重新获取）
   * @returns {object|null}
   */
  async refreshUser() {
    const currentUser = this.getCurrentUser();
    if (!currentUser) return null;
    const freshUser = await DB.getUserById(currentUser.id);
    if (freshUser) {
      this.saveLoginState(freshUser.phone, freshUser);
    }
    return freshUser;
  },

  /**
   * 退出登录
   */
  logout() {
    localStorage.removeItem(this.STORAGE_KEY_PHONE);
    localStorage.removeItem(this.STORAGE_KEY_USER);
  }
};
