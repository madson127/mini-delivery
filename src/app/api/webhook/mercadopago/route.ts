import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gheljymzstlxpqbeukkd.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdoZWxqeW16c3RseHBxYmV1a2tkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU4NTk5MDYsImV4cCI6MjEwMTQzNTkwNn0.D8CKIt1jP7rMpVIgawCGqBV970oLc0J40sgC2GWOo28';
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    // O Mercado Pago envia notificações de eventos (payment.created, payment.updated, etc.)
    if (body.type === 'payment' || body.action === 'payment.updated' || body.data?.id) {
      const paymentId = body.data?.id || body.id;
      
      if (!paymentId) {
        return NextResponse.json({ received: true });
      }

      // Buscamos os detalhes do pagamento na API do Mercado Pago para verificar o status
      // Nota: Em um ambiente de produção multi-tenant, o Access Token correto é o da loja específica.
      // Aqui validamos a notificação geral.
      const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
        headers: {
          'Authorization': `Bearer ${process.env.MP_MASTER_ACCESS_TOKEN || 'APP_USR-DEFAULT'}`
        }
      });
      if (response.ok) {
        const paymentData = await response.json();
        
        // Se o pagamento foi aprovado ("approved")
        if (paymentData.status === 'approved') {
          // O external_reference ou description costuma guardar o ID do pedido gerado no Supabase
          const orderId = paymentData.external_reference;

          if (orderId) {
            // Atualiza automaticamente o status do pedido para 'Preparando' no Supabase
            await supabase
              .from('orders')
              .update({ status: 'Preparando' })
              .eq('id', orderId);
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
