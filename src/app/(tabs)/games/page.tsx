'use client';

import { useEffect, useState, useCallback } from 'react';

interface UserData {
  user_id: string;
  nickname: string | null;
}

interface FriendUser {
  user_id: string;
  nickname: string | null;
}

interface GameRecord {
  id: number;
  initiator_id: string;
  teammate_id: string | null;
  rival_id: string;
  result: string | null;
  score: string | null;
  star: number | null;
  note: string | null;
  img_list: string | null;
  invite_status: string;
  create_time: string;
}

export default function GamesPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [friends, setFriends] = useState<FriendUser[]>([]);
  const [records, setRecords] = useState<GameRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [teammateId, setTeammateId] = useState('');
  const [rivalId, setRivalId] = useState('');
  const [score, setScore] = useState('');
  const [star, setStar] = useState(3);
  const [note, setNote] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const fetchData = useCallback(async () => {
    const cached = localStorage.getItem('badminton_user');
    if (!cached) return;
    const currentUser = JSON.parse(cached);
    setUser(currentUser);

    try {
      const [friendsRes, recordsRes] = await Promise.all([
        fetch(`/api/friends?user_id=${currentUser.user_id}`),
        fetch(`/api/games?user_id=${currentUser.user_id}`),
      ]);

      const friendsData = await friendsRes.json();
      const recordsData = await recordsRes.json();

      if (friendsData.success) setFriends(friendsData.friends || []);
      if (recordsData.success) setRecords(recordsData.records || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    setUploading(true);
    try {
      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append('file', files[i]);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (data.success) {
          setImages((prev) => [...prev, data.url]);
        }
      }
    } catch {
      alert('上传失败');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!user || !rivalId) {
      alert('请选择对手');
      return;
    }

    try {
      const res = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initiator_id: user.user_id,
          teammate_id: teammateId || null,
          rival_id: rivalId,
          result: '胜利',
          score,
          star,
          note,
          img_list: images.length > 0 ? JSON.stringify(images) : null,
          invite_status: '已完成',
        }),
      });
      const data = await res.json();

      if (data.success) {
        alert('对局记录已保存！');
        setTeammateId('');
        setRivalId('');
        setScore('');
        setStar(3);
        setNote('');
        setImages([]);
        fetchData();
      } else {
        alert(data.error || '提交失败');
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
      <h1 className="text-xl font-bold text-[#374151]">对战记录 🏸</h1>

      {/* Record Form */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
        <h2 className="text-sm font-semibold text-[#374151] mb-3">录入对局</h2>
        <div className="space-y-3">
          {/* Teammate */}
          <div>
            <label className="text-xs text-[#6B7280] mb-1 block">队友（可选）</label>
            <select
              value={teammateId}
              onChange={(e) => setTeammateId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-[#374151] bg-white outline-none focus:border-[#6EE7B7]"
            >
              <option value="">无队友（单打）</option>
              {friends.map((f) => (
                <option key={f.user_id} value={f.user_id}>
                  {f.nickname || '球友'}
                </option>
              ))}
            </select>
          </div>

          {/* Rival */}
          <div>
            <label className="text-xs text-[#6B7280] mb-1 block">对手 *</label>
            <select
              value={rivalId}
              onChange={(e) => setRivalId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-[#374151] bg-white outline-none focus:border-[#6EE7B7]"
            >
              <option value="">选择对手</option>
              {friends.map((f) => (
                <option key={f.user_id} value={f.user_id}>
                  {f.nickname || '球友'}
                </option>
              ))}
            </select>
          </div>

          {/* Score */}
          <div>
            <label className="text-xs text-[#6B7280] mb-1 block">比分</label>
            <input
              type="text"
              placeholder="如：21:18, 15:21, 21:19"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-[#374151] outline-none focus:border-[#6EE7B7]"
            />
          </div>

          {/* Star Rating */}
          <div>
            <label className="text-xs text-[#6B7280] mb-1 block">精彩程度</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setStar(s)}
                  className={`text-2xl btn-press transition-transform ${
                    s <= star ? 'opacity-100' : 'opacity-30'
                  }`}
                >
                  ⭐
                </button>
              ))}
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="text-xs text-[#6B7280] mb-1 block">备注</label>
            <textarea
              placeholder="记录这局对局的精彩瞬间..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-[#374151] outline-none focus:border-[#6EE7B7] resize-none"
            />
          </div>

          {/* Image Upload */}
          <div>
            <label className="text-xs text-[#6B7280] mb-1 block">图片</label>
            <div className="flex flex-wrap gap-2">
              {images.map((url, idx) => (
                <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-0 right-0 w-4 h-4 bg-[#F87171] text-white text-xs rounded-full flex items-center justify-center"
                  >
                    ×
                  </button>
                </div>
              ))}
              <label className="w-16 h-16 rounded-xl border-2 border-dashed border-[#6EE7B7] flex items-center justify-center cursor-pointer btn-press">
                <span className="text-[#6EE7B7] text-xl">{uploading ? '...' : '+'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            className="w-full py-3 rounded-xl bg-[#34D399] text-white font-semibold btn-press"
          >
            保存对局记录
          </button>
        </div>
      </div>

      {/* History */}
      <div>
        <h2 className="text-sm font-semibold text-[#374151] mb-2">历史记录</h2>
        {records.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-gray-100">
            <p className="text-[#9CA3AF] text-sm">暂无对局记录</p>
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((record) => (
              <div key={record.id} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#9CA3AF]">
                    {new Date(record.create_time).toLocaleString('zh-CN')}
                  </span>
                  <div className="flex gap-0.5">
                    {Array.from({ length: record.star || 0 }).map((_, i) => (
                      <span key={i} className="text-xs">⭐</span>
                    ))}
                  </div>
                </div>
                {record.score && (
                  <p className="text-sm font-medium text-[#374151] mb-1">比分：{record.score}</p>
                )}
                {record.result && (
                  <span className={`inline-block px-2 py-0.5 rounded-lg text-xs font-medium ${
                    record.result === '胜利' ? 'bg-[#34D399]/10 text-[#34D399]' : 'bg-[#F87171]/10 text-[#F87171]'
                  }`}>
                    {record.result}
                  </span>
                )}
                {record.note && (
                  <p className="text-xs text-[#6B7280] mt-2">{record.note}</p>
                )}
                {record.img_list && (
                  <div className="flex gap-2 mt-2 overflow-x-auto no-scrollbar">
                    {(() => {
                      try {
                        const imgs = JSON.parse(record.img_list);
                        return imgs.map((url: string, idx: number) => (
                          <img key={idx} src={url} alt="" className="w-14 h-14 rounded-lg object-cover flex-shrink-0" />
                        ));
                      } catch {
                        return null;
                      }
                    })()}
                  </div>
                )}
                <div className="mt-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    record.invite_status === '已完成' ? 'bg-[#6EE7B7]/20 text-[#34D399]' :
                    record.invite_status === '待处理' ? 'bg-yellow-100 text-yellow-600' :
                    record.invite_status === '已拒绝' ? 'bg-red-100 text-[#F87171]' :
                    'bg-blue-100 text-blue-600'
                  }`}>
                    {record.invite_status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
