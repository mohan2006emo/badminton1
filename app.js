/**
 * app.js - 应用主逻辑
 * 包含路由管理、页面渲染、交互事件处理
 * 所有UI渲染和交互逻辑集中在此文件
 */

// ========== 段位计算工具 ==========
/**
 * 根据积分计算段位
 * 积分规则：0-50青铜、51-120白银、121-220黄金、221-350铂金、351-500钻石、501-700大师、701+传奇
 */
function getRankInfo(score) {
  if (score <= 50) return { name: '青铜', color: '#9CA3AF', bg: '#F3F4F6', icon: '🥉' };
  if (score <= 120) return { name: '白银', color: '#93C5FD', bg: '#EFF6FF', icon: '🥈' };
  if (score <= 220) return { name: '黄金', color: '#FBBF24', bg: '#FFFBEB', icon: '🥇' };
  if (score <= 350) return { name: '铂金', color: '#C4B5FD', bg: '#F5F3FF', icon: '💎' };
  if (score <= 500) return { name: '钻石', color: '#67E8F9', bg: '#ECFEFF', icon: '💠' };
  if (score <= 700) return { name: '大师', color: '#FB923C', bg: '#FFF7ED', icon: '🏆' };
  return { name: '传奇', color: '#F59E0B', bg: 'linear-gradient(135deg, #FEF3C7, #FDE68A)', icon: '👑' };
}

// ========== 全局状态管理 ==========
const AppState = {
  currentTab: 'home',       // 当前Tab
  currentUser: null,        // 当前登录用户
  isLoading: false,         // 加载状态
  pendingCount: 0,          // 待处理邀约数量
};

// ========== 应用初始化 ==========
async function initApp() {
  // 检查登录状态
  if (!Auth.isLoggedIn()) {
    showLoginPage();
    return;
  }
  AppState.currentUser = Auth.getCurrentUser();
  // 刷新用户数据
  try {
    AppState.currentUser = await Auth.refreshUser();
  } catch (e) {
    console.warn('刷新用户数据失败', e);
  }
  // 显示主界面
  showMainApp();
  // 加载首页数据
  switchTab('home');
}

// ========== 页面渲染 ==========

/** 显示登录页面 */
function showLoginPage() {
  document.getElementById('app').innerHTML = `
    <div class="min-h-screen bg-gradient-to-b from-green-50 to-white flex flex-col items-center justify-center px-6">
      <div class="w-full max-w-sm">
        <!-- Logo区域 -->
        <div class="text-center mb-10">
          <div class="w-20 h-20 mx-auto bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center shadow-lg mb-4">
            <span class="text-4xl">🏸</span>
          </div>
          <h1 class="text-2xl font-bold text-gray-800">羽毛球约球</h1>
          <p class="text-sm text-gray-400 mt-2">找到你的球场搭档</p>
        </div>
        <!-- 登录表单 -->
        <div class="bg-white rounded-2xl shadow-sm p-6">
          <label class="block text-sm font-medium text-gray-700 mb-2">手机号登录</label>
          <input id="loginPhone" type="tel" maxlength="11" placeholder="请输入11位手机号"
            class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none transition text-lg tracking-wider" />
          <button onclick="handleLogin()" id="loginBtn"
            class="w-full mt-4 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-medium rounded-xl active:scale-95 transition shadow-md shadow-green-200">
            登录
          </button>
          <p id="loginError" class="text-red-500 text-xs mt-3 text-center hidden"></p>
        </div>
        <p class="text-center text-xs text-gray-300 mt-6">登录即表示同意用户协议</p>
      </div>
    </div>
  `;
}

