import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// ⚠️ SEC-001: Uso de Chave Administrativa no Servidor
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gheljymzstlxpqbeukkd.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''; 

// Cliente Admin: Tem permissão para ler tokens de lojistas protegidos pelo RLS
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { transactionAmount, description, externalReference, payerName, payerPhone, lojaSlug } = body;

    if (!lojaSlug || !transactionAmount || !externalReference) {
      return NextResponse.json({ error: "Parâmetros de pagamento inválidos ou loja não identificada." }, { status: 400 });
    }

    // 🛡️ CORREÇÃO CRÍTICA: Busca Otimizada e Segura no Banco
    // O banco filtra diretamente o e-mail pelo slug, evitando baixar todos os usuários para a memória
    const { data: profiles, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('email, mp_access_token')
      .ilike('email', `${lojaSlug}@%`)
      .limit(1);

    const matched = profiles?.[0];

    if (profileError || !matched || !matched.mp_access_token) {
      return NextResponse.json({ error: "Configuração de pagamento indisponível para esta loja." }, { status: 400 });
    }

    const accessToken = String(matched.mp_access_token).trim();
    const phoneClean = String(payerPhone || '').replace(/\D/g, '');

    const mpPayload = {
      transaction_amount: Number(transactionAmount),
      description: description || 'Pedido Delivery',
      payment_method_id: 'pix',
      external_reference: String(externalReference),
      payer: {
        email: 'cliente@delivery.com', // Mantido estático conforme arquitetura original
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
        // 🛡️ CORREÇÃO ARQUITETURAL: Idempotência Real. 
        // Impede a geração de múltiplos PIX para o mesmo pedido em caso de retentativas.
        'X-Idempotency-Key': `pix-order-${externalReference}`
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
      // Oculta o erro detalhado da rede para segurança (registra apenas no console do servidor)
      console.error("[MP_API_ERROR]:", mpData);
      return NextResponse.json({ error: "Falha na comunicação com a processadora de pagamentos." }, { status: mpRes.status });
    }

    return NextResponse.json(mpData, { status: 200 });
  } catch (err: any) {
    console.error("[PIX_GENERATION_ERROR]:", err);
    return NextResponse.json({ error: "Erro interno do servidor ao gerar pagamento." }, { status: 500 });
  }
}