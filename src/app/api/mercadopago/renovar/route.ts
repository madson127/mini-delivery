import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.log("DEBUG BODY:", body); // Verifique no log do servidor se planAmount está chegando
    const { storeUserId, planAmount, planName } = body;

    const { data: config } = await supabaseAdmin
      .from('platform_settings')
      .select('value')
      .eq('key', 'mp_master_token')
      .single();

    if (!config || !config.value || config.value.trim().length < 10) {
      return NextResponse.json({ error: "Token não configurado ou inválido no banco." }, { status: 500 });
    }

    const masterMpToken = config.value.trim();
    
    // Payload validado
    const amount = parseFloat(planAmount);
    if (!amount) return NextResponse.json({ error: "Valor do plano inválido." }, { status: 400 });

    const mpPayload = {
      transaction_amount: amount,
      description: `Mensalidade ${planName || 'Plano'}`,
      payment_method_id: 'pix',
      external_reference: `sub-${storeUserId}-${Date.now()}`,
      payer: { email: 'lojista@delivery.com' } // Garantimos o e-mail
    };

    const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${masterMpToken}`, 
        'Content-Type': 'application/json',
        'X-Idempotency-Key': `sub-${storeUserId}-${Date.now()}` 
      },
      body: JSON.stringify(mpPayload)
    });

    const mpData = await mpRes.json();
    console.log("DEBUG MP RESPONSE:", mpData);

    if (!mpRes.ok) return NextResponse.json({ error: mpData.message }, { status: mpRes.status });

    return NextResponse.json(mpData);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}