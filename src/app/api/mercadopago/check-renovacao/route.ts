import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const externalReference = searchParams.get('externalReference');

  try {
    const { data: config } = await supabaseAdmin
      .from('platform_settings')
      .select('value')
      .eq('key', 'mp_master_token')
      .single();

    const masterMpToken = config?.value.trim();

    // Busca no Mercado Pago
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/search?external_reference=${externalReference}`, {
      headers: { 'Authorization': `Bearer ${masterMpToken}` }
    });

    const mpData = await mpRes.json();
    const payment = mpData.results?.[0];

    if (payment && payment.status === 'approved') {
        // Lógica de liberar lojista aqui
        return NextResponse.json({ status: 'approved' });
    }

    return NextResponse.json({ status: 'pending' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}