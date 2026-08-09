import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: Request) {
  try {
    const { orderId, storeUserId, customerName, rating, comment, phone } = await req.json();

    // 🛡️ VALIDAÇÃO DE SEGURANÇA: Somente quem pediu pode avaliar, e só se estiver entregue!
    const { data: order } = await supabaseAdmin.from('orders').select('id, phone, status').eq('id', orderId).single();
    if (!order || order.phone !== phone) return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    if (order.status !== 'Entregue') return NextResponse.json({ error: "Apenas pedidos entregues podem ser avaliados." }, { status: 400 });

    const safeComment = comment ? comment.substring(0, 500) : '';
    const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));

    // Verifica se já avaliou para fazer UPDATE, senão faz INSERT
    const { data: existing } = await supabaseAdmin.from('store_reviews').select('id').eq('order_id', orderId).single();

    if (existing) {
      await supabaseAdmin.from('store_reviews').update({ rating: safeRating, comment: safeComment }).eq('id', existing.id);
    } else {
      await supabaseAdmin.from('store_reviews').insert([{
        order_id: orderId,
        store_user_id: storeUserId,
        customer_name: customerName.substring(0, 100),
        rating: safeRating,
        comment: safeComment
      }]);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: "Erro interno ao salvar avaliação." }, { status: 500 });
  }
}