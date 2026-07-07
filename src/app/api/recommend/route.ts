import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('user_id');

    if (!userId) {
      return NextResponse.json(
        { error: '缺少 user_id' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // Get recommended users: not self, not already friends, can_play = true
    // First get friend IDs
    const { data: friendData, error: friendError } = await client
      .from('friend')
      .select('user_a, user_b')
      .eq('is_friend', true)
      .or(`user_a.eq.${userId},user_b.eq.${userId}`);

    if (friendError) throw new Error(`查询好友失败: ${friendError.message}`);

    const friendIds = (friendData || []).map((f: { user_a: string; user_b: string }) =>
      f.user_a === userId ? f.user_b : f.user_a
    );

    const excludeIds = [userId, ...friendIds];

    const { data: recommended, error: recError } = await client
      .from('users')
      .select('user_id, nickname, play_age, play_style, point, can_play')
      .eq('can_play', true)
      .not('user_id', 'in', `(${excludeIds.join(',')})`)
      .limit(10);

    if (recError) throw new Error(`查询推荐失败: ${recError.message}`);

    // Randomly pick 3
    const shuffled = (recommended || []).sort(() => Math.random() - 0.5);
    const picked = shuffled.slice(0, 3);

    return NextResponse.json({ success: true, recommended: picked });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
