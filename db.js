/**
 * db.js - 数据库操作层
 * 封装所有Supabase数据库增删改查操作
 * 使用supabase-js官方前端库，通过config.js获取连接参数
 */

// ========== 初始化Supabase客户端 ==========
// 从config.js读取URL和密钥，创建数据库连接实例
const supabaseClient = supabase.createClient(
  APP_CONFIG.SUPABASE_URL,
  APP_CONFIG.SUPABASE_ANON_KEY
);

// ========== 数据库操作对象 ==========
const DB = {
  // ---------- 用户相关操作 ----------

  /**
   * 根据手机号查询用户
   * @param {string} phone - 11位手机号
   * @returns {object|null} 用户对象或null
   */
  async getUserByPhone(phone) {
    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .eq('phone', phone)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  /**
   * 根据ID查询用户
   * @param {string} userId - 用户UUID
   * @returns {object|null} 用户对象或null
   */
  async getUserById(userId) {
    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  /**
   * 创建新用户（注册）
   * @param {object} userData - { phone, nickname, ball_age, play_style }
   * @returns {object} 新创建的用户
   */
  async createUser(userData) {
    const { data, error } = await supabaseClient
      .from('users')
      .insert([userData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * 更新用户信息
   * @param {string} userId - 用户ID
   * @param {object} updates - 要更新的字段
   */
  async updateUser(userId, updates) {
    const { data, error } = await supabaseClient
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * 切换用户可约球状态
   * @param {string} userId - 用户ID
   * @param {boolean} available - 是否可约球
   */
  async toggleAvailable(userId, available) {
    return this.updateUser(userId, { available });
  },

  /**
   * 获取所有在线可约球的用户
   * @returns {Array} 可约球用户列表
   */
  async getAvailableUsers() {
    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .eq('available', true)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  /**
   * 获取排行榜（按积分从高到低）
   * @param {number} limit - 返回数量限制
   * @returns {Array} 排行榜数据
   */
  async getRankingList(limit = 100) {
    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .order('score', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  },

  /**
   * 搜索用户（按昵称模糊搜索）
   * @param {string} keyword - 搜索关键词
   * @returns {Array} 匹配的用户列表
   */
  async searchUsers(keyword) {
    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .ilike('nickname', `%${keyword}%`)
      .limit(20);
    if (error) throw error;
    return data || [];
  },

  // ---------- 好友关系操作 ----------

  /**
   * 发送好友邀约
   * @param {string} userId - 发送者ID
   * @param {string} friendId - 接收者ID
   */
  async sendFriendRequest(userId, friendId) {
    const { data, error } = await supabaseClient
      .from('friend')
      .insert([{ user_id: userId, friend_id: friendId, status: 'pending' }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * 处理好友邀约（同意/拒绝）
   * @param {string} requestId - 邀约记录ID
   * @param {string} status - 'accepted' 或 'rejected'
   */
  async respondFriendRequest(requestId, status) {
    const { data, error } = await supabaseClient
      .from('friend')
      .update({ status })
      .eq('id', requestId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * 删除好友关系
   * @param {string} userId - 用户ID
   * @param {string} friendId - 好友ID
   */
  async removeFriend(userId, friendId) {
    const { error } = await supabaseClient
      .from('friend')
      .delete()
      .or(`and(user_id.eq.${userId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${userId})`);
    if (error) throw error;
  },

  /**
   * 获取用户的好友列表（已接受的）
   * @param {string} userId - 用户ID
   * @returns {Array} 好友列表（包含好友详细信息）
   */
  async getFriendsList(userId) {
    // 查询我发出的已接受好友请求
    const { data: sent, error: err1 } = await supabaseClient
      .from('friend')
      .select('*, users!friend_friend_id_fkey(*)')
      .eq('user_id', userId)
      .eq('status', 'accepted');
    if (err1) throw err1;

    // 查询别人发给我的已接受好友请求
    const { data: received, error: err2 } = await supabaseClient
      .from('friend')
      .select('*, users!friend_user_id_fkey(*)')
      .eq('friend_id', userId)
      .eq('status', 'accepted');
    if (err2) throw err2;

    // 合并两个方向的好友
    const friends = [];
    if (sent) {
      sent.forEach(item => {
        if (item.users) friends.push(item.users);
      });
    }
    if (received) {
      received.forEach(item => {
        if (item.users) friends.push(item.users);
      });
    }
    return friends;
  },

  /**
   * 获取待处理的好友邀约（收到的）
   * @param {string} userId - 用户ID
   * @returns {Array} 待处理的邀约列表
   */
  async getPendingFriendRequests(userId) {
    const { data, error } = await supabaseClient
      .from('friend')
      .select('*, users!friend_user_id_fkey(*)')
      .eq('friend_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  /**
   * 检查是否已经是好友
   * @param {string} userId - 用户ID
   * @param {string} friendId - 好友ID
   * @returns {boolean}
   */
  async isFriend(userId, friendId) {
    const { data, error } = await supabaseClient
      .from('friend')
      .select('id')
      .or(`and(user_id.eq.${userId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${userId})`)
      .eq('status', 'accepted')
      .maybeSingle();
    if (error) throw error;
    return !!data;
  },

  /**
   * 检查是否已发送过好友邀约
   */
  async hasPendingRequest(userId, friendId) {
    const { data, error } = await supabaseClient
      .from('friend')
      .select('id')
      .eq('user_id', userId)
      .eq('friend_id', friendId)
      .eq('status', 'pending')
      .maybeSingle();
    if (error) throw error;
    return !!data;
  },

  /**
   * 获取非好友的推荐用户（排除自己和已有好友关系）
   * @param {string} userId - 当前用户ID
   * @param {number} limit - 推荐数量
   * @returns {Array} 推荐用户列表
   */
  async getRecommendedUsers(userId, limit = 3) {
    // 先获取所有好友ID
    const friends = await this.getFriendsList(userId);
    const friendIds = friends.map(f => f.id);

    // 获取所有用户，排除自己和好友
    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .neq('id', userId)
      .limit(50);
    if (error) throw error;

    // 过滤掉已经是好友的用户
    const recommended = (data || []).filter(u => !friendIds.includes(u.id));
    // 随机取limit个
    const shuffled = recommended.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, limit);
  },

  // ---------- 对战记录操作 ----------

  /**
   * 创建对战记录
   * @param {object} record - { creator_id, teammate_name, opponent1_name, opponent2_name, our_score, their_score, result }
   * @returns {object} 新创建的记录
   */
  async createGameRecord(record) {
    const { data, error } = await supabaseClient
      .from('game_record')
      .insert([record])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * 获取用户的对战记录列表
   * @param {string} userId - 用户ID
   * @returns {Array} 对战记录列表
   */
  async getGameRecords(userId) {
    const { data, error } = await supabaseClient
      .from('game_record')
      .select('*')
      .eq('creator_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  /**
   * 更新对战记录备注
   * @param {string} recordId - 记录ID
   * @param {string} note - 备注内容
   */
  async updateGameNote(recordId, note) {
    const { data, error } = await supabaseClient
      .from('game_record')
      .update({ note })
      .eq('id', recordId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * 更新对战记录相册（存储base64图片数组）
   * @param {string} recordId - 记录ID
   * @param {string} photosJson - JSON字符串格式的图片数组
   */
  async updateGamePhotos(recordId, photosJson) {
    const { data, error } = await supabaseClient
      .from('game_record')
      .update({ photos: photosJson })
      .eq('id', recordId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * 获取用户对战统计（总场次/胜场/负场/胜率）
   * @param {string} userId - 用户ID
   * @returns {object} 统计数据
   */
  async getGameStats(userId) {
    const records = await this.getGameRecords(userId);
    const total = records.length;
    const wins = records.filter(r => r.result === 'win').length;
    const losses = total - wins;
    const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;
    return { total, wins, losses, winRate, records };
  },

  /**
   * 计算趣味标签
   * @param {string} userId - 用户ID
   * @param {string} userNickname - 用户昵称
   * @returns {object} 标签数据
   */
  async getFunTags(userId, userNickname) {
    const records = await this.getGameRecords(userId);
    const tags = {
      bestTeammate: null,   // 最佳队友
      worstTeammate: null,  // 坑队友
      rival: null           // 恩怨对局
    };

    if (records.length < 2) return tags;

    // 统计队友胜率
    const teammateStats = {};
    // 统计对手交手次数和分差
    const opponentStats = {};

    records.forEach(r => {
      // 队友统计
      if (r.teammate_name) {
        if (!teammateStats[r.teammate_name]) {
          teammateStats[r.teammate_name] = { wins: 0, total: 0 };
        }
        teammateStats[r.teammate_name].total++;
        if (r.result === 'win') teammateStats[r.teammate_name].wins++;
      }

      // 对手统计
      [r.opponent1_name, r.opponent2_name].forEach(opp => {
        if (!opp) return;
        if (!opponentStats[opp]) {
          opponentStats[opp] = { count: 0, totalDiff: 0 };
        }
        opponentStats[opp].count++;
        opponentStats[opp].totalDiff += Math.abs(r.our_score - r.their_score);
      });
    });

    // 计算最佳队友和坑队友
    const teammates = Object.entries(teammateStats).filter(([, s]) => s.total >= 1);
    if (teammates.length > 0) {
      teammates.sort((a, b) => (b[1].wins / b[1].total) - (a[1].wins / a[1].total));
      tags.bestTeammate = { name: teammates[0][0], winRate: Math.round(teammates[0][1].wins / teammates[0][1].total * 100) };
      if (teammates.length > 1) {
        tags.worstTeammate = { name: teammates[teammates.length - 1][0], winRate: Math.round(teammates[teammates.length - 1][1].wins / teammates[teammates.length - 1][1].total * 100) };
      }
    }

    // 计算恩怨对局（交手次数>=2且分差小）
    const opponents = Object.entries(opponentStats).filter(([, s]) => s.count >= 2);
    if (opponents.length > 0) {
      opponents.sort((a, b) => (a[1].totalDiff / a[1].count) - (b[1].totalDiff / b[1].count));
      tags.rival = { name: opponents[0][0], count: opponents[0][1].count, avgDiff: Math.round(opponents[0][1].totalDiff / opponents[0][1].count) };
    }

    return tags;
  },

  // ---------- 评价操作 ----------

  /**
   * 提交赛后评价
   * @param {object} commentData - { game_id, from_user_id, to_user_id, rating, content, comment_type }
   */
  async createComment(commentData) {
    const { data, error } = await supabaseClient
      .from('comment')
      .insert([commentData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * 获取某场对局的所有评价
   * @param {string} gameId - 对局ID
   * @returns {Array} 评价列表
   */
  async getCommentsByGame(gameId) {
    const { data, error } = await supabaseClient
      .from('comment')
      .select('*, users!comment_from_user_id_fkey(nickname)')
      .eq('game_id', gameId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  /**
   * 获取用户收到的所有评价
   * @param {string} userId - 用户ID
   * @returns {Array} 评价列表
   */
  async getCommentsToUser(userId) {
    const { data, error } = await supabaseClient
      .from('comment')
      .select('*, game_record(*), users!comment_from_user_id_fkey(nickname)')
      .eq('to_user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  },

  /**
   * 检查用户是否已对某场对局评价过某人
   */
  async hasCommented(gameId, fromUserId, toUserId) {
    const { data, error } = await supabaseClient
      .from('comment')
      .select('id')
      .eq('game_id', gameId)
      .eq('from_user_id', fromUserId)
      .eq('to_user_id', toUserId)
      .maybeSingle();
    if (error) throw error;
    return !!data;
  }
};
