import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gheljymzstlxpqbeukkd.supabase.co';
// 🛡️ SEC-001 CORRIGIDO: Remoção da ANON_KEY. Uso exclusivo da SERVICE_ROLE_KEY.
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''; 

if (!supabaseServiceKey) {
  console.error("FATAL: Variável SUPABASE_SERVICE_ROLE_KEY não configurada no servidor.");
}

// Cliente Admin: Tem permissão para ler tokens de lojistas sem expor o banco ao público
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get('orderId');
    const lojaSlug = searchParams.get('lojaSlug');

    if (!orderId || !lojaSlug) {
      return NextResponse.json({ error: "Parâmetros faltando" }, { status: 400 });
    }

    // 🛡️ CORREÇÃO CRÍTICA: Busca Otimizada e Segura
    // O banco filtra diretamente o e-mail pelo slug, evitando baixar todos os usuários para a memória
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('email, mp_access_token')
      .ilike('email', `${lojaSlug}@%`)
      .limit(1);

    const matched = profiles?.[0];

    if (profileError || !matched || !matched.mp_access_token) {
      return NextResponse.json({ error: "Token não configurado ou loja não encontrada" }, { status: 400 });
    }

    const token = String(matched.mp_access_token).trim();

    // Consulta pagamentos no Mercado Pago pela external_reference (ID do pedido)
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/search?external_reference=${orderId}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!mpRes.ok) {
       throw new Error("Falha na comunicação com o gateway Mercado Pago.");
    }

    const mpData = await mpRes.json();
    const payment = mpData.results?.[0];

    if (payment && payment.status === 'approved') {
      // Atualiza o pedido no banco para Preparando (Garantido pelo supabaseAdmin)
      const { error: updateError } = await supabaseAdmin
        .from('orders')
        .update({ status: 'Preparando' })
        .eq('id', Number(orderId));

      if (updateError) {
         console.error("[DB_UPDATE_ERROR]:", updateError);
         return NextResponse.json({ error: "Falha ao registrar aprovação no sistema." }, { status: 500 });
      }

      return NextResponse.json({ status: 'approved' }, { status: 200 });
    }

    return NextResponse.json({ status: payment?.status || 'pending' }, { status: 200 });
  } catch (err: any) {
    // 🛡️ CORREÇÃO DE PRIVACIDADE: Ocultamos a mensagem de erro original do frontend
    console.error("[MP_CHECK_ERROR]:", err);
    return NextResponse.json({ error: "Erro interno ao verificar o pagamento." }, { status: 500 });
  }
}