/** 显示注册页面（新用户填写资料） */
function showRegisterPage(phone) {
  document.getElementById('app').innerHTML = `
    <div class="min-h-screen bg-gradient-to-b from-green-50 to-white flex flex-col items-center justify-center px-6">
      <div class="w-full max-w-sm">
        <div class="text-center mb-8">
          <div class="w-16 h-16 mx-auto bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mb-3">
            <span class="text-3xl">🏸</span>
          </div>
          <h2 class="text-xl font-bold text-gray-800">完善你的资料</h2>
          <p class="text-sm text-gray-400 mt-1">手机号：${phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}</p>
        </div>
        <div class="bg-white rounded-2xl shadow-sm p-6 space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">昵称 *</label>
            <input id="regNickname" type="text" maxlength="12" placeholder="你的球场昵称"
              class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none transition" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">球龄（年）</label>
            <input id="regBallAge" type="number" min="0" max="50" placeholder="打球几年了"
              class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none transition" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">擅长打法</label>
            <div class="grid grid-cols-3 gap-2">
              <label class="style-option cursor-pointer">
                <input type="radio" name="playStyle" value="单打" class="hidden peer" />
                <div class="peer-checked:bg-green-50 peer-checked:border-green-400 peer-checked:text-green-700 text-center py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 transition">单打</div>
              </label>
              <label class="style-option cursor-pointer">
                <input type="radio" name="playStyle" value="双打" class="hidden peer" checked />
                <div class="peer-checked:bg-green-50 peer-checked:border-green-400 peer-checked:text-green-700 text-center py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 transition">双打</div>
              </label>
              <label class="style-option cursor-pointer">
                <input type="radio" name="playStyle" value="全能" class="hidden peer" />
                <div class="peer-checked:bg-green-50 peer-checked:border-green-400 peer-checked:text-green-700 text-center py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 transition">全能</div>
              </label>
            </div>
          </div>
          <button onclick="handleRegister('${phone}')" id="regBtn"
            class="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-medium rounded-xl active:scale-95 transition shadow-md shadow-green-200">
            开始约球
          </button>
          <p id="regError" class="text-red-500 text-xs text-center hidden"></p>
        </div>
      </div>
    </div>
  `;
}

/** 显示主应用界面（含底部Tab栏） */
function showMainApp() {
  document.getElementById('app').innerHTML = `
    <div id="mainContainer" class="min-h-screen bg-gray-50 pb-20">
      <!-- 页面内容区域 -->
      <div id="pageContent" class="px-4 pt-4"></div>
    </div>
    <!-- 底部Tab栏 -->
    <nav class="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-gray-100 z-50">
      <div class="max-w-lg mx-auto flex justify-around items-center h-16">
        <button onclick="switchTab('home')" id="tabHome" class="tab-btn flex flex-col items-center gap-0.5 px-3 py-1">
          <span class="text-xl">🏠</span>
          <span class="text-xs">首页</span>
        </button>
        <button onclick="switchTab('games')" id="tabGames" class="tab-btn flex flex-col items-center gap-0.5 px-3 py-1">
          <span class="text-xl">🏸</span>
          <span class="text-xs">对战</span>
        </button>
        <button onclick="switchTab('ranking')" id="tabRanking" class="tab-btn flex flex-col items-center gap-0.5 px-3 py-1">
          <span class="text-xl">🏆</span>
          <span class="text-xs">排行榜</span>
        </button>
        <button onclick="switchTab('profile')" id="tabProfile" class="tab-btn flex flex-col items-center gap-0.5 px-3 py-1 relative">
          <span class="text-xl">👤</span>
          <span class="text-xs">我的</span>
          <span id="profileBadge" class="hidden absolute -top-1 right-1 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center"></span>
        </button>
      </div>
    </nav>
    <!-- 弹窗容器 -->
    <div id="modalContainer" class="fixed inset-0 z-[100] hidden"></div>
  `;
}

// ========== Tab切换逻辑 ==========
function switchTab(tab) {
  AppState.currentTab = tab;
  // 更新Tab样式
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('text-green-600');
    btn.classList.add('text-gray-400');
  });
  const activeBtn = document.getElementById('tab' + tab.charAt(0).toUpperCase() + tab.slice(1));
  if (activeBtn) {
    activeBtn.classList.remove('text-gray-400');
    activeBtn.classList.add('text-green-600');
  }
  // 渲染对应页面
  switch (tab) {
    case 'home': renderHomePage(); break;
    case 'games': renderGamesPage(); break;
    case 'ranking': renderRankingPage(); break;
    case 'profile': renderProfilePage(); break;
  }
}

