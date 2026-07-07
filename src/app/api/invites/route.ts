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

    // Get pending invites where user is the rival
    const { data, error } = await client
      .from('game_record')
      .select('*')
      .eq('rival_id', userId)
      .eq('invite_status', '待处理')
      .order('create_time', { ascending: false });

    if (error) throw new Error(`查询失败: ${error.message}`);

    if (!data || data.length === 0) {
      return NextResponse.json({ success: true, invites: [] });
    }

    // Get initiator info separately
    const initiatorIds = [...new Set(data.map((d: { initiator_id: string }) => d.initiator_id))];
    const { data: initiators, error: initError } = await client
      .from('users')
      .select('user_id, nickname, play_style, point')
      .in('user_id', initiatorIds);

    if (initError) throw new Error(`查询发起人失败: ${initError.message}`);

    const initMap = new Map((initiators || []).map((u: { user_id: string }) => [u.user_id, u]));

    const invites = data.map((d: { initiator_id: string }) => ({
      ...d,
      initiator: initMap.get(d.initiator_id) || null,
    }));

    return NextResponse.json({ success: true, invites });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
