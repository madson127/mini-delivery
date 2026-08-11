import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// 🛡️ SEC-001: Inicialização Segura. Sem chaves expostas no código.
// Usa a Service Role Key para ter privilégios administrativos no Webhook.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseServiceKey) {
  console.error("FATAL: Variável SUPABASE_SERVICE_ROLE_KEY não configurada no Webhook.");
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    
    // O Mercado Pago envia notificações de vários tipos.
    const action = body.action || body.type;
    const paymentId = body.data?.id || body.id;

    if (!paymentId || (action !== 'payment.created' && action !== 'payment.updated' && action !== 'payment')) {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    // 🛡️ CORREÇÃO CRÍTICA: Uso do supabaseAdmin para conseguir ler os tokens ignorando o RLS.
    // ⚠️ ALERTA ARQUITETURAL: Esse loop precisa ser otimizado no futuro para evitar Rate Limit.
    const { data: profiles } = await supabaseAdmin
      .from('profiles')
      .select('id, mp_access_token')
      .not('mp_access_token', 'is', null) // Traz apenas quem tem token para poupar memória
      .neq('mp_access_token', '');

    if (!profiles || profiles.length === 0) {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    let paymentData: any = null;

    // Tenta consultar o pagamento usando o token de cada lojista
    for (const p of profiles) {
      try {
        const res = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
          headers: { 'Authorization': `Bearer ${p.mp_access_token.trim()}` }
        });
        
        if (res.ok) {
          const json = await res.json();
          if (json && json.id) {
            paymentData = json;
            break; // Achou o pagamento! Interrompe o loop imediatamente.
          }
        }
      } catch (e) {
        // Ignora e tenta o próximo
      }
    }

    if (!paymentData) {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    // Verifica se o pagamento foi aprovado
    if (paymentData.status === 'approved') {
      const orderId = paymentData.external_reference; // ID do pedido que salvamos no banco
      
      if (orderId) {
        // ✅ Atualiza o pedido usando o supabaseAdmin para garantir que o RLS não bloqueie
        const { error: updateError } = await supabaseAdmin
          .from('orders')
          .update({ status: 'Preparando' })
          .eq('id', Number(orderId));

        if (updateError) {
           console.error("[DB_UPDATE_ERROR]: Falha ao atualizar pedido via Webhook:", updateError);
        }
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err: any) {
    console.error("Erro no Webhook Multi-Tenant:", err);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}