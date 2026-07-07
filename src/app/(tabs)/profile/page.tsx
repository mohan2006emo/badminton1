'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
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

interface GameRecord {
  id: number;
  img_list: string | null;
  create_time: string;
}

interface FriendUser {
  user_id: string;
  nickname: string | null;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [friends, setFriends] = useState<FriendUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [canPlay, setCanPlay] = useState(true);

  const fetchData = useCallback(async () => {
    const cached = localStorage.getItem('badminton_user');
    if (!cached) return;
    const currentUser = JSON.parse(cached);
    setUser(currentUser);
    setCanPlay(currentUser.can_play);

    try {
      const [recordsRes, friendsRes] = await Promise.all([
        fetch(`/api/games?user_id=${currentUser.user_id}`),
        fetch(`/api/friends?user_id=${currentUser.user_id}`),
      ]);

      const recordsData = await recordsRes.json();
      const friendsData = await friendsRes.json();

      if (recordsData.success) setRecords(recordsData.records || []);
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

  const toggleCanPlay = async () => {
    if (!user) return;
    const newValue = !canPlay;
    setCanPlay(newValue);

    try {
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.user_id, can_play: newValue }),
      });
      const data = await res.json();
      if (data.success) {
        const cached = localStorage.getItem('badminton_user');
        if (cached) {
          const updated = { ...JSON.parse(cached), can_play: newValue };
          localStorage.setItem('badminton_user', JSON.stringify(updated));
          setUser(updated);
        }
      }
    } catch {
      setCanPlay(canPlay);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('badminton_user');
    router.replace('/login');
  };

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[#6B7280]">加载中...</div>
      </div>
    );
  }

  const rank = getRank(user.point);
  const rankColor = getRankColor(user.point);
  const winRate = user.total_game > 0 ? Math.round((user.win / user.total_game) * 100) : 0;
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference - (winRate / 100) * circumference;

  // Calculate best partner and worst partner from game records
  const bestPartner = '暂无数据';
  const worstPartner = '暂无数据';

  // Get all images from game records
  const allImages: string[] = [];
  records.forEach((r) => {
    if (r.img_list) {
      try {
        const imgs = JSON.parse(r.img_list);
        allImages.push(...imgs);
      } catch {
        // ignore
      }
    }
  });

  return (
    <div className="px-4 pt-4 space-y-4 animate-fade-in pb-4">
      {/* Profile Card */}
      <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#6EE7B7]/20 flex items-center justify-center text-3xl">
            🏸
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-[#374151]">{user.nickname || '球友'}</h2>
            <p className="text-xs text-[#9CA3AF]">
              {user.play_style || '均衡'} · {user.play_age || 0}年球龄 · {user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span
                className="px-2 py-0.5 rounded-lg text-xs font-bold border"
                style={{ color: rankColor, borderColor: rankColor }}
              >
                {rank.icon} {rank.name}
              </span>
              <span className="text-sm font-bold" style={{ color: rankColor }}>
                {user.point}分
              </span>
            </div>
          </div>
        </div>

        {/* Can Play Toggle */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <span className="text-sm text-[#6B7280]">可被约球</span>
          <button
            onClick={toggleCanPlay}
            className={`w-12 h-6 rounded-full transition-colors btn-press ${
              canPlay ? 'bg-[#34D399]' : 'bg-gray-300'
            }`}
          >
            <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
              canPlay ? 'translate-x-6' : 'translate-x-0.5'
            }`} />
          </button>
        </div>
      </div>

      {/* Stats Panel */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
        <h3 className="text-sm font-semibold text-[#374151] mb-3">数据面板</h3>
        <div className="flex items-center gap-4">
          {/* Win Rate Ring */}
          <div className="relative w-24 h-24 flex-shrink-0">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50" cy="50" r="40"
                fill="none"
                stroke="#F3F4F6"
                strokeWidth="8"
              />
              <circle
                cx="50" cy="50" r="40"
                fill="none"
                stroke={rankColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center flex-col">
              <span className="text-lg font-bold text-[#374151]">{winRate}%</span>
              <span className="text-xs text-[#9CA3AF]">胜率</span>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="flex-1 grid grid-cols-3 gap-2">
            <div className="text-center bg-[#F9FAFB] rounded-xl p-2">
              <p className="text-lg font-bold text-[#374151]">{user.total_game}</p>
              <p className="text-xs text-[#9CA3AF]">总场次</p>
            </div>
            <div className="text-center bg-[#34D399]/10 rounded-xl p-2">
              <p className="text-lg font-bold text-[#34D399]">{user.win}</p>
              <p className="text-xs text-[#9CA3AF]">胜</p>
            </div>
            <div className="text-center bg-[#F87171]/10 rounded-xl p-2">
              <p className="text-lg font-bold text-[#F87171]">{user.lose}</p>
              <p className="text-xs text-[#9CA3AF]">负</p>
            </div>
          </div>
        </div>

        {/* Fun Tags */}
        <div className="flex gap-2 mt-3">
          <span className="px-2 py-1 rounded-lg bg-[#6EE7B7]/10 text-xs text-[#34D399]">
            🏸 最佳搭档：{bestPartner}
          </span>
          <span className="px-2 py-1 rounded-lg bg-[#F87171]/10 text-xs text-[#F87171]">
            😅 坑队友：{worstPartner}
          </span>
        </div>
      </div>

      {/* Photo Gallery - Waterfall */}
      {allImages.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[#374151] mb-2">对局相册</h3>
          <div className="columns-2 gap-2 space-y-2">
            {allImages.map((url, idx) => (
              <div key={idx} className="break-inside-avoid">
                <img
                  src={url}
                  alt=""
                  className="w-full rounded-2xl object-cover"
                  style={{ aspectRatio: idx % 3 === 0 ? '3/4' : '4/3' }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="w-full py-3 rounded-2xl border-2 border-[#F87171] text-[#F87171] font-semibold btn-press bg-white"
      >
        退出登录
      </button>
    </div>
  );
}
