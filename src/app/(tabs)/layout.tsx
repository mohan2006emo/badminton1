'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

interface UserData {
  user_id: string;
  phone: string;
  nickname: string | null;
}

export default function TabLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<UserData | null>(null);

  useEffect(() => {
    const cached = localStorage.getItem('badminton_user');
    if (!cached) {
      router.replace('/login');
      return;
    }
    try {
      setUser(JSON.parse(cached));
    } catch {
      router.replace('/login');
    }
  }, [router]);

  if (!user) return null;

  const tabs = [
    { path: '/home', label: '首页', icon: '🏠' },
    { path: '/games', label: '对战', icon: '🏸' },
    { path: '/leaderboard', label: '排行', icon: '🏆' },
    { path: '/profile', label: '我的', icon: '👤' },
  ];

  return (
    <div className="app-container flex flex-col min-h-dvh bg-[#F9FAFB]">
      <div className="flex-1 pb-20 overflow-y-auto">
        {children}
      </div>

      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-gray-100 tab-bar z-50">
        <div className="flex items-center justify-around py-2">
          {tabs.map((tab) => {
            const isActive = pathname === tab.path || pathname.startsWith(tab.path + '/');
            return (
              <Link
                key={tab.path}
                href={tab.path}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl btn-press transition-colors ${
                  isActive ? 'text-[#34D399]' : 'text-[#9CA3AF]'
                }`}
              >
                <span className="text-xl">{tab.icon}</span>
                <span className="text-xs font-medium">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
