/**
 * handlers.js - 事件处理与弹窗逻辑
 * 包含所有用户交互事件处理函数和弹窗渲染
 */

// ========== 登录/注册处理 ==========

/** 处理登录按钮点击 */
async function handleLogin() {
  const phone = document.getElementById('loginPhone').value.trim();
  const errorEl = document.getElementById('loginError');
  const btn = document.getElementById('loginBtn');

  if (!Auth.validatePhone(phone)) {
    errorEl.textContent = '请输入正确的11位手机号';
    errorEl.classList.remove('hidden');
    return;
  }

  btn.textContent = '登录中...';
  btn.disabled = true;
  errorEl.classList.add('hidden');

  try {
    const result = await Auth.login(phone);
    if (result.needRegister) {
      // 新用户，跳转注册页
      showRegisterPage(phone);
    } else {
      // 已有用户，进入主界面
      AppState.currentUser = result.user;
      showMainApp();
      switchTab('home');
    }
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.remove('hidden');
    btn.textContent = '登录';
    btn.disabled = false;
  }
}

/** 处理注册按钮点击 */
async function handleRegister(phone) {
  const nickname = document.getElementById('regNickname').value.trim();
  const ballAge = document.getElementById('regBallAge').value;
  const playStyle = document.querySelector('input[name="playStyle"]:checked')?.value || '全能';
  const errorEl = document.getElementById('regError');
  const btn = document.getElementById('regBtn');

  if (!nickname) {
    errorEl.textContent = '请输入昵称';
    errorEl.classList.remove('hidden');
    return;
  }

  btn.textContent = '注册中...';
  btn.disabled = true;

  try {
    const user = await Auth.register(phone, {
      nickname,
      ball_age: ballAge || 0,
      play_style: playStyle
    });
    AppState.currentUser = user;
    showMainApp();
    switchTab('home');
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.remove('hidden');
    btn.textContent = '开始约球';
    btn.disabled = false;
  }
}

// ========== 好友操作 ==========

