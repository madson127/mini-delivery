import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gheljymzstlxpqbeukkd.supabase.co';
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdoZWxqeW16c3RseHBxYmV1a2tkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU4NTk5MDYsImV4cCI6MjEwMTQzNTkwNn0.D8CKIt1jP7rMpVIgawCGqBV970oLc0J40sgC2GWOo28';
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json().catch(() => ({}));
    const { transactionAmount, description, externalReference, payerName, payerPhone, lojaSlug } = body;

    if (!lojaSlug) {
      return NextResponse.json({ error: "Loja não identificada na requisição." }, { status: 400 });
    }

    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('email, mp_access_token');

    if (profileError || !profiles) {
      return NextResponse.json({ error: "Erro ao consultar dados no banco." }, { status: 400 });
    }

    const matched = profiles.find((p: any) => {
      if (!p.email) return false;
      const slugCalc = p.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
      return slugCalc === lojaSlug.toLowerCase();
    });

    if (!matched || !matched.mp_access_token) {
      return NextResponse.json({ error: "Token do Mercado Pago não configurado para esta loja." }, { status: 400 });
    }

    const accessToken = String(matched.mp_access_token).trim();
    const phoneClean = String(payerPhone || '').replace(/\D/g, '');

    const mpPayload = {
      transaction_amount: Number(transactionAmount),
      description: description || 'Pedido Delivery',
      payment_method_id: 'pix',
      external_reference: String(externalReference),
      payer: {
        email: 'cliente@delivery.com',
        first_name: payerName || 'Cliente',
        phone: {
          area_code: phoneClean.length >= 10 ? phoneClean.substring(0, 2) : '91',
          number: phoneClean.length >= 10 ? phoneClean.substring(2) : '999999999'
        }
      }
    };

    const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + accessToken,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': 'pix-' + externalReference + '-' + Date.now()
      },
      body: JSON.stringify(mpPayload)
    });

    const responseText = await mpRes.text();
    let mpData;
    try {
      mpData = responseText ? JSON.parse(responseText) : {};
    } catch (e) {
      mpData = { message: responseText };
    }

    if (!mpRes.ok) {
      return NextResponse.json({ error: mpData.message || mpData.error || "Erro gerado pelo Mercado Pago." }, { status: mpRes.status });
    }

    return NextResponse.json(mpData, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Erro interno do servidor." }, { status: 500 });
  }
}