// ========== 首页渲染 ==========
async function renderHomePage() {
  const page = document.getElementById('pageContent');
  page.innerHTML = '<div class="text-center py-10 text-gray-400"><div class="animate-spin text-3xl mb-2">🏸</div>加载中...</div>';

  try {
    const user = AppState.currentUser;
    // 并行加载数据
    const [recommended, friends, pendingRequests] = await Promise.all([
      DB.getRecommendedUsers(user.id, 3),
      DB.getFriendsList(user.id),
      DB.getPendingFriendRequests(user.id)
    ]);

    AppState.pendingCount = pendingRequests.length;
    updateBadges();

    let html = `
      <!-- 顶部问候 -->
      <div class="mb-5">
        <h1 class="text-xl font-bold text-gray-800">Hi, ${escapeHtml(user.nickname)} 👋</h1>
        <p class="text-sm text-gray-400 mt-1">今天也要元气满满地打球呀</p>
      </div>
    `;

    // 待处理邀约区域
    if (pendingRequests.length > 0) {
      html += `
        <div class="bg-white rounded-2xl shadow-sm p-4 mb-4">
          <div class="flex items-center justify-between mb-3">
            <h3 class="font-bold text-gray-800 flex items-center gap-1">
              <span class="w-2 h-2 bg-red-500 rounded-full"></span>待处理邀约
            </h3>
            <span class="text-xs text-red-500">${pendingRequests.length}条待处理</span>
          </div>
          ${pendingRequests.map(req => `
            <div class="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-sm font-bold">
                  ${escapeHtml(req.users?.nickname?.charAt(0) || '?')}
                </div>
                <div>
                  <p class="text-sm font-medium text-gray-800">${escapeHtml(req.users?.nickname || '未知用户')}</p>
                  <p class="text-xs text-gray-400">请求添加你为好友</p>
                </div>
              </div>
              <div class="flex gap-2">
                <button onclick="handleFriendRequest('${req.id}', 'accepted')" class="px-3 py-1.5 bg-green-500 text-white text-xs rounded-lg active:scale-95 transition">接受</button>
                <button onclick="handleFriendRequest('${req.id}', 'rejected')" class="px-3 py-1.5 bg-gray-100 text-gray-500 text-xs rounded-lg active:scale-95 transition">拒绝</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    // 推荐球友区域
    html += `
      <div class="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <h3 class="font-bold text-gray-800 mb-3">🎯 今日适合切磋的球友</h3>
        ${recommended.length === 0 ? '<p class="text-sm text-gray-400 text-center py-4">暂无推荐，快去添加好友吧</p>' : ''}
        <div class="grid grid-cols-3 gap-3">
          ${recommended.map(u => {
            const rank = getRankInfo(u.score || 0);
            return `
              <div class="text-center">
                <div class="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-lg font-bold mb-1.5 relative">
                  ${escapeHtml(u.nickname?.charAt(0) || '?')}
                  ${u.available ? '<span class="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full"></span>' : ''}
                </div>
                <p class="text-xs font-medium text-gray-700 truncate">${escapeHtml(u.nickname)}</p>
                <p class="text-[10px] mt-0.5" style="color:${rank.color}">${rank.icon} ${rank.name}</p>
                <button onclick="showUserProfile('${u.id}')" class="mt-1.5 px-2 py-1 bg-gray-50 text-gray-500 text-[10px] rounded-lg">查看</button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    // 在线好友区域
    const onlineFriends = friends.filter(f => f.available);
    html += `
      <div class="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-bold text-gray-800">👥 好友列表</h3>
          <button onclick="showAddFriendModal()" class="px-3 py-1.5 bg-green-50 text-green-600 text-xs rounded-lg active:scale-95 transition">+ 添加好友</button>
        </div>
        ${friends.length === 0 ? `
          <div class="text-center py-6">
            <p class="text-3xl mb-2">🤝</p>
            <p class="text-sm text-gray-400">还没有好友，快去添加吧</p>
          </div>
        ` : `
          <div class="space-y-2">
            ${friends.map(f => {
              const rank = getRankInfo(f.score || 0);
              return `
                <div class="flex items-center justify-between py-2 px-2 rounded-xl hover:bg-gray-50 transition">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-sm font-bold relative">
                      ${escapeHtml(f.nickname?.charAt(0) || '?')}
                      ${f.available ? '<span class="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>' : ''}
                    </div>
                    <div>
                      <p class="text-sm font-medium text-gray-800">${escapeHtml(f.nickname)}</p>
                      <p class="text-[10px]" style="color:${rank.color}">${rank.name} · ${f.score || 0}分</p>
                    </div>
                  </div>
                  <div class="flex gap-1.5">
                    ${f.available ? `<button onclick="showInviteModal('${f.id}', '${escapeHtml(f.nickname)}')" class="px-2.5 py-1 bg-green-500 text-white text-xs rounded-lg active:scale-95 transition">邀约</button>` : ''}
                    <button onclick="handleRemoveFriend('${f.id}', '${escapeHtml(f.nickname)}')" class="px-2 py-1 text-gray-400 text-xs">删除</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

    page.innerHTML = html;
  } catch (err) {
    page.innerHTML = `<div class="text-center py-10 text-red-500 text-sm">加载失败: ${err.message}</div>`;
  }
}

// ========== 对战记录页渲染 ==========
async function renderGamesPage() {
  const page = document.getElementById('pageContent');
  page.innerHTML = '<div class="text-center py-10 text-gray-400"><div class="animate-spin text-3xl mb-2">🏸</div>加载中...</div>';

  try {
    const user = AppState.currentUser;
    const [stats, records, tags] = await Promise.all([
      DB.getGameStats(user.id),
      DB.getGameRecords(user.id),
      DB.getFunTags(user.id, user.nickname)
    ]);

    let html = `
      <!-- 数据统计卡片 -->
      <div class="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-5 mb-4 text-white shadow-md">
        <h2 class="font-bold text-lg mb-3">对战数据</h2>
        <div class="grid grid-cols-4 gap-2 text-center">
          <div>
            <p class="text-2xl font-bold">${stats.total}</p>
            <p class="text-xs opacity-80">总场次</p>
          </div>
          <div>
            <p class="text-2xl font-bold">${stats.wins}</p>
            <p class="text-xs opacity-80">胜利</p>
          </div>
          <div>
            <p class="text-2xl font-bold">${stats.losses}</p>
            <p class="text-xs opacity-80">失败</p>
          </div>
          <div>
            <p class="text-2xl font-bold">${stats.winRate}%</p>
            <p class="text-xs opacity-80">胜率</p>
          </div>
        </div>
        <!-- 胜率进度条 -->
        <div class="mt-3 bg-white/20 rounded-full h-2">
          <div class="bg-white rounded-full h-2 transition-all" style="width:${stats.winRate}%"></div>
        </div>
      </div>
    `;

    // 趣味标签
    if (tags.bestTeammate || tags.rival) {
      html += `
        <div class="bg-white rounded-2xl shadow-sm p-4 mb-4">
          <h3 class="font-bold text-gray-800 mb-3">🏷️ 趣味标签</h3>
          <div class="flex flex-wrap gap-2">
            ${tags.bestTeammate ? `<span class="px-3 py-1.5 bg-green-50 text-green-700 text-xs rounded-full">🤝 最佳队友: ${escapeHtml(tags.bestTeammate.name)} (${tags.bestTeammate.winRate}%胜率)</span>` : ''}
            ${tags.worstTeammate ? `<span class="px-3 py-1.5 bg-orange-50 text-orange-700 text-xs rounded-full">😅 坑队友: ${escapeHtml(tags.worstTeammate.name)} (${tags.worstTeammate.winRate}%胜率)</span>` : ''}
            ${tags.rival ? `<span class="px-3 py-1.5 bg-red-50 text-red-700 text-xs rounded-full">⚔️ 恩怨对手: ${escapeHtml(tags.rival.name)} (交手${tags.rival.count}次)</span>` : ''}
          </div>
        </div>
      `;
    }

    // 新增对局按钮
    html += `
      <div class="flex justify-between items-center mb-3">
        <h3 class="font-bold text-gray-800">📋 对战记录</h3>
        <button onclick="showAddGameModal()" class="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white text-sm rounded-xl active:scale-95 transition shadow-sm">
          + 录入对局
        </button>
      </div>
    `;

    // 对战记录列表
    if (records.length === 0) {
      html += `
        <div class="bg-white rounded-2xl shadow-sm p-8 text-center">
          <p class="text-4xl mb-3">🏸</p>
          <p class="text-sm text-gray-400">还没有对战记录</p>
          <p class="text-xs text-gray-300 mt-1">点击上方按钮录入第一场对局吧</p>
        </div>
      `;
    } else {
      html += '<div class="space-y-3">';
      records.forEach(r => {
        const isWin = r.result === 'win';
        html += `
          <div class="bg-white rounded-2xl shadow-sm p-4">
            <div class="flex items-center justify-between mb-2">
              <span class="px-2 py-0.5 ${isWin ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} text-xs rounded-full font-medium">
                ${isWin ? '胜利' : '失败'}
              </span>
              <span class="text-xs text-gray-400">${formatDate(r.created_at)}</span>
            </div>
            <div class="flex items-center justify-between text-sm">
              <div class="text-center flex-1">
                <p class="font-medium text-gray-800">${escapeHtml(user.nickname)}</p>
                <p class="text-xs text-gray-400">你</p>
              </div>
              <div class="text-center px-2">
                <p class="font-bold text-lg text-green-600">${r.our_score} : ${r.their_score}</p>
              </div>
              <div class="text-center flex-1">
                <p class="font-medium text-gray-800">${escapeHtml(r.opponent1_name)}</p>
                <p class="text-xs text-gray-400">对手1</p>
              </div>
            </div>
            ${r.teammate_name ? `<p class="text-xs text-gray-400 mt-1">队友: ${escapeHtml(r.teammate_name)}</p>` : ''}
            ${r.opponent2_name ? `<p class="text-xs text-gray-400">对手2: ${escapeHtml(r.opponent2_name)}</p>` : ''}
            ${r.note ? `<p class="text-xs text-gray-500 mt-2 bg-gray-50 rounded-lg p-2">📝 ${escapeHtml(r.note)}</p>` : ''}
            <!-- 操作按钮 -->
            <div class="flex gap-2 mt-3 pt-2 border-t border-gray-50">
              <button onclick="showCommentModal('${r.id}')" class="flex-1 py-1.5 bg-gray-50 text-gray-600 text-xs rounded-lg active:scale-95 transition">评价</button>
              <button onclick="showNoteModal('${r.id}')" class="flex-1 py-1.5 bg-gray-50 text-gray-600 text-xs rounded-lg active:scale-95 transition">备注</button>
              <button onclick="showAlbumModal('${r.id}')" class="flex-1 py-1.5 bg-gray-50 text-gray-600 text-xs rounded-lg active:scale-95 transition">相册</button>
            </div>
          </div>
        `;
      });
      html += '</div>';
    }

    page.innerHTML = html;
  } catch (err) {
    page.innerHTML = `<div class="text-center py-10 text-red-500 text-sm">加载失败: ${err.message}</div>`;
  }
}

// ========== 排行榜页渲染 ==========
async function renderRankingPage() {
  const page = document.getElementById('pageContent');
  page.innerHTML = '<div class="text-center py-10 text-gray-400"><div class="animate-spin text-3xl mb-2">🏆</div>加载中...</div>';

  try {
    const rankings = await DB.getRankingList(100);
    const currentUser = AppState.currentUser;

    let html = `
      <div class="mb-4">
        <h1 class="text-xl font-bold text-gray-800">🏆 积分排行榜</h1>
        <p class="text-sm text-gray-400 mt-1">全平台球友实力排名</p>
      </div>
    `;

    // 前三名特殊展示
    if (rankings.length >= 3) {
      html += `
        <div class="bg-white rounded-2xl shadow-sm p-4 mb-4">
          <div class="flex items-end justify-center gap-4 py-4">
            <!-- 第二名 -->
            <div class="text-center">
              <div class="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-blue-300 to-blue-400 flex items-center justify-center text-white text-lg font-bold mb-1 border-3 border-blue-200">
                ${escapeHtml(rankings[1]?.nickname?.charAt(0) || '?')}
              </div>
              <p class="text-xs font-medium text-gray-700 truncate w-16">${escapeHtml(rankings[1]?.nickname || '')}</p>
              <div class="mt-1 bg-gray-100 rounded-t-lg pt-2 pb-4 px-3">
                <p class="text-lg">🥈</p>
                <p class="text-xs font-bold text-gray-600">${rankings[1]?.score || 0}分</p>
              </div>
            </div>
            <!-- 第一名 -->
            <div class="text-center -mt-4">
              <div class="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-yellow-300 to-yellow-500 flex items-center justify-center text-white text-xl font-bold mb-1 border-3 border-yellow-200 shadow-lg">
                ${escapeHtml(rankings[0]?.nickname?.charAt(0) || '?')}
              </div>
              <p class="text-xs font-bold text-gray-800 truncate w-16">${escapeHtml(rankings[0]?.nickname || '')}</p>
              <div class="mt-1 bg-yellow-50 rounded-t-lg pt-2 pb-6 px-3">
                <p class="text-xl">🥇</p>
                <p class="text-xs font-bold text-yellow-700">${rankings[0]?.score || 0}分</p>
              </div>
            </div>
            <!-- 第三名 -->
            <div class="text-center">
              <div class="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-orange-300 to-orange-400 flex items-center justify-center text-white text-lg font-bold mb-1 border-3 border-orange-200">
                ${escapeHtml(rankings[2]?.nickname?.charAt(0) || '?')}
              </div>
              <p class="text-xs font-medium text-gray-700 truncate w-16">${escapeHtml(rankings[2]?.nickname || '')}</p>
              <div class="mt-1 bg-orange-50 rounded-t-lg pt-2 pb-3 px-3">
                <p class="text-lg">🥉</p>
                <p class="text-xs font-bold text-orange-600">${rankings[2]?.score || 0}分</p>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // 排行榜列表（第4名开始）
    html += '<div class="bg-white rounded-2xl shadow-sm overflow-hidden">';
    const listStart = rankings.length >= 3 ? 3 : 0;
    rankings.slice(listStart).forEach((u, idx) => {
      const rank = getRankInfo(u.score || 0);
      const isMe = u.id === currentUser.id;
      html += `
        <div class="flex items-center px-4 py-3 ${isMe ? 'bg-green-50' : ''} border-b border-gray-50 last:border-0">
          <span class="w-8 text-center text-sm font-bold ${isMe ? 'text-green-600' : 'text-gray-400'}">${idx + listStart + 1}</span>
          <div class="w-9 h-9 mx-3 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-sm font-bold">
            ${escapeHtml(u.nickname?.charAt(0) || '?')}
          </div>
          <div class="flex-1">
            <p class="text-sm font-medium ${isMe ? 'text-green-700' : 'text-gray-800'}">${escapeHtml(u.nickname)}${isMe ? ' (我)' : ''}</p>
            <span class="text-[10px] px-1.5 py-0.5 rounded-full" style="background:${rank.bg};color:${rank.color}">${rank.icon} ${rank.name}</span>
          </div>
          <span class="text-sm font-bold" style="color:${rank.color}">${u.score || 0}</span>
        </div>
      `;
    });
    if (rankings.length === 0) {
      html += '<div class="text-center py-8 text-gray-400 text-sm">暂无排行数据</div>';
    }
    html += '</div>';

    page.innerHTML = html;
  } catch (err) {
    page.innerHTML = `<div class="text-center py-10 text-red-500 text-sm">加载失败: ${err.message}</div>`;
  }
}

// ========== 个人中心页渲染 ==========
async function renderProfilePage() {
  const page = document.getElementById('pageContent');
  const user = AppState.currentUser;

  try {
    // 刷新用户数据
    const freshUser = await Auth.refreshUser();
    AppState.currentUser = freshUser;
    const [stats, tags] = await Promise.all([
      DB.getGameStats(user.id),
      DB.getFunTags(user.id, user.nickname)
    ]);
    const rank = getRankInfo(freshUser.score || 0);

    let html = `
      <!-- 个人信息卡片 -->
      <div class="bg-white rounded-2xl shadow-sm p-5 mb-4">
        <div class="flex items-center gap-4">
          <div class="w-16 h-16 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-2xl font-bold shadow-md">
            ${escapeHtml(freshUser.nickname?.charAt(0) || '?')}
          </div>
          <div class="flex-1">
            <h2 class="text-lg font-bold text-gray-800">${escapeHtml(freshUser.nickname)}</h2>
            <p class="text-xs text-gray-400 mt-0.5">${freshUser.phone?.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}</p>
            <div class="flex items-center gap-2 mt-1">
              <span class="text-xs px-2 py-0.5 rounded-full" style="background:${rank.bg};color:${rank.color}">${rank.icon} ${rank.name}</span>
              <span class="text-xs text-gray-400">${freshUser.score || 0}分</span>
              <span class="text-xs text-gray-400">· 球龄${freshUser.ball_age || 0}年</span>
            </div>
          </div>
        </div>
        <!-- 可约球开关 -->
        <div class="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
          <div>
            <p class="text-sm font-medium text-gray-700">当前可约球</p>
            <p class="text-xs text-gray-400">开启后好友可以看到你的在线状态</p>
          </div>
          <label class="relative inline-flex items-center cursor-pointer">
            <input type="checkbox" id="availableToggle" ${freshUser.available ? 'checked' : ''} onchange="handleToggleAvailable()" class="sr-only peer">
            <div class="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-green-100 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
          </label>
        </div>
      </div>

      <!-- 数据概览 -->
      <div class="bg-white rounded-2xl shadow-sm p-4 mb-4">
        <h3 class="font-bold text-gray-800 mb-3">📊 数据概览</h3>
        <div class="grid grid-cols-2 gap-3">
          <div class="bg-green-50 rounded-xl p-3 text-center">
            <p class="text-xl font-bold text-green-600">${stats.total}</p>
            <p class="text-xs text-gray-500">总场次</p>
          </div>
          <div class="bg-blue-50 rounded-xl p-3 text-center">
            <p class="text-xl font-bold text-blue-600">${stats.winRate}%</p>
            <p class="text-xs text-gray-500">胜率</p>
          </div>
        </div>
        <!-- 胜率环形图 -->
        <div class="flex justify-center mt-4">
          <div class="relative w-28 h-28">
            <svg class="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="40" fill="none" stroke="#E5E7EB" stroke-width="8"/>
              <circle cx="50" cy="50" r="40" fill="none" stroke="#22C55E" stroke-width="8"
                stroke-dasharray="${stats.winRate * 2.51} ${251 - stats.winRate * 2.51}"
                stroke-linecap="round"/>
            </svg>
            <div class="absolute inset-0 flex items-center justify-center">
              <span class="text-lg font-bold text-gray-700">${stats.winRate}%</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // 趣味标签
    if (tags.bestTeammate || tags.rival) {
      html += `
        <div class="bg-white rounded-2xl shadow-sm p-4 mb-4">
          <h3 class="font-bold text-gray-800 mb-3">🏷️ 我的标签</h3>
          <div class="flex flex-wrap gap-2">
            ${tags.bestTeammate ? `<span class="px-3 py-1.5 bg-green-50 text-green-700 text-xs rounded-full">🤝 最佳队友: ${escapeHtml(tags.bestTeammate.name)}</span>` : ''}
            ${tags.worstTeammate ? `<span class="px-3 py-1.5 bg-orange-50 text-orange-700 text-xs rounded-full">😅 坑队友: ${escapeHtml(tags.worstTeammate.name)}</span>` : ''}
            ${tags.rival ? `<span class="px-3 py-1.5 bg-red-50 text-red-700 text-xs rounded-full">⚔️ 恩怨对手: ${escapeHtml(tags.rival.name)}</span>` : ''}
          </div>
        </div>
      `;
    }

    // 设置区域
    html += `
      <div class="bg-white rounded-2xl shadow-sm overflow-hidden mb-4">
        <button onclick="showEditProfileModal()" class="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition border-b border-gray-50">
          <span class="text-sm text-gray-700">编辑资料</span>
          <span class="text-gray-300">›</span>
        </button>
        <button onclick="showAlbumListModal()" class="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition border-b border-gray-50">
          <span class="text-sm text-gray-700">我的相册</span>
          <span class="text-gray-300">›</span>
        </button>
        <button onclick="handleLogout()" class="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition">
          <span class="text-sm text-red-500">退出登录</span>
          <span class="text-gray-300">›</span>
        </button>
      </div>
    `;

    page.innerHTML = html;
  } catch (err) {
    page.innerHTML = `<div class="text-center py-10 text-red-500 text-sm">加载失败: ${err.message}</div>`;
  }
}