/** 显示添加好友弹窗 */
function showAddFriendModal() {
  const modal = document.getElementById('modalContainer');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="fixed inset-0 bg-black/40 flex items-end justify-center" onclick="if(event.target===this)closeModal()">
      <div class="bg-white rounded-t-3xl w-full max-w-lg p-5 animate-slideUp">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-800 text-lg">添加好友</h3>
          <button onclick="closeModal()" class="text-gray-400 text-xl">✕</button>
        </div>
        <div class="flex gap-2 mb-4">
          <input id="searchInput" type="text" placeholder="搜索用户昵称"
            class="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm" />
          <button onclick="handleSearchUser()" class="px-4 py-2.5 bg-green-500 text-white rounded-xl text-sm active:scale-95 transition">搜索</button>
        </div>
        <div id="searchResults" class="space-y-2 max-h-60 overflow-y-auto"></div>
      </div>
    </div>
  `;
}

/** 处理搜索用户 */
async function handleSearchUser() {
  const keyword = document.getElementById('searchInput').value.trim();
  const results = document.getElementById('searchResults');
  if (!keyword) {
    results.innerHTML = '<p class="text-center text-sm text-gray-400 py-4">请输入搜索关键词</p>';
    return;
  }

  results.innerHTML = '<p class="text-center text-sm text-gray-400 py-4">搜索中...</p>';

  try {
    const users = await DB.searchUsers(keyword);
    const currentUser = AppState.currentUser;
    // 排除自己
    const filtered = users.filter(u => u.id !== currentUser.id);

    if (filtered.length === 0) {
      results.innerHTML = '<p class="text-center text-sm text-gray-400 py-4">未找到相关用户</p>';
      return;
    }

    results.innerHTML = filtered.map(u => {
      const rank = getRankInfo(u.score || 0);
      return `
        <div class="flex items-center justify-between py-2 px-2 rounded-xl bg-gray-50">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-sm font-bold">
              ${escapeHtml(u.nickname?.charAt(0) || '?')}
            </div>
            <div>
              <p class="text-sm font-medium text-gray-800">${escapeHtml(u.nickname)}</p>
              <p class="text-[10px]" style="color:${rank.color}">${rank.name} · ${u.score || 0}分</p>
            </div>
          </div>
          <button onclick="handleAddFriend('${u.id}', '${escapeHtml(u.nickname)}')" class="px-3 py-1.5 bg-green-500 text-white text-xs rounded-lg active:scale-95 transition">添加</button>
        </div>
      `;
    }).join('');
  } catch (err) {
    results.innerHTML = `<p class="text-center text-sm text-red-500 py-4">${err.message}</p>`;
  }
}

/** 添加好友 */
async function handleAddFriend(friendId, friendName) {
  try {
    // 检查是否已经是好友
    const isFriend = await DB.isFriend(AppState.currentUser.id, friendId);
    if (isFriend) {
      showToast('已经是好友了');
      return;
    }
    // 检查是否已发送过邀约
    const hasPending = await DB.hasPendingRequest(AppState.currentUser.id, friendId);
    if (hasPending) {
      showToast('已发送过邀约，请等待对方确认');
      return;
    }
    await DB.sendFriendRequest(AppState.currentUser.id, friendId);
    showToast(`已向 ${friendName} 发送好友邀约`);
    closeModal();
  } catch (err) {
    showToast('操作失败: ' + err.message);
  }
}

/** 处理好友请求（接受/拒绝） */
async function handleFriendRequest(requestId, status) {
  try {
    await DB.respondFriendRequest(requestId, status);
    showToast(status === 'accepted' ? '已添加好友' : '已拒绝邀约');
    renderHomePage();
  } catch (err) {
    showToast('操作失败: ' + err.message);
  }
}

/** 删除好友 */
async function handleRemoveFriend(friendId, friendName) {
  if (!confirm(`确定删除好友 ${friendName} 吗？`)) return;
  try {
    await DB.removeFriend(AppState.currentUser.id, friendId);
    showToast('已删除好友');
    renderHomePage();
  } catch (err) {
    showToast('操作失败: ' + err.message);
  }
}

// ========== 邀约操作 ==========

/** 显示邀约弹窗 */
function showInviteModal(friendId, friendName) {
  const modal = document.getElementById('modalContainer');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="fixed inset-0 bg-black/40 flex items-center justify-center p-6" onclick="if(event.target===this)closeModal()">
      <div class="bg-white rounded-2xl w-full max-w-sm p-6 animate-scaleUp text-center">
        <div class="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-4">
          <span class="text-3xl">🏸</span>
        </div>
        <h3 class="font-bold text-gray-800 text-lg mb-2">发起约球邀约</h3>
        <p class="text-sm text-gray-500 mb-5">邀请 <strong>${escapeHtml(friendName)}</strong> 一起打球</p>
        <textarea id="inviteMsg" placeholder="留言（选填）：周末下午有空吗？" rows="2"
          class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm resize-none mb-4"></textarea>
        <div class="flex gap-3">
          <button onclick="closeModal()" class="flex-1 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm active:scale-95 transition">取消</button>
          <button onclick="sendInvite('${friendId}', '${escapeHtml(friendName)}')" class="flex-1 py-2.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl text-sm active:scale-95 transition">发送邀约</button>
        </div>
      </div>
    </div>
  `;
}

/** 发送邀约 */
function sendInvite(friendId, friendName) {
  showToast(`已向 ${friendName} 发送约球邀约！`);
  closeModal();
}

// ========== 对战记录操作 ==========

