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

    const { data, error } = await client
      .from('friend')
      .select('*')
      .or(`and(user_a.eq.${userId},is_friend.eq.true),and(user_b.eq.${userId},is_friend.eq.true)`)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`查询失败: ${error.message}`);

    const friendIds = (data || []).map((f: { user_a: string; user_b: string }) =>
      f.user_a === userId ? f.user_b : f.user_a
    );

    if (friendIds.length === 0) {
      return NextResponse.json({ success: true, friends: [] });
    }

    const { data: friendUsers, error: userError } = await client
      .from('users')
      .select('user_id, phone, nickname, play_age, play_style, point, can_play, total_game, win, lose')
      .in('user_id', friendIds);

    if (userError) throw new Error(`查询用户失败: ${userError.message}`);

    return NextResponse.json({ success: true, friends: friendUsers || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { user_a, user_b } = body;

    if (!user_a || !user_b) {
      return NextResponse.json(
        { error: '缺少用户信息' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    const { data: existing, error: checkError } = await client
      .from('friend')
      .select('*')
      .or(
        `and(user_a.eq.${user_a},user_b.eq.${user_b}),and(user_a.eq.${user_b},user_b.eq.${user_a})`
      )
      .maybeSingle();

    if (checkError) throw new Error(`查询失败: ${checkError.message}`);

    if (existing) {
      if (existing.is_friend) {
        return NextResponse.json({ success: true, message: '已经是好友' });
      }
      const { error: updateError } = await client
        .from('friend')
        .update({ is_friend: true })
        .eq('id', existing.id);

      if (updateError) throw new Error(`更新失败: ${updateError.message}`);
      return NextResponse.json({ success: true, message: '已添加好友' });
    }

    const { error: insertError } = await client
      .from('friend')
      .insert({
        user_a,
        user_b,
        is_friend: true,
      });

    if (insertError) throw new Error(`添加好友失败: ${insertError.message}`);

    return NextResponse.json({ success: true, message: '已添加好友' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '操作失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
