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
      .from('game_record')
      .select('*')
      .or(
        `initiator_id.eq.${userId},teammate_id.eq.${userId},rival_id.eq.${userId}`
      )
      .order('create_time', { ascending: false })
      .limit(100);

    if (error) throw new Error(`查询失败: ${error.message}`);

    return NextResponse.json({ success: true, records: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '查询失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { initiator_id, teammate_id, rival_id, result, score, star, note, img_list, invite_status } = body;

    if (!initiator_id || !rival_id) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    const { data, error } = await client
      .from('game_record')
      .insert({
        initiator_id,
        teammate_id: teammate_id || null,
        rival_id,
        result: result || null,
        score: score || null,
        star: star || null,
        note: note || null,
        img_list: img_list || null,
        invite_status: invite_status || '待处理',
      })
      .select()
      .single();

    if (error) throw new Error(`创建对局失败: ${error.message}`);

    // If the game has a result, update points
    if (result === '胜利' || result === '失败') {
      await updatePoints(client, data);
    }

    return NextResponse.json({ success: true, record: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '操作失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { error: '缺少对局ID' },
        { status: 400 }
      );
    }

    const client = getSupabaseClient();

    // If updating result, we need to handle point changes
    if (updates.result === '胜利' || updates.result === '失败') {
      const { data: existing, error: fetchError } = await client
        .from('game_record')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchError) throw new Error(`查询失败: ${fetchError.message}`);

      // Only update points if result is changing
      if (existing.result !== updates.result) {
        // Reverse old result points
        if (existing.result === '胜利') {
          await client.from('users').update({
            point: Math.max(0, (await getUserPoint(client, existing.initiator_id)) - 10),
            total_game: Math.max(0, (await getUserStat(client, existing.initiator_id, 'total_game')) - 1),
            win: Math.max(0, (await getUserStat(client, existing.initiator_id, 'win')) - 1),
          }).eq('user_id', existing.initiator_id);
          await client.from('users').update({
            point: Math.max(0, (await getUserPoint(client, existing.rival_id)) + 5),
            total_game: Math.max(0, (await getUserStat(client, existing.rival_id, 'total_game')) - 1),
            lose: Math.max(0, (await getUserStat(client, existing.rival_id, 'lose')) - 1),
          }).eq('user_id', existing.rival_id);
        } else if (existing.result === '失败') {
          await client.from('users').update({
            point: (await getUserPoint(client, existing.initiator_id)) + 5,
            total_game: Math.max(0, (await getUserStat(client, existing.initiator_id, 'total_game')) - 1),
            lose: Math.max(0, (await getUserStat(client, existing.initiator_id, 'lose')) - 1),
          }).eq('user_id', existing.initiator_id);
          await client.from('users').update({
            point: (await getUserPoint(client, existing.rival_id)) + 10,
            total_game: Math.max(0, (await getUserStat(client, existing.rival_id, 'total_game')) - 1),
            win: Math.max(0, (await getUserStat(client, existing.rival_id, 'win')) - 1),
          }).eq('user_id', existing.rival_id);
        }

        // Apply new result points
        await updatePoints(client, { ...existing, ...updates });
      }
    }

    const { data, error } = await client
      .from('game_record')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`更新失败: ${error.message}`);

    return NextResponse.json({ success: true, record: data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '操作失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function getUserPoint(client: ReturnType<typeof getSupabaseClient>, userId: string): Promise<number> {
  const { data, error } = await client
    .from('users')
    .select('point')
    .eq('user_id', userId)
    .single();
  if (error) throw new Error(`查询积分失败: ${error.message}`);
  return data.point;
}

async function getUserStat(client: ReturnType<typeof getSupabaseClient>, userId: string, stat: string): Promise<number> {
  const { data, error } = await client
    .from('users')
    .select(stat)
    .eq('user_id', userId)
    .single();
  if (error) throw new Error(`查询统计失败: ${error.message}`);
  return Number((data as unknown as Record<string, number>)[stat]);
}

async function updatePoints(
  client: ReturnType<typeof getSupabaseClient>,
  record: { initiator_id: string; rival_id: string; result: string | null }
) {
  if (record.result === '胜利') {
    // Winner (initiator) gets +10
    const { data: winnerData, error: winnerError } = await client
      .from('users')
      .select('point, total_game, win')
      .eq('user_id', record.initiator_id)
      .single();
    if (winnerError) throw new Error(`查询失败: ${winnerError.message}`);
    
    await client
      .from('users')
      .update({
        point: winnerData.point + 10,
        total_game: winnerData.total_game + 1,
        win: winnerData.win + 1,
      })
      .eq('user_id', record.initiator_id);

    // Loser (rival) gets -5
    const { data: loserData, error: loserError } = await client
      .from('users')
      .select('point, total_game, lose')
      .eq('user_id', record.rival_id)
      .single();
    if (loserError) throw new Error(`查询失败: ${loserError.message}`);

    await client
      .from('users')
      .update({
        point: Math.max(0, loserData.point - 5),
        total_game: loserData.total_game + 1,
        lose: loserData.lose + 1,
      })
      .eq('user_id', record.rival_id);
  } else if (record.result === '失败') {
    // Loser (initiator) gets -5
    const { data: loserData, error: loserError } = await client
      .from('users')
      .select('point, total_game, lose')
      .eq('user_id', record.initiator_id)
      .single();
    if (loserError) throw new Error(`查询失败: ${loserError.message}`);

    await client
      .from('users')
      .update({
        point: Math.max(0, loserData.point - 5),
        total_game: loserData.total_game + 1,
        lose: loserData.lose + 1,
      })
      .eq('user_id', record.initiator_id);

    // Winner (rival) gets +10
    const { data: winnerData, error: winnerError } = await client
      .from('users')
      .select('point, total_game, win')
      .eq('user_id', record.rival_id)
      .single();
    if (winnerError) throw new Error(`查询失败: ${winnerError.message}`);

    await client
      .from('users')
      .update({
        point: winnerData.point + 10,
        total_game: winnerData.total_game + 1,
        win: winnerData.win + 1,
      })
      .eq('user_id', record.rival_id);
  }
}