/** 显示录入对局弹窗 */
function showAddGameModal() {
  const modal = document.getElementById('modalContainer');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="fixed inset-0 bg-black/40 flex items-end justify-center" onclick="if(event.target===this)closeModal()">
      <div class="bg-white rounded-t-3xl w-full max-w-lg p-5 animate-slideUp max-h-[85vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-800 text-lg">录入对局</h3>
          <button onclick="closeModal()" class="text-gray-400 text-xl">✕</button>
        </div>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">队友昵称（选填）</label>
            <input id="gameTeammate" type="text" placeholder="双打队友昵称"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">对手1昵称 *</label>
              <input id="gameOpponent1" type="text" placeholder="必填"
                class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">对手2昵称（选填）</label>
              <input id="gameOpponent2" type="text" placeholder="选填"
                class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">我方得分</label>
              <input id="gameOurScore" type="number" min="0" value="0"
                class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">对方得分</label>
              <input id="gameTheirScore" type="number" min="0" value="0"
                class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">对局结果</label>
            <div class="grid grid-cols-2 gap-2">
              <label class="cursor-pointer">
                <input type="radio" name="gameResult" value="win" class="hidden peer" checked />
                <div class="peer-checked:bg-green-50 peer-checked:border-green-400 peer-checked:text-green-700 text-center py-2.5 rounded-xl border border-gray-200 text-sm transition">✅ 胜利 (+10分)</div>
              </label>
              <label class="cursor-pointer">
                <input type="radio" name="gameResult" value="lose" class="hidden peer" />
                <div class="peer-checked:bg-red-50 peer-checked:border-red-400 peer-checked:text-red-700 text-center py-2.5 rounded-xl border border-gray-200 text-sm transition">❌ 失败 (-5分)</div>
              </label>
            </div>
          </div>
          <button onclick="handleSaveGame()" class="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-medium rounded-xl active:scale-95 transition shadow-md">
            保存对局
          </button>
        </div>
      </div>
    </div>
  `;
}

/** 保存对局记录 */
async function handleSaveGame() {
  const teammate = document.getElementById('gameTeammate').value.trim();
  const opponent1 = document.getElementById('gameOpponent1').value.trim();
  const opponent2 = document.getElementById('gameOpponent2').value.trim();
  const ourScore = parseInt(document.getElementById('gameOurScore').value) || 0;
  const theirScore = parseInt(document.getElementById('gameTheirScore').value) || 0;
  const result = document.querySelector('input[name="gameResult"]:checked')?.value;

  if (!opponent1) {
    showToast('请输入对手1昵称');
    return;
  }
  if (!result) {
    showToast('请选择对局结果');
    return;
  }

  try {
    // 创建对战记录
    await DB.createGameRecord({
      creator_id: AppState.currentUser.id,
      teammate_name: teammate,
      opponent1_name: opponent1,
      opponent2_name: opponent2,
      our_score: ourScore,
      their_score: theirScore,
      result: result
    });

    // 积分结算：胜利+10分，失败-5分，最低0分
    const currentUser = AppState.currentUser;
    let newScore = currentUser.score || 0;
    if (result === 'win') {
      newScore += 10;
    } else {
      newScore = Math.max(0, newScore - 5);
    }
    await DB.updateUser(currentUser.id, { score: newScore });
    AppState.currentUser = await Auth.refreshUser();

    showToast('对局已保存！' + (result === 'win' ? '积分+10' : '积分-5'));
    closeModal();
    renderGamesPage();
  } catch (err) {
    showToast('保存失败: ' + err.message);
  }
}

// ========== 评价操作 ==========

/** 显示评价弹窗 */
async function showCommentModal(gameId) {
  const modal = document.getElementById('modalContainer');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="fixed inset-0 bg-black/40 flex items-end justify-center" onclick="if(event.target===this)closeModal()">
      <div class="bg-white rounded-t-3xl w-full max-w-lg p-5 animate-slideUp max-h-[80vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-800 text-lg">赛后评价</h3>
          <button onclick="closeModal()" class="text-gray-400 text-xl">✕</button>
        </div>
        <div id="commentContent" class="text-center py-4 text-gray-400 text-sm">加载中...</div>
      </div>
    </div>
  `;

  // 加载对局信息和已有评价
  try {
    const records = await DB.getGameRecords(AppState.currentUser.id);
    const game = records.find(r => r.id === gameId);
    if (!game) {
      document.getElementById('commentContent').innerHTML = '<p class="text-red-500">未找到对局记录</p>';
      return;
    }

    // 构建评价对象列表
    const targets = [];
    if (game.teammate_name) targets.push({ name: game.teammate_name, type: 'teammate', label: '队友' });
    targets.push({ name: game.opponent1_name, type: 'opponent', label: '对手1' });
    if (game.opponent2_name) targets.push({ name: game.opponent2_name, type: 'opponent', label: '对手2' });

    let html = '<div class="space-y-4">';
    targets.forEach(t => {
      html += `
        <div class="bg-gray-50 rounded-xl p-4">
          <p class="text-sm font-medium text-gray-700 mb-2">${t.label}: ${escapeHtml(t.name)}</p>
          <div class="flex items-center gap-1 mb-2" id="stars_${t.type}_${escapeHtml(t.name)}">
            ${[1,2,3,4,5].map(i => `<span onclick="setRating('${t.type}','${escapeHtml(t.name)}',${i})" class="star cursor-pointer text-2xl text-gray-300 transition" data-value="${i}">★</span>`).join('')}
            <span class="text-xs text-gray-400 ml-2" id="ratingText_${t.type}_${escapeHtml(t.name)}">点击评分</span>
          </div>
          <textarea id="commentText_${t.type}_${escapeHtml(t.name)}" placeholder="写点评价..." rows="2"
            class="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-green-400 outline-none text-sm resize-none"></textarea>
          <button onclick="submitComment('${gameId}','${t.type}','${escapeHtml(t.name)}')" class="mt-2 px-4 py-1.5 bg-green-500 text-white text-xs rounded-lg active:scale-95 transition">提交评价</button>
        </div>
      `;
    });
    html += '</div>';
    document.getElementById('commentContent').innerHTML = html;

    // 存储评分临时数据
    window._ratings = {};
  } catch (err) {
    document.getElementById('commentContent').innerHTML = `<p class="text-red-500 text-sm">${err.message}</p>`;
  }
}

