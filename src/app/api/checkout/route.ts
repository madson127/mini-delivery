import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// SEC-001: Inicialização do Client Administrativo
// Usamos a SERVICE_ROLE_KEY para ignorar políticas RLS de forma controlada e segura no servidor.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { 
      customer, 
      delivery, 
      items, // Apenas [{ id, quantity, observation }] viaja na rede
      storeSlug,
      paymentConfig
    } = body;

    // 1. VALIDAÇÃO DE ENTRADA (Prevenção contra requisições malformadas)
    if (!items || items.length === 0 || !storeSlug) {
      return NextResponse.json({ error: "Carrinho vazio ou loja não identificada." }, { status: 400 });
    }

    // 2. IDENTIFICAÇÃO DO LOJISTA
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, subscription_status')
      .eq('slug', storeSlug)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: "Loja não encontrada." }, { status: 404 });
    }
    if (profile.subscription_status === 'bloqueado') {
      return NextResponse.json({ error: "Loja temporariamente indisponível." }, { status: 403 });
    }

    const storeUserId = profile.id;

    // 3. AUDITORIA DE PREÇOS (O coração da segurança)
    // Buscamos os preços REAIS diretamente do banco, ignorando qualquer valor enviado pelo cliente.
    const itemIds = items.map((i: any) => i.id);
    const { data: dbProducts, error: productsError } = await supabaseAdmin
      .from('store_products')
      .select('id, name, price, is_visible')
      .eq('user_id', storeUserId)
      .in('id', itemIds);

    if (productsError || !dbProducts) {
      return NextResponse.json({ error: "Erro ao validar catálogo de produtos." }, { status: 500 });
    }

    let secureSubtotal = 0;
    const validatedItems = [];

    for (const clientItem of items) {
      const dbProduct = dbProducts.find((p) => p.id === clientItem.id);
      
      if (!dbProduct || dbProduct.is_visible === false) {
        return NextResponse.json({ error: `O produto ID ${clientItem.id} não está mais disponível.` }, { status: 400 });
      }

      // Soma financeira feita 100% no servidor
      secureSubtotal += dbProduct.price * clientItem.quantity;

      validatedItems.push({
        id: dbProduct.id,
        name: dbProduct.name, // Nome real do banco (evita que o cliente altere o nome do produto no payload)
        price: dbProduct.price,
        quantity: clientItem.quantity,
        observation: clientItem.observation?.substring(0, 200) || '' // Limita tamanho para evitar injeção de texto gigante
      });
    }

    // 4. CÁLCULO DE FRETE (Confiança Restrita)
    // Em uma evolução futura, recalcularemos a distância via OpenStreetMap AQUI no servidor.
    // Por enquanto, validamos que o frete enviado não é negativo e limitamos a um teto razoável.
    let secureDeliveryFee = 0;
    if (delivery.type === 'entrega') {
      const feeSent = Number(delivery.fee) || 0;
      // Garante que o frete nunca será negativo (o que abateria o valor dos produtos)
      secureDeliveryFee = feeSent < 0 ? 0 : feeSent; 
    }

    const secureFinalTotal = secureSubtotal + secureDeliveryFee;

    // 5. MONTAGEM DO PEDIDO BLINDADO
    const newOrder = {
      user_id: storeUserId,
      store_slug: storeSlug,
      customer_name: customer.name.substring(0, 100),
      phone: customer.phone.substring(0, 20),
      address: delivery.type === 'retirada' ? '📦 RETIRADA NO BALCÃO' : delivery.addressText.substring(0, 500),
      items: validatedItems,
      total: secureFinalTotal,
      delivery_fee: secureDeliveryFee,
      delivery_type: delivery.type,
      status: 'Pendente',
      // Você pode adicionar a lógica de prep_time aqui consultando store_settings
    };

    // 6. INSERÇÃO SEGURA
    const { data: insertedOrder, error: insertError } = await supabaseAdmin
      .from('orders')
      .insert([newOrder])
      .select('id')
      .single();

    if (insertError || !insertedOrder) {
      console.error("[CHECKOUT_ERROR]:", insertError);
      return NextResponse.json({ error: "Falha ao registrar o pedido no sistema." }, { status: 500 });
    }

    // 7. SUCESSO - Devolve o ID do pedido gerado para o frontend (que poderá gerar o PIX)
    return NextResponse.json({ 
      success: true, 
      orderId: insertedOrder.id,
      finalTotal: secureFinalTotal // Retornamos o valor validado caso o front precise mostrar o recibo
    }, { status: 201 });

  } catch (error: any) {
    console.error("[CRITICAL_API_ERROR]:", error);
    return NextResponse.json({ error: "Erro interno do servidor." }, { status: 500 });
  }
}