import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone } = body;

    if (!phone || !/^\d{11}$/.test(phone)) {
      return NextResponse.json(
        { error: '请输入11位手机号' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    const { data: existingUser, error } = await client
      .from('users')
      .select('user_id, phone, nickname, play_age, play_style, point, can_play, total_game, win, lose')
      .eq('phone', phone)
      .maybeSingle();

    if (error) throw new Error(`查询失败: ${error.message}`);

    if (existingUser) {
      return NextResponse.json({
        success: true,
        isNewUser: false,
        user: existingUser,
      });
    }

    return NextResponse.json({
      success: true,
      isNewUser: true,
      phone,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '登录失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