/** 设置星级评分 */
function setRating(type, name, value) {
  if (!window._ratings) window._ratings = {};
  const key = `${type}_${name}`;
  window._ratings[key] = { type, name, rating: value };

  // 更新星星显示
  const container = document.getElementById(`stars_${type}_${name}`);
  if (container) {
    container.querySelectorAll('.star').forEach(star => {
      const v = parseInt(star.dataset.value);
      star.classList.toggle('text-yellow-400', v <= value);
      star.classList.toggle('text-gray-300', v > value);
    });
  }
  const textEl = document.getElementById(`ratingText_${type}_${name}`);
  if (textEl) textEl.textContent = `${value}星`;
}

/** 提交评价 */
async function submitComment(gameId, type, name) {
  const key = `${type}_${name}`;
  const ratingData = window._ratings?.[key];
  const rating = ratingData?.rating || 3;
  const content = document.getElementById(`commentText_${type}_${name}`)?.value?.trim() || '';

  try {
    // 查找被评价用户的ID（通过昵称搜索）
    const searchResult = await DB.searchUsers(name);
    const targetUser = searchResult.find(u => u.nickname === name);

    if (!targetUser) {
      showToast(`用户"${name}"不在平台上，无法评价`);
      return;
    }

    await DB.createComment({
      game_id: gameId,
      from_user_id: AppState.currentUser.id,
      to_user_id: targetUser.id,
      rating,
      content,
      comment_type: type
    });

    showToast('评价已提交');
  } catch (err) {
    showToast('提交失败: ' + err.message);
  }
}

// ========== 备注操作 ==========

