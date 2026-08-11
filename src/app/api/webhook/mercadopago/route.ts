import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// 🛡️ SEC-002: Sem chaves hardcoded. Uso da Chave Mestra para ignorar RLS no Webhook
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseServiceKey) {
  console.error("FATAL: SUPABASE_SERVICE_ROLE_KEY ausente no Webhook.");
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // O Mercado Pago envia notificações de eventos
    if (body.type === 'payment' || body.action === 'payment.updated' || body.data?.id) {
      const paymentId = body.data?.id || body.id;
      
      if (!paymentId) {
        return NextResponse.json({ received: true });
      }

      // Validamos o status do pagamento na API do MP
      const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
        headers: {
          'Authorization': `Bearer ${process.env.MP_MASTER_ACCESS_TOKEN || 'APP_USR-DEFAULT'}`
        }
      });

      if (response.ok) {
        const paymentData = await response.json();
        
        // Se o pagamento foi aprovado
        if (paymentData.status === 'approved') {
          const orderId = paymentData.external_reference;

          if (orderId) {
            // ✅ Usa supabaseAdmin para garantir a atualização, ignorando o RLS
            const { error: updateError } = await supabaseAdmin
              .from('orders')
              .update({ status: 'Preparando' })
              .eq('id', orderId);

            if (updateError) {
              console.error("[WEBHOOK_DB_ERROR]: Falha ao atualizar pedido:", updateError);
            }
          }
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Erro no webhook do Mercado Pago:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}