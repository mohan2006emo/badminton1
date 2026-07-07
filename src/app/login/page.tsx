'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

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

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [nickname, setNickname] = useState('');
  const [playAge, setPlayAge] = useState('');
  const [playStyle, setPlayStyle] = useState('均衡');
  const [tempPhone, setTempPhone] = useState('');

  useEffect(() => {
    const cached = localStorage.getItem('badminton_user');
    if (cached) {
      try {
        const user = JSON.parse(cached);
        if (user && user.user_id) {
          router.replace('/home');
        }
      } catch {
        // ignore
      }
    }
  }, [router]);

  const handleLogin = async () => {
    if (!/^\d{11}$/.test(phone)) {
      alert('请输入11位手机号');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || '登录失败');
        return;
      }

      if (data.isNewUser) {
        setTempPhone(phone);
        setShowRegister(true);
      } else {
        localStorage.setItem('badminton_user', JSON.stringify(data.user));
        router.replace('/home');
      }
    } catch {
      alert('网络错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!nickname.trim()) {
      alert('请填写昵称');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: tempPhone,
          nickname: nickname.trim(),
          play_age: parseInt(playAge) || 0,
          play_style: playStyle,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || '注册失败');
        return;
      }

      localStorage.setItem('badminton_user', JSON.stringify(data.user));
      router.replace('/home');
    } catch {
      alert('网络错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container flex flex-col items-center justify-center min-h-dvh px-6 bg-[#F9FAFB]">
      {/* Logo area */}
      <div className="mb-10 text-center animate-fade-in">
        <div className="text-5xl mb-3">🏸</div>
        <h1 className="text-2xl font-bold text-[#34D399]">拔德敏腾</h1>
        <p className="text-sm text-[#6B7280] mt-1">Badminton 羽毛球社交平台</p>
      </div>

      {!showRegister ? (
        /* Login Card */
        <div className="w-full bg-white rounded-3xl p-6 border-2 border-[#6EE7B7] animate-fade-in">
          <h2 className="text-lg font-semibold text-[#374151] mb-4 text-center">手机号登录</h2>
          <input
            type="tel"
            maxLength={11}
            placeholder="请输入11位手机号"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
            className="w-full px-4 py-3 rounded-xl border-2 border-[#6EE7B7] bg-white text-[#374151] placeholder-[#9CA3AF] outline-none focus:border-[#34D399] transition-colors"
          />
          <button
            onClick={handleLogin}
            disabled={loading || phone.length !== 11}
            className="w-full mt-4 py-3 rounded-xl bg-[#34D399] text-white font-semibold btn-press disabled:opacity-50 disabled:active:scale-100"
          >
            {loading ? '登录中...' : '登录'}
          </button>
          <p className="text-xs text-[#9CA3AF] text-center mt-3">
            输入手机号即可登录，新用户将自动引导注册
          </p>
        </div>
      ) : (
        /* Register Card */
        <div className="w-full bg-white rounded-3xl p-6 border-2 border-[#6EE7B7] animate-fade-in">
          <h2 className="text-lg font-semibold text-[#374151] mb-4 text-center">完善信息</h2>
          <p className="text-sm text-[#6B7280] mb-4 text-center">
            新用户注册，手机号：{tempPhone}
          </p>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="昵称"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#6EE7B7] bg-white text-[#374151] placeholder-[#9CA3AF] outline-none focus:border-[#34D399] transition-colors"
            />
            <input
              type="number"
              placeholder="球龄（年）"
              value={playAge}
              onChange={(e) => setPlayAge(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#6EE7B7] bg-white text-[#374151] placeholder-[#9CA3AF] outline-none focus:border-[#34D399] transition-colors"
            />
            <div className="flex gap-2">
              {['进攻', '防守', '均衡'].map((style) => (
                <button
                  key={style}
                  onClick={() => setPlayStyle(style)}
                  className={`flex-1 py-3 rounded-xl border-2 font-medium btn-press transition-colors ${
                    playStyle === style
                      ? 'border-[#34D399] bg-[#34D399] text-white'
                      : 'border-[#6EE7B7] text-[#6B7280]'
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={handleRegister}
            disabled={loading}
            className="w-full mt-4 py-3 rounded-xl bg-[#34D399] text-white font-semibold btn-press disabled:opacity-50"
          >
            {loading ? '注册中...' : '完成注册'}
          </button>
          <button
            onClick={() => setShowRegister(false)}
            className="w-full mt-2 py-2 text-[#6B7280] text-sm btn-press"
          >
            返回
          </button>
        </div>
      )}
    </div>
  );
}
