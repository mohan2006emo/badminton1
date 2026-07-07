'use client';

import { useEffect, useState } from 'react';
import { getRank, getRankColor } from '@/lib/types';

interface LeaderboardUser {
  user_id: string;
  nickname: string | null;
  play_age: number | null;
  play_style: string | null;
  point: number;
  total_game: number;
  win: number;
  lose: number;
}

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const res = await fetch('/api/leaderboard');
        const data = await res.json();
        if (data.success) {
          setLeaderboard(data.leaderboard || []);
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[#6B7280]">加载中...</div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 space-y-4 animate-fade-in">
      <h1 className="text-xl font-bold text-[#374151]">排行榜 🏆</h1>

      {/* Top 3 Podium */}
      {leaderboard.length >= 3 && (
        <div className="flex items-end justify-center gap-3 py-4">
          {/* 2nd place */}
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-xl mb-1 border-2 border-[#C0C0C0]">
              🏸
            </div>
            <p className="text-xs font-medium text-[#374151] truncate max-w-[60px]">
              {leaderboard[1]?.nickname || '球友'}
            </p>
            <div className="w-16 h-16 bg-gradient-to-t from-[#C0C0C0]/20 to-[#C0C0C0]/5 rounded-t-xl flex items-center justify-center mt-1">
              <div className="text-center">
                <p className="text-lg font-bold text-[#C0C0C0]">2</p>
                <p className="text-xs text-[#6B7280]">{leaderboard[1]?.point || 0}</p>
              </div>
            </div>
          </div>

          {/* 1st place */}
          <div className="flex flex-col items-center">
            <div className="text-2xl mb-1">👑</div>
            <div className="w-14 h-14 rounded-full bg-yellow-50 flex items-center justify-center text-2xl mb-1 border-2 border-[#FFD700]">
              🏸
            </div>
            <p className="text-xs font-bold text-[#374151] truncate max-w-[70px]">
              {leaderboard[0]?.nickname || '球友'}
            </p>
            <div className="w-18 h-20 bg-gradient-to-t from-[#FFD700]/20 to-[#FFD700]/5 rounded-t-xl flex items-center justify-center mt-1">
              <div className="text-center">
                <p className="text-xl font-bold text-[#FFD700]">1</p>
                <p className="text-xs text-[#6B7280]">{leaderboard[0]?.point || 0}</p>
              </div>
            </div>
          </div>

          {/* 3rd place */}
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center text-xl mb-1 border-2 border-[#CD7F32]">
              🏸
            </div>
            <p className="text-xs font-medium text-[#374151] truncate max-w-[60px]">
              {leaderboard[2]?.nickname || '球友'}
            </p>
            <div className="w-16 h-12 bg-gradient-to-t from-[#CD7F32]/20 to-[#CD7F32]/5 rounded-t-xl flex items-center justify-center mt-1">
              <div className="text-center">
                <p className="text-lg font-bold text-[#CD7F32]">3</p>
                <p className="text-xs text-[#6B7280]">{leaderboard[2]?.point || 0}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full List */}
      <div className="space-y-2">
        {leaderboard.map((u, idx) => {
          const rank = getRank(u.point);
          const rankColor = getRankColor(u.point);
          return (
            <div
              key={u.user_id}
              className="flex items-center gap-3 bg-white rounded-2xl p-3 border border-gray-100 shadow-sm"
            >
              {/* Rank Number */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                idx === 0 ? 'bg-[#FFD700]/20 text-[#FFD700]' :
                idx === 1 ? 'bg-[#C0C0C0]/20 text-[#C0C0C0]' :
                idx === 2 ? 'bg-[#CD7F32]/20 text-[#CD7F32]' :
                'bg-gray-100 text-[#6B7280]'
              }`}>
                {idx + 1}
              </div>

              {/* Avatar */}
              <div className="w-9 h-9 rounded-full bg-[#6EE7B7]/20 flex items-center justify-center text-base">
                🏸
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#374151] truncate">{u.nickname || '球友'}</p>
                <p className="text-xs text-[#9CA3AF]">
                  {u.total_game}场 · 胜{u.win} 负{u.lose}
                </p>
              </div>

              {/* Rank Badge */}
              <div
                className="px-2 py-1 rounded-lg text-xs font-bold border"
                style={{ color: rankColor, borderColor: rankColor }}
              >
                {rank.icon} {rank.name}
              </div>

              {/* Points */}
              <div className="text-right">
                <p className="text-sm font-bold" style={{ color: rankColor }}>{u.point}</p>
                <p className="text-xs text-[#9CA3AF]">积分</p>
              </div>
            </div>
          );
        })}

        {leaderboard.length === 0 && (
          <div className="bg-white rounded-2xl p-6 text-center border border-gray-100">
            <p className="text-[#9CA3AF] text-sm">暂无排名数据</p>
          </div>
        )}
      </div>
    </div>
  );
}
