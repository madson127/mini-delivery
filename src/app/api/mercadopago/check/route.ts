import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gheljymzstlxpqbeukkd.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdoZWxqeW16c3RseHBxYmV1a2tkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU4NTk5MDYsImV4cCI6MjEwMTQzNTkwNn0.D8CKIt1jP7rMpVIgawCGqBV970oLc0J40sgC2GWOo28';
const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('orderId');
    const lojaSlug = searchParams.get('lojaSlug');

    if (!orderId || !lojaSlug) {
      return NextResponse.json({ error: "Parâmetros faltando" }, { status: 400 });
    }

    // Busca o token do lojista
    const { data: profiles } = await supabase.from('profiles').select('email, mp_access_token');
    const matched = profiles?.find((p: any) => {
      if (!p.email) return false;
      return p.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') === lojaSlug.toLowerCase();
    });

    if (!matched || !matched.mp_access_token) {
      return NextResponse.json({ error: "Token não configurado" }, { status: 400 });
    }

    const token = String(matched.mp_access_token).trim();

    // Consulta pagamentos no Mercado Pago pela external_reference (ID do pedido)
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/search?external_reference=${orderId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const mpData = await mpRes.json();
    const payment = mpData.results?.[0];

    if (payment && payment.status === 'approved') {
      // Atualiza o pedido no banco para Preparando
      await supabase.from('orders').update({ status: 'Preparando' }).eq('id', Number(orderId));
      return NextResponse.json({ status: 'approved' }, { status: 200 });
    }

    return NextResponse.json({ status: payment?.status || 'pending' }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
