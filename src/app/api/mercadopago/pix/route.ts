import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''; 

if (!supabaseServiceKey) {
  console.error("FATAL: Variável SUPABASE_SERVICE_ROLE_KEY não configurada no servidor.");
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { transactionAmount, payerName, payerPhone, lojaSlug, storeUserId, deliveryType, address, deliveryFee, items } = body;

    if (!transactionAmount || !items || items.length === 0) {
      return NextResponse.json({ error: "Parâmetros de pagamento ou itens inválidos." }, { status: 400 });
    }

    let matched = null;

    // 1. Tenta buscar pelo ID exato da loja
    if (storeUserId) {
      const { data } = await supabaseAdmin
        .from('profiles')
        .select('id, email, mp_access_token')
        .eq('id', storeUserId)
        .maybeSingle();
      matched = data;
    }

    // 2. Busca flexível por slug
    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from('profiles')
      .select('id, email, mp_access_token');

    if (profilesError) {
      return NextResponse.json({ error: `Erro ao consultar perfis: ${profilesError.message}` }, { status: 400 });
    }

    if (!matched && lojaSlug) {
      const cleanTargetSlug = String(lojaSlug).toLowerCase().replace(/[^a-z0-9]/g, '');

      matched = profiles?.find(p => {
        if (!p.email) return false;
        const profileSlug = p.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
        return profileSlug === cleanTargetSlug || profileSlug.startsWith(cleanTargetSlug) || cleanTargetSlug.startsWith(profileSlug);
      });
    }

    // Se continuar sem achar, pega o primeiro perfil do banco como teste de fallback automático
    if (!matched && profiles && profiles.length > 0) {
      matched = profiles[0];
    }

    if (!matched) {
      return NextResponse.json({ 
        error: `Debug - Slug recebido: '${lojaSlug}', ID recebido: '${storeUserId}'. Total de perfis no banco: ${profiles?.length || 0}` 
      }, { status: 400 });
    }

    if (!matched.mp_access_token || String(matched.mp_access_token).trim() === '') {
      return NextResponse.json({ error: `A loja (${matched.email}) está sem o Token do Mercado Pago cadastrado.` }, { status: 400 });
    }

    const storeSlugToUse = matched.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');

    const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc('criar_pedido_seguro', {
      p_store_slug: storeSlugToUse,
      p_customer_name: payerName || 'Cliente',
      p_customer_phone: payerPhone || '',
      p_delivery_type: deliveryType || 'entrega',
      p_address: address || 'Endereço não informado',
      p_delivery_fee: Number(deliveryFee || 0),
      p_items: items
    });

    if (rpcError || !rpcData || rpcData.length === 0) {
      return NextResponse.json({ error: rpcError?.message || "Erro ao criar pedido no banco de dados." }, { status: 400 });
    }

    const orderId = rpcData[0].order_id;
    const accessToken = String(matched.mp_access_token).trim();
    const phoneClean = String(payerPhone || '').replace(/\D/g, '');

    const mpPayload = {
      transaction_amount: Number(transactionAmount),
      description: `Pedido #${orderId}`,
      payment_method_id: 'pix',
      external_reference: String(orderId),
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
        'X-Idempotency-Key': `pix-order-${orderId}`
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
      await supabaseAdmin.from('orders').update({ status: 'Recusado' }).eq('id', orderId);
      const realErrorMsg = mpData.message || (mpData.cause && mpData.cause[0]?.description) || JSON.stringify(mpData);
      return NextResponse.json({ error: `Mercado Pago: ${realErrorMsg}` }, { status: mpRes.status });
    }

    return NextResponse.json({ ...mpData, orderId }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: `Erro interno: ${err.message || 'Desconhecido'}` }, { status: 500 });
  }
}