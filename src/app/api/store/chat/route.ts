import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''; 

if (!supabaseServiceKey) {
  console.error("FATAL: Variável SUPABASE_SERVICE_ROLE_KEY não configurada no servidor.");
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

const sanitizeInput = (str: string): string => {
  if (!str) return '';
  return str.replace(/[<>&"'`]/g, (char) => {
    const map: { [key: string]: string } = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#x27;', '`': '&#x60;' };
    return map[char] || char;
  }).trim();
};

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { orderId, message } = body;

    if (!orderId || !message || !message.trim()) {
      return NextResponse.json({ error: "Dados do chat inválidos." }, { status: 400 });
    }

    // Busca o histórico atual do pedido usando service_role (bypassa RLS)
    const { data: order, error: fetchError } = await supabaseAdmin
      .from('orders')
      .select('chat_history')
      .eq('id', orderId)
      .single();

    if (fetchError || !order) {
      return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
    }

    const newMsg = {
      sender: 'client' as const,
      text: sanitizeInput(message),
      time: new Date().toISOString()
    };

    const updatedHistory = [...(order.chat_history || []), newMsg];

    // Atualiza o histórico no banco de forma segura
    const { error: updateError } = await supabaseAdmin
      .from('orders')
      .update({ chat_history: updatedHistory })
      .eq('id', orderId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, chat_history: updatedHistory }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: `Erro interno: ${err.message || 'Desconhecido'}` }, { status: 500 });
  }
}