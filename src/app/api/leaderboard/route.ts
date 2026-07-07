import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(request: NextRequest) {
  try {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('users')
      .select('user_id, nickname, play_age, play_style, point, can_play, total_game, win, lose')
      .order('point', { ascending: false })
      .limit(100);

    if (error) throw new Error(`查询失败: ${error.message}`);

    return NextResponse.json({ success: true, leaderboard: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
