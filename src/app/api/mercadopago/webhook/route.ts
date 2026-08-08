import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gheljymzstlxpqbeukkd.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdoZWxqeW16c3RseHBxYmV1a2tkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU4NTk5MDYsImV4cCI6MjEwMTQzNTkwNn0.D8CKIt1jP7rMpVIgawCGqBV970oLc0J40sgC2GWOo28';
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    
    // O Mercado Pago envia notificações de vários tipos. Queremos apenas eventos de pagamento.
    const action = body.action || body.type;
    const paymentId = body.data?.id || body.id;

    if (!paymentId || (action !== 'payment.created' && action !== 'payment.updated' && action !== 'payment')) {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    // Como o token varia por lojista, precisamos buscar em todos os perfis qual deles possui o token válido para consultar esse pagamento,
    // ou consultar diretamente usando o token do perfil correspondente. Para simplificar e garantir, buscamos todos os tokens cadastrados.
    const { data: profiles } = await supabase.from('profiles').select('id, mp_access_token');
    
    if (!profiles) {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    let paymentData: any = null;
    let matchedToken = '';

    // Tenta consultar o pagamento usando o token de cada lojista até achar o correto
    for (const p of profiles) {
      if (!p.mp_access_token) continue;
      try {
        const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
          headers: { 'Authorization': `Bearer ${p.mp_access_token.trim()}` }
        });
        if (res.ok) {
          const json = await res.json();
          if (json && json.id) {
            paymentData = json;
            matchedToken = p.mp_access_token.trim();
            break;
          }
        }
      } catch (e) {
        // Continua testando o próximo se houver falha
      }
    }

    if (!paymentData) {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    // Verifica se o pagamento foi aprovado
    if (paymentData.status === 'approved') {
      const orderId = paymentData.external_reference; // ID do pedido que salvamos no banco
      
      if (orderId) {
        // Atualiza o pedido no Supabase para 'Preparando'
        await supabase
          .from('orders')
          .update({ status: 'Preparando' })
          .eq('id', Number(orderId));
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err: any) {
    console.error("Erro no Webhook:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