/** 显示备注弹窗 */
function showNoteModal(gameId) {
  const modal = document.getElementById('modalContainer');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="fixed inset-0 bg-black/40 flex items-center justify-center p-6" onclick="if(event.target===this)closeModal()">
      <div class="bg-white rounded-2xl w-full max-w-sm p-6 animate-scaleUp">
        <h3 class="font-bold text-gray-800 text-lg mb-3">对局备注</h3>
        <textarea id="noteText" placeholder="记录这场对局的感受、恩怨..." rows="4"
          class="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm resize-none mb-4"></textarea>
        <div class="flex gap-3">
          <button onclick="closeModal()" class="flex-1 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm active:scale-95 transition">取消</button>
          <button onclick="handleSaveNote('${gameId}')" class="flex-1 py-2.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl text-sm active:scale-95 transition">保存</button>
        </div>
      </div>
    </div>
  `;
}

/** 保存备注 */
async function handleSaveNote(gameId) {
  const note = document.getElementById('noteText').value.trim();
  try {
    await DB.updateGameNote(gameId, note);
    showToast('备注已保存');
    closeModal();
    renderGamesPage();
  } catch (err) {
    showToast('保存失败: ' + err.message);
  }
}

// ========== 相册操作 ==========

/** 显示相册上传弹窗 */
function showAlbumModal(gameId) {
  const modal = document.getElementById('modalContainer');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="fixed inset-0 bg-black/40 flex items-end justify-center" onclick="if(event.target===this)closeModal()">
      <div class="bg-white rounded-t-3xl w-full max-w-lg p-5 animate-slideUp max-h-[80vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-800 text-lg">对局相册</h3>
          <button onclick="closeModal()" class="text-gray-400 text-xl">✕</button>
        </div>
        <div id="albumPhotos" class="grid grid-cols-3 gap-2 mb-4"></div>
        <label class="block w-full py-3 bg-gray-50 text-gray-600 text-center rounded-xl cursor-pointer active:scale-95 transition">
          <span class="text-sm">+ 添加照片</span>
          <input type="file" accept="image/*" multiple onchange="handlePhotoUpload('${gameId}', this)" class="hidden" />
        </label>
      </div>
    </div>
  `;
  loadAlbumPhotos(gameId);
}

/** 加载相册照片 */
async function loadAlbumPhotos(gameId) {
  try {
    const records = await DB.getGameRecords(AppState.currentUser.id);
    const game = records.find(r => r.id === gameId);
    const photos = game?.photos ? JSON.parse(game.photos) : [];
    const container = document.getElementById('albumPhotos');
    if (photos.length === 0) {
      container.innerHTML = '<p class="col-span-3 text-center text-sm text-gray-400 py-4">还没有照片，点击下方添加</p>';
      return;
    }
    container.innerHTML = photos.map((p, i) => `
      <div class="relative aspect-square rounded-xl overflow-hidden bg-gray-100">
        <img src="${p}" class="w-full h-full object-cover" />
        <button onclick="removePhoto('${gameId}', ${i})" class="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center">✕</button>
      </div>
    `).join('');
  } catch (err) {
    console.error('加载相册失败', err);
  }
}

/** 处理照片上传 */
async function handlePhotoUpload(gameId, input) {
  const files = input.files;
  if (!files || files.length === 0) return;

  try {
    const records = await DB.getGameRecords(AppState.currentUser.id);
    const game = records.find(r => r.id === gameId);
    const existingPhotos = game?.photos ? JSON.parse(game.photos) : [];

    for (const file of files) {
      // 压缩图片并转为base64
      const base64 = await fileToBase64(file);
      existingPhotos.push(base64);
    }

    await DB.updateGamePhotos(gameId, JSON.stringify(existingPhotos));
    showToast('照片已上传');
    loadAlbumPhotos(gameId);
  } catch (err) {
    showToast('上传失败: ' + err.message);
  }
}

/** 删除照片 */
async function removePhoto(gameId, index) {
  try {
    const records = await DB.getGameRecords(AppState.currentUser.id);
    const game = records.find(r => r.id === gameId);
    const photos = game?.photos ? JSON.parse(game.photos) : [];
    photos.splice(index, 1);
    await DB.updateGamePhotos(gameId, JSON.stringify(photos));
    showToast('照片已删除');
    loadAlbumPhotos(gameId);
  } catch (err) {
    showToast('删除失败: ' + err.message);
  }
}

/** 文件转Base64（压缩） */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // 使用canvas压缩图片
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSize = 800;
        let w = img.width, h = img.height;
        if (w > maxSize || h > maxSize) {
          if (w > h) { h = h * maxSize / w; w = maxSize; }
          else { w = w * maxSize / h; h = maxSize; }
        }
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** 显示相册列表（所有对局相册） */
async function showAlbumListModal() {
  const modal = document.getElementById('modalContainer');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="fixed inset-0 bg-black/40 flex items-end justify-center" onclick="if(event.target===this)closeModal()">
      <div class="bg-white rounded-t-3xl w-full max-w-lg p-5 animate-slideUp max-h-[80vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-800 text-lg">我的相册</h3>
          <button onclick="closeModal()" class="text-gray-400 text-xl">✕</button>
        </div>
        <div id="albumListContent" class="text-center py-4 text-gray-400 text-sm">加载中...</div>
      </div>
    </div>
  `;

  try {
    const records = await DB.getGameRecords(AppState.currentUser.id);
    const gamesWithPhotos = records.filter(r => r.photos && JSON.parse(r.photos).length > 0);
    const container = document.getElementById('albumListContent');

    if (gamesWithPhotos.length === 0) {
      container.innerHTML = `
        <div class="text-center py-8">
          <p class="text-3xl mb-2">📷</p>
          <p class="text-sm text-gray-400">还没有相册照片</p>
          <p class="text-xs text-gray-300 mt-1">在对战记录中添加照片吧</p>
        </div>
      `;
      return;
    }

    container.innerHTML = gamesWithPhotos.map(g => {
      const photos = JSON.parse(g.photos);
      return `
        <div class="mb-4">
          <p class="text-xs text-gray-400 mb-2">${formatDate(g.created_at)} · ${g.result === 'win' ? '胜' : '负'} ${g.our_score}:${g.their_score}</p>
          <div class="grid grid-cols-3 gap-2">
            ${photos.map(p => `<div class="aspect-square rounded-xl overflow-hidden bg-gray-100"><img src="${p}" class="w-full h-full object-cover" /></div>`).join('')}
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    document.getElementById('albumListContent').innerHTML = `<p class="text-red-500 text-sm">${err.message}</p>`;
  }
}

// ========== 个人资料编辑 ==========

