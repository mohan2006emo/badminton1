'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    const cached = localStorage.getItem('badminton_user');
    if (cached) {
      try {
        const user = JSON.parse(cached);
        if (user && user.user_id) {
          router.replace('/home');
          return;
        }
      } catch {
        // ignore
      }
    }
    router.replace('/login');
  }, [router]);

  return (
    <div className="app-container flex items-center justify-center min-h-dvh bg-[#F9FAFB]">
      <div className="text-center">
        <div className="text-5xl mb-3 animate-bounce">🏸</div>
        <p className="text-[#6B7280]">加载中...</p>
      </div>
    </div>
  );
}
