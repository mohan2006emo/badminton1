'use client';

import { useEffect, useState, useCallback } from 'react';
import { getRank, getRankColor } from '@/lib/types';

interface UserData {
  user_id: string;
  phone: string;
  nickname: string | null;
  play_age: number | null;
  play_style: string | null;
  point: number;
  can_play: boolean;
  total_game: number;
  win: number;
  lose: number;
}

interface Invite {
  id: number;
  initiator_id: string;
  rival_id: string;
  score: string | null;
  invite_status: string;
  create_time: string;
  initiator?: {
    nickname: string | null;
    play_style: string | null;
    point: number;
  };
}

interface RecommendUser {
  user_id: string;
  nickname: string | null;
  play_age: number | null;
  play_style: string | null;
  point: number;
  can_play: boolean;
}

interface FriendUser {
  user_id: string;
  nickname: string | null;
  play_age: number | null;
  play_style: string | null;
  point: number;
  can_play: boolean;
}

export default function HomePage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [recommended, setRecommended] = useState<RecommendUser[]>([]);
  const [friends, setFriends] = useState<FriendUser[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    const cached = localStorage.getItem('badminton_user');
    if (!cached) return;
    const currentUser = JSON.parse(cached);
    setUser(currentUser);

    try {
      const [invitesRes, recRes, friendsRes] = await Promise.all([
        fetch(`/api/invites?user_id=${currentUser.user_id}`),
        fetch(`/api/recommend?user_id=${currentUser.user_id}`),
        fetch(`/api/friends?user_id=${currentUser.user_id}`),
      ]);

      const invitesData = await invitesRes.json();
      const recData = await recRes.json();
      const friendsData = await friendsRes.json();

      if (invitesData.success) setInvites(invitesData.invites || []);
      if (recData.success) setRecommended(recData.recommended || []);
      if (friendsData.success) setFriends(friendsData.friends || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleInvite = async (rivalId: string) => {
    if (!user) return;
    try {
      const res = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initiator_id: user.user_id,
          rival_id: rivalId,
          invite_status: '待处理',
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert('约球邀请已发送！');
      } else {
        alert(data.error || '发送失败');
      }
    } catch {
      alert('网络错误');
    }
  };

  const handleAddFriend = async (friendId: string) => {
    if (!user) return;
    try {
      const res = await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_a: user.user_id,
          user_b: friendId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || '已添加好友');
        fetchData();
      }
    } catch {
      alert('网络错误');
    }
  };

  const handleAcceptInvite = async (inviteId: number) => {
    try {
      const res = await fetch('/api/games', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inviteId, invite_status: '已接受' }),
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      }
    } catch {
      alert('网络错误');
    }
  };

  const handleRejectInvite = async (inviteId: number) => {
    try {
      const res = await fetch('/api/games', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: inviteId, invite_status: '已拒绝' }),
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      }
    } catch {
      alert('网络错误');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[#6B7280]">加载中...</div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-[#374151]">
          你好，{user?.nickname || '球友'} 🏸
        </h1>
        <div
          className="px-3 py-1 rounded-full text-xs font-bold border-2"
          style={{
            color: user ? getRankColor(user.point) : '#C0C0C0',
            borderColor: user ? getRankColor(user.point) : '#C0C0C0',
          }}
        >
          {user ? getRank(user.point).icon : '🥈'} {user ? getRank(user.point).name : '白银'} · {user?.point || 0}分
        </div>
      </div>

      {/* Invite Notifications */}
      {invites.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-[#6EE7B7] shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F87171] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#F87171]"></span>
            </span>
            <span className="text-sm font-semibold text-[#374151]">约球邀请 ({invites.length})</span>
          </div>
          <div className="space-y-2">
            {invites.map((invite) => (
              <div key={invite.id} className="flex items-center justify-between bg-[#F9FAFB] rounded-xl p-3">
                <div>
                  <p className="text-sm font-medium text-[#374151]">
                    {(invite.initiator as { nickname: string })?.nickname || '球友'} 邀请你对局
                  </p>
                  <p className="text-xs text-[#9CA3AF]">
                    {new Date(invite.create_time).toLocaleString('zh-CN')}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAcceptInvite(invite.id)}
                    className="px-3 py-1 rounded-lg bg-[#34D399] text-white text-xs font-medium btn-press"
                  >
                    接受
                  </button>
                  <button
                    onClick={() => handleRejectInvite(invite.id)}
                    className="px-3 py-1 rounded-lg bg-[#F87171] text-white text-xs font-medium btn-press"
                  >
                    拒绝
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Players */}
      {recommended.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-[#374151] mb-2">推荐球友</h2>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {recommended.map((rec) => (
              <div key={rec.user_id} className="flex-shrink-0 w-36 bg-white rounded-2xl p-3 border border-gray-100 shadow-sm">
                <div className="w-10 h-10 rounded-full bg-[#6EE7B7]/20 flex items-center justify-center text-lg mb-2">
                  🏸
                </div>
                <p className="text-sm font-medium text-[#374151] truncate">{rec.nickname || '球友'}</p>
                <p className="text-xs text-[#9CA3AF]">
                  {rec.play_style || '均衡'} · {rec.play_age || 0}年球龄
                </p>
                <div className="flex gap-1 mt-2">
                  <button
                    onClick={() => handleInvite(rec.user_id)}
                    className="flex-1 py-1 rounded-lg bg-[#34D399] text-white text-xs btn-press"
                  >
                    约球
                  </button>
                  <button
                    onClick={() => handleAddFriend(rec.user_id)}
                    className="flex-1 py-1 rounded-lg border border-[#6EE7B7] text-[#34D399] text-xs btn-press"
                  >
                    加好友
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Friends List */}
      <div>
        <h2 className="text-sm font-semibold text-[#374151] mb-2">好友列表</h2>
        {friends.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-gray-100">
            <p className="text-[#9CA3AF] text-sm">暂无好友，快去认识新球友吧！</p>
          </div>
        ) : (
          <div className="space-y-2">
            {friends.map((friend) => (
              <div key={friend.user_id} className="flex items-center justify-between bg-white rounded-2xl p-3 border border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-[#6EE7B7]/20 flex items-center justify-center text-lg">
                      🏸
                    </div>
                    {friend.can_play && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#34D399] rounded-full border-2 border-white"></span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#374151]">{friend.nickname || '球友'}</p>
                    <p className="text-xs text-[#9CA3AF]">
                      {friend.play_style || '均衡'} · {friend.point}分
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleInvite(friend.user_id)}
                  className="px-3 py-1.5 rounded-xl bg-[#34D399] text-white text-xs font-medium btn-press"
                >
                  约球
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