/** 显示编辑资料弹窗 */
function showEditProfileModal() {
  const user = AppState.currentUser;
  const modal = document.getElementById('modalContainer');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="fixed inset-0 bg-black/40 flex items-end justify-center" onclick="if(event.target===this)closeModal()">
      <div class="bg-white rounded-t-3xl w-full max-w-lg p-5 animate-slideUp">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-800 text-lg">编辑资料</h3>
          <button onclick="closeModal()" class="text-gray-400 text-xl">✕</button>
        </div>
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">昵称</label>
            <input id="editNickname" type="text" value="${escapeHtml(user.nickname)}" maxlength="12"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">球龄（年）</label>
            <input id="editBallAge" type="number" min="0" max="50" value="${user.ball_age || 0}"
              class="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-green-400 focus:ring-2 focus:ring-green-100 outline-none text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">擅长打法</label>
            <div class="grid grid-cols-3 gap-2">
              ${['单打', '双打', '全能'].map(s => `
                <label class="cursor-pointer">
                  <input type="radio" name="editPlayStyle" value="${s}" class="hidden peer" ${user.play_style === s ? 'checked' : ''} />
                  <div class="peer-checked:bg-green-50 peer-checked:border-green-400 peer-checked:text-green-700 text-center py-2.5 rounded-xl border border-gray-200 text-sm transition">${s}</div>
                </label>
              `).join('')}
            </div>
          </div>
          <button onclick="handleSaveProfile()" class="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-medium rounded-xl active:scale-95 transition">
            保存修改
          </button>
        </div>
      </div>
    </div>
  `;
}

/** 保存资料修改 */
async function handleSaveProfile() {
  const nickname = document.getElementById('editNickname').value.trim();
  const ballAge = document.getElementById('editBallAge').value;
  const playStyle = document.querySelector('input[name="editPlayStyle"]:checked')?.value || '全能';

  if (!nickname) {
    showToast('昵称不能为空');
    return;
  }

  try {
    await DB.updateUser(AppState.currentUser.id, {
      nickname,
      ball_age: parseInt(ballAge) || 0,
      play_style: playStyle
    });
    AppState.currentUser = await Auth.refreshUser();
    showToast('资料已更新');
    closeModal();
    renderProfilePage();
  } catch (err) {
    showToast('保存失败: ' + err.message);
  }
}

// ========== 其他操作 ==========

/** 切换可约球状态 */
async function handleToggleAvailable() {
  const toggle = document.getElementById('availableToggle');
  try {
    await DB.toggleAvailable(AppState.currentUser.id, toggle.checked);
    AppState.currentUser = await Auth.refreshUser();
    showToast(toggle.checked ? '已开启可约球状态' : '已关闭可约球状态');
  } catch (err) {
    showToast('操作失败: ' + err.message);
    toggle.checked = !toggle.checked;
  }
}

/** 查看用户详情 */
async function showUserProfile(userId) {
  const modal = document.getElementById('modalContainer');
  modal.classList.remove('hidden');
  modal.innerHTML = `
    <div class="fixed inset-0 bg-black/40 flex items-center justify-center p-6" onclick="if(event.target===this)closeModal()">
      <div class="bg-white rounded-2xl w-full max-w-sm p-6 animate-scaleUp text-center">
        <div id="userProfileContent" class="text-gray-400 text-sm">加载中...</div>
      </div>
    </div>
  `;

  try {
    const user = await DB.getUserById(userId);
    if (!user) {
      document.getElementById('userProfileContent').innerHTML = '<p class="text-red-500">用户不存在</p>';
      return;
    }
    const rank = getRankInfo(user.score || 0);
    const isFriend = await DB.isFriend(AppState.currentUser.id, userId);

    document.getElementById('userProfileContent').innerHTML = `
      <div class="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-2xl font-bold mb-3">
        ${escapeHtml(user.nickname?.charAt(0) || '?')}
      </div>
      <h3 class="font-bold text-gray-800 text-lg">${escapeHtml(user.nickname)}</h3>
      <div class="flex items-center justify-center gap-2 mt-2">
        <span class="text-xs px-2 py-0.5 rounded-full" style="background:${rank.bg};color:${rank.color}">${rank.icon} ${rank.name}</span>
        <span class="text-xs text-gray-400">${user.score || 0}分</span>
      </div>
      <div class="mt-3 text-sm text-gray-500 space-y-1">
        <p>球龄: ${user.ball_age || 0}年</p>
        <p>擅长: ${user.play_style || '全能'}</p>
        <p>${user.available ? '🟢 当前可约球' : '⚫ 暂不可约球'}</p>
      </div>
      <div class="flex gap-3 mt-5">
        ${!isFriend ? `<button onclick="handleAddFriend('${userId}', '${escapeHtml(user.nickname)}');closeModal()" class="flex-1 py-2.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl text-sm active:scale-95 transition">添加好友</button>` : '<p class="text-xs text-gray-400 flex-1 py-2.5">已是好友</p>'}
        <button onclick="closeModal()" class="flex-1 py-2.5 bg-gray-100 text-gray-600 rounded-xl text-sm active:scale-95 transition">关闭</button>
      </div>
    `;
  } catch (err) {
    document.getElementById('userProfileContent').innerHTML = `<p class="text-red-500 text-sm">${err.message}</p>`;
  }
}

/** 退出登录 */
function handleLogout() {
  if (!confirm('确定退出登录吗？')) return;
  Auth.logout();
  AppState.currentUser = null;
  showLoginPage();
}

// ========== 通用工具函数 ==========

/** 关闭弹窗 */
function closeModal() {
  const modal = document.getElementById('modalContainer');
  if (modal) {
    modal.classList.add('hidden');
    modal.innerHTML = '';
  }
}

/** 显示提示消息 */
function showToast(message) {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'fixed top-12 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm px-5 py-2.5 rounded-xl shadow-lg z-[200] transition-all duration-200 opacity-0 pointer-events-none';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.remove('opacity-0');
  toast.classList.add('opacity-100');
  setTimeout(() => {
    toast.classList.remove('opacity-100');
    toast.classList.add('opacity-0');
  }, 2000);
}

/** 更新角标 */
function updateBadges() {
  const badge = document.getElementById('profileBadge');
  if (badge) {
    if (AppState.pendingCount > 0) {
      badge.textContent = AppState.pendingCount;
      badge.classList.remove('hidden');
      badge.classList.add('flex');
    } else {
      badge.classList.add('hidden');
      badge.classList.remove('flex');
    }
  }
}

/** HTML转义（防XSS） */
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/** 日期格式化 */
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hour = d.getHours().toString().padStart(2, '0');
  const min = d.getMinutes().toString().padStart(2, '0');
  return `${month}月${day}日 ${hour}:${min}`;
}

// ========== 页面加载入口 ==========
document.addEventListener('DOMContentLoaded', initApp);
