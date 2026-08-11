import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
// 🛡️ SEC-001 CORRIGIDO: Chave de Serviço estrita. Sem fallback para chave pública (ANON_KEY).
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseServiceKey) {
  console.error("FATAL: Variável SUPABASE_SERVICE_ROLE_KEY não configurada no servidor.");
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: Request) {
  try {
    const { orderId, action, phone, payload } = await req.json();

    if (!orderId || !action || !phone) {
      return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
    }

    // ✅ CORREÇÃO APLICADA: Forçar a conversão de orderId para Number
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('id, phone, status, chat_history')
      .eq('id', Number(orderId))
      .single();

    if (orderError || !order) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    
    if (order.phone !== phone) return NextResponse.json({ error: "Acesso negado. Este pedido pertence a outro cliente." }, { status: 403 });

    if (action === 'cancel') {
      if (order.status !== 'Pendente') return NextResponse.json({ error: "Apenas pedidos pendentes podem ser cancelados." }, { status: 400 });
      await supabaseAdmin.from('orders').update({ status: 'Recusado' }).eq('id', Number(orderId));
      return NextResponse.json({ success: true, newStatus: 'Recusado' });
    }

    if (action === 'confirm') {
      if (order.status !== 'Saiu para Entrega') return NextResponse.json({ error: "O pedido ainda não saiu para entrega." }, { status: 400 });
      await supabaseAdmin.from('orders').update({ status: 'Entregue' }).eq('id', Number(orderId));
      return NextResponse.json({ success: true, newStatus: 'Entregue' });
    }

    if (action === 'chat') {
      const text = payload?.text;
      if (!text) return NextResponse.json({ error: "Mensagem vazia." }, { status: 400 });
      const newMsg = { sender: 'client', text: text.substring(0, 500), time: new Date().toISOString() };
      
      const updatedHistory = [...(order.chat_history || []), newMsg];
      await supabaseAdmin.from('orders').update({ chat_history: updatedHistory }).eq('id', Number(orderId));
      
      return NextResponse.json({ success: true, chat_history: updatedHistory });
    }

    return NextResponse.json({ error: "Ação desconhecida." }, { status: 400 });

  } catch (err) {
    return NextResponse.json({ error: "Erro interno do servidor." }, { status: 500 });
  }
}