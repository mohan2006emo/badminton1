import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, nickname, play_age, play_style } = body;

    if (!phone || !/^\d{11}$/.test(phone)) {
      return NextResponse.json(
        { error: '请输入11位手机号' },
        { status: 400 }
      );
    }

    if (!nickname || nickname.trim().length === 0) {
      return NextResponse.json(
        { error: '请填写昵称' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from('users')
      .insert({
        phone,
        nickname: nickname.trim(),
        play_age: play_age || 0,
        play_style: play_style || '均衡',
        point: 100,
        can_play: true,
        total_game: 0,
        win: 0,
        lose: 0,
      })
      .select('user_id, phone, nickname, play_age, play_style, point, can_play, total_game, win, lose')
      .single();

    if (error) throw new Error(`注册失败: ${error.message}`);

    return NextResponse.json({
      success: true,
      user: data,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '注册失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
