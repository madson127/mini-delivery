"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { StoreProfile, MenuItem, CartItem, Order, Review, ToastMessage } from '../types';

import { MarketplaceView } from '../components/MarketplaceView';
import { StoreView } from '../components/StoreView';
import { CartDrawer } from '../components/CartDrawer';
import { OrderTracking } from '../components/OrderTracking';
import { AuthModal } from '../components/AuthModal';

const MAX_TEXT_LENGTH = 500;
const MAX_NAME_LENGTH = 100;
const MAX_OBSERVATION_LENGTH = 200;

const sanitizeInput = (str: string): string => {
  if (!str) return '';
  return str.replace(/[<>&"'`]/g, (char) => {
    const map: { [key: string]: string } = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#x27;', '`': '&#x60;' };
    return map[char] || char;
  }).trim();
};

const sanitizeCep = (cep: string): string => cep.replace(/\D/g, '').slice(0, 8);

const calculateDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export default function AppRoot() {
  const [currentStoreSlug, setCurrentStoreSlug] = useState<string | null>(null);
  const [stores, setStores] = useState<StoreProfile[]>([]);
  const [loadingStores, setLoadingStores] = useState(true);

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true); 
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);
  
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [clientSession, setClientSession] = useState<{ name: string; phone: string; email: string } | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCpf, setCustomerCpf] = useState('');
  const [deliveryType, setDeliveryType] = useState<'entrega' | 'retirada'>('entrega');
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('Castanhal');
  const [state, setState] = useState('PA');
  const [formErrors, setFormErrors] = useState<{ [key: string]: boolean }>({});
  
  const [paymentLocation, setPaymentLocation] = useState<'site' | 'entrega'>('entrega');
  const [paymentMethod, setPaymentMethod] = useState<'PIX' | 'Cartão' | 'Dinheiro'>('PIX');
  const [showPixQR, setShowPixQR] = useState(false);
  const [storePixKey, setStorePixKey] = useState('chave-pix-padrao@email.com');
  const [paymentTypeConfig, setPaymentTypeConfig] = useState<'pix_direto' | 'mercadopago'>('pix_direto');
  const [mpQrCodeData, setMpQrCodeData] = useState<{ qr_code: string; qr_code_base64: string; ticket_url: string } | null>(null);
  
  const [isGeneratingMpPix, setIsGeneratingMpPix] = useState(false);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [openChatId, setOpenChatId] = useState<number | null>(null);
  const [chatMessage, setChatMessage] = useState('');

  const [customStoreName, setCustomStoreName] = useState<string>("Égua da Fome");
  const [storeImageUrl, setStoreImageUrl] = useState<string | null>(null);
  const [storeIsOpen, setStoreIsOpen] = useState<boolean>(true);
  const [storeDeliveryEstimate, setStoreDeliveryEstimate] = useState<string>("35-45 min");
  const [storeRating, setStoreRating] = useState<number>(4.8);
  const [storeReviewsCount, setStoreReviewsCount] = useState<number>(0);
  const [storeUserId, setStoreUserId] = useState<string | null>(null);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [existingReviewsMap, setExistingReviewsMap] = useState<{ [orderId: number]: Review }>({});
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [selectedOrderForReview, setSelectedOrderForReview] = useState<Order | null>(null);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const [storeLat, setStoreLat] = useState<number>(-1.2963);
  const [storeLng, setStoreLng] = useState<number>(-47.9292);
  const [baseFee, setBaseFee] = useState<number>(6.00);
  const [baseKm, setBaseKm] = useState<number>(3.00);
  const [extraKmFee, setExtraKmFee] = useState<number>(1.00);
  
  const [deliveryFee, setDeliveryFee] = useState<number>(6.00);
  const [calculatedKm, setCalculatedKm] = useState<number | null>(null);
  const [isCalculatingFreight, setIsCalculatingFreight] = useState<boolean>(false);

  const [realtimeDistanceText, setRealtimeDistanceText] = useState<string>('');
  const [trackingOrderId, setTrackingOrderId] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const cartSubtotal = cart.reduce((t, i) => t + (i.price * i.quantity), 0);
  const currentDeliveryFee = deliveryType === 'retirada' ? 0 : deliveryFee;
  const finalTotal = cartSubtotal + currentDeliveryFee;
  const cartCount = cart.reduce((c, i) => c + i.quantity, 0);

  const addToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => { setToasts(prev => prev.filter(t => t.id !== id)); }, 4000);
  };

  const getStorePrepMinutes = useCallback(() => {
    const matches = storeDeliveryEstimate.match(/\d+/g);
    if (matches && matches.length > 0) return parseInt(matches[matches.length - 1], 10);
    return 45;
  }, [storeDeliveryEstimate]);

  const fetchMyLocalOrders = async () => {
    const savedClient = localStorage.getItem('@Delivery:ClientSession');
    let clientPhone = '';
    
    if (savedClient) {
      try {
        const c = JSON.parse(savedClient);
        clientPhone = c.phone ? c.phone.trim() : '';
      } catch (e) {}
    }

    const savedIdsStr = localStorage.getItem('@Delivery:MyOrderIds');
    let localAllowedIds: number[] = [];
    try {
      if (savedIdsStr) localAllowedIds = JSON.parse(savedIdsStr);
    } catch (e) {}

    if (clientPhone) {
      let query = supabase
        .from('orders')
        .select('*')
        .eq('phone', clientPhone);

      if (localAllowedIds.length > 0) {
        query = query.in('id', localAllowedIds);
      } else {
        setMyOrders([]);
        return;
      }

      const { data, error } = await query.order('id', { ascending: false });

      if (!error && data) {
        setMyOrders(data);
        return;
      }
    }

    if (localAllowedIds.length === 0) { setMyOrders([]); return; }

    const { data } = await supabase.from('orders').select('*').in('id', localAllowedIds).order('id', { ascending: false });
    if (data) setMyOrders(data);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const lojaParam = params.get('loja');
    if (lojaParam) {
      const cleanSlug = sanitizeInput(lojaParam);
      setCurrentStoreSlug(cleanSlug);
      resolveStoreAndProducts(cleanSlug);
    } else {
      fetchStores();
    }

    const savedClient = localStorage.getItem('@Delivery:ClientSession');
    if (savedClient) {
      try {
        const c = JSON.parse(savedClient);
        setClientSession(c);
        setCustomerName(c.name || '');
        setCustomerPhone(c.phone || '');
      } catch (e) {}
    }

    const savedProfile = localStorage.getItem('@Delivery:Profile');
    if (savedProfile) {
      try {
        const p = JSON.parse(savedProfile);
        if (!savedClient) {
          setCustomerName(p.customerName || ''); 
          setCustomerPhone(p.customerPhone || '');
        }
        setCustomerCpf(p.customerCpf || '');
        setCep(p.cep || ''); setStreet(p.street || ''); setNumber(p.number || ''); 
        setNeighborhood(p.neighborhood || ''); setCity(p.city || 'Castanhal'); setState(p.state || 'PA');
      } catch (e) {}
    }
    fetchMyLocalOrders();
  }, []);

  useEffect(() => {
    if (!trackingOrderId) return;
    const activeOrder = myOrders.find(o => o.id === trackingOrderId);
    if (!activeOrder) return;

    const createdAtMs = new Date(activeOrder.created_at).getTime();
    const updateElapsed = () => {
      const diff = Math.floor((Date.now() - createdAtMs) / 1000);
      setElapsedSeconds(diff >= 0 ? diff : 0);
    };

    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    return () => clearInterval(timer);
  }, [trackingOrderId, myOrders]);

  useEffect(() => {
    if (!street.trim() || !city.trim()) { setRealtimeDistanceText(''); return; }
    setRealtimeDistanceText('📍 Calculando distância...');

    const timer = setTimeout(async () => {
      try {
        const fullAddress = `${sanitizeInput(street)}, ${sanitizeInput(number) || ''}, ${sanitizeInput(neighborhood) || ''}, ${sanitizeInput(city)}, ${sanitizeInput(state)}`;
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullAddress)}`, {
          headers: { 'User-Agent': 'DeliveryApp/1.0' }
        });
        const data = await response.json();

        if (data && data.length > 0) {
          const clientLat = parseFloat(data[0].lat);
          const clientLng = parseFloat(data[0].lon);
          const km = calculateDistanceKm(storeLat, storeLng, clientLat, clientLng);
          const roundedKm = Number(km.toFixed(1));
          
          setCalculatedKm(roundedKm);
          setRealtimeDistanceText(`📍 Você está a ${roundedKm.toString().replace('.', ',')} km desta loja`);

          if (roundedKm <= baseKm) setDeliveryFee(baseFee);
          else setDeliveryFee(Number((baseFee + ((roundedKm - baseKm) * extraKmFee)).toFixed(2)));
        } else setRealtimeDistanceText('📍 Não foi possível calcular a distância exata.');
      } catch (err) {
        setRealtimeDistanceText('📍 Erro ao calcular distância.');
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [cep, street, number, neighborhood, city, state, storeLat, storeLng, baseKm, baseFee, extraKmFee]);

  // ✅ PROTEÇÃO CONTRA AVISOS DUPLOS (Realtime Listener blindado contra repetições)
  useEffect(() => {
    let isMounted = true;

    const channel = supabase.channel('client-orders-realtime')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, (payload) => {
        if (!isMounted) return;

        const updatedOrder = payload.new as Order;
        const savedIdsStr = localStorage.getItem('@Delivery:MyOrderIds');
        if (!savedIdsStr) return;
        
        let orderIds: number[] = [];
        try { orderIds = JSON.parse(savedIdsStr); } catch { return; }
        
        if (orderIds.includes(updatedOrder.id)) {
          const oldOrder = myOrders.find(o => o.id === updatedOrder.id);
          if (oldOrder && oldOrder.status === updatedOrder.status) return;

          setMyOrders(prev => prev.map(o => o.id === updatedOrder.id ? { ...o, ...updatedOrder } : o));

          if (updatedOrder.status === 'Confirmado') {
            addToast(`Pedido #${updatedOrder.id} confirmado! A cozinha começou a preparar.`, 'success');
          } else if (updatedOrder.status === 'Preparando') {
            addToast(`Opa! O preparo do pedido #${updatedOrder.id} está a todo vapor!`, 'info');
          } else if (updatedOrder.status === 'Saiu para Entrega') {
            addToast(`Pedido #${updatedOrder.id} a caminho! Prepare o apetite. 🛵`, 'success');
          } else if (updatedOrder.status === 'Entregue') {
            addToast(`Pedido #${updatedOrder.id} entregue! Bom apetite! 😋`, 'success');
          } else if (updatedOrder.status === 'Recusado') {
            addToast(`O pedido #${updatedOrder.id} foi cancelado pela loja.`, 'error');
          }
        }
      })
      .subscribe();
      
    return () => { 
      isMounted = false;
      supabase.removeChannel(channel); 
    };
  }, [myOrders]);

  const fetchStores = async () => {
    setLoadingStores(true);
    const { data: profiles } = await supabase.from('profiles').select('id, email, full_name, subscription_status').neq('email', 'madsondamasceno90@gmail.com');

    if (profiles) {
      const storeList: StoreProfile[] = [];
      const processedUserIds = new Set<string>();

      for (const p of profiles) {
        if (processedUserIds.has(p.id)) continue;
        processedUserIds.add(p.id);

        const { data: setting } = await supabase.from('store_settings').select('store_name, is_open, delivery_estimate, store_image_url').eq('user_id', p.id).maybeSingle();
        if (!setting) continue;

        const { data: storeReviews } = await supabase.from('store_reviews').select('rating').eq('store_user_id', p.id);
        
        let avgRating = 4.8;
        let countReviews = 0;
        if (storeReviews && storeReviews.length > 0) {
          countReviews = storeReviews.length;
          const sum = storeReviews.reduce((acc, r) => acc + r.rating, 0);
          avgRating = Number((sum / countReviews).toFixed(1));
        }

        const slug = p.email ? p.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') : 'loja';
        const isBlocked = p.subscription_status === 'bloqueado';

        storeList.push({
          id: p.id, email: p.email, store_name: setting?.store_name || p.full_name || 'Égua da Fome',
          is_open: isBlocked ? false : (setting?.is_open !== undefined ? setting.is_open : true),
          slug: slug, rating: avgRating, reviews_count: countReviews, delivery_time: setting?.delivery_estimate || '35-45 min',
          store_image_url: setting?.store_image_url || null 
        });
      }
      setStores(storeList);
    }
    setLoadingStores(false);
  };

  const resolveStoreAndProducts = async (slug: string) => {
    setLoadingProducts(true);
    const { data: profiles } = await supabase.from('profiles').select('id, email, subscription_status');

    if (profiles) {
      const matched = profiles.find(p => p.email && p.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') === slug);
      if (matched) {
        if (matched.email === 'madsondamasceno90@gmail.com') {
          setStoreIsOpen(false); setCustomStoreName("Página não encontrada"); setMenuItems([]); setLoadingProducts(false); return;
        }
        if (matched.subscription_status === 'bloqueado') {
          setStoreIsOpen(false); setCustomStoreName("Loja Indisponível"); setMenuItems([]); setStoreUserId(matched.id); setLoadingProducts(false); return;
        }

        setStoreUserId(matched.id);
        const { data: setting } = await supabase.from('store_settings').select('store_name, is_open, delivery_estimate, latitude, longitude, base_delivery_fee, base_delivery_km, extra_fee_per_km, payment_type, direct_pix_key, store_image_url').eq('user_id', matched.id).maybeSingle();

        if (setting) {
          if (setting.store_name) setCustomStoreName(setting.store_name);
          if (setting.is_open !== undefined) setStoreIsOpen(setting.is_open);
          if (setting.delivery_estimate) setStoreDeliveryEstimate(setting.delivery_estimate);
          if (setting.latitude) setStoreLat(Number(setting.latitude));
          if (setting.longitude) setStoreLng(Number(setting.longitude));
          if (setting.base_delivery_fee !== undefined) setBaseFee(Number(setting.base_delivery_fee));
          if (setting.base_delivery_km !== undefined) setBaseKm(Number(setting.base_delivery_km));
          if (setting.extra_fee_per_km !== undefined) setExtraKmFee(Number(setting.extra_fee_per_km));
          if (setting.payment_type) setPaymentTypeConfig(setting.payment_type);
          if (setting.direct_pix_key && setting.direct_pix_key.trim() !== "") setStorePixKey(setting.direct_pix_key);
          if (setting.store_image_url) setStoreImageUrl(setting.store_image_url);
        }

        const { data: prods } = await supabase.from('store_products').select('*').eq('user_id', matched.id);
        if (prods) setMenuItems(prods.filter(item => item.is_visible === undefined || item.is_visible === true));

        const { data: revs } = await supabase.from('store_reviews').select('*').eq('store_user_id', matched.id).order('created_at', { ascending: false });
        if (revs) {
          setReviews(revs);
          if (revs.length > 0) {
            setStoreRating(Number((revs.reduce((acc, r) => acc + r.rating, 0) / revs.length).toFixed(1)));
            setStoreReviewsCount(revs.length);
          } else {
            setStoreRating(5.0); setStoreReviewsCount(0);
          }
          const map: { [orderId: number]: Review } = {};
          revs.forEach(r => { map[r.order_id] = r; });
          setExistingReviewsMap(map);
        }
      }
    }
    setLoadingProducts(false);
  };

  const handleCepBlur = async (inputCep: string) => {
    const cleanCep = sanitizeCep(inputCep);
    if (cleanCep.length !== 8) return;
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await res.json();
      if (!data.erro) {
        if (data.logradouro) setStreet(data.logradouro);
        if (data.bairro) setNeighborhood(data.bairro);
        if (data.localidade) setCity(data.localidade);
        if (data.uf) setState(data.uf);
        handleCalculateFreight(data.logradouro, data.localidade, data.uf);
      } else addToast("CEP não encontrado.", "error");
    } catch (e) {}
  };

  const handleCalculateFreight = async (overrideStreet?: string, overrideCity?: string, overrideState?: string) => {
    const targetStreet = overrideStreet || street;
    const targetCity = overrideCity || city;
    const targetState = overrideState || state;

    if (!targetStreet.trim()) { addToast("Preencha a Rua/Avenida para calcular o frete.", "info"); return; }
    setIsCalculatingFreight(true);
    try {
      const fullAddress = `${sanitizeInput(targetStreet)}, ${sanitizeInput(number) || ''}, ${sanitizeInput(neighborhood) || ''}, ${sanitizeInput(targetCity)}, ${sanitizeInput(targetState)}`;
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullAddress)}`, { headers: { 'User-Agent': 'DeliveryApp/1.0' } });
      const data = await response.json();

      if (data && data.length > 0) {
        const clientLat = parseFloat(data[0].lat);
        const clientLng = parseFloat(data[0].lon);
        const km = calculateDistanceKm(storeLat, storeLng, clientLat, clientLng);
        setCalculatedKm(Number(km.toFixed(1)));

        if (km <= baseKm) setDeliveryFee(baseFee);
        else setDeliveryFee(Number((baseFee + ((km - baseKm) * extraKmFee)).toFixed(2)));
      } else setDeliveryFee(baseFee);
    } catch (err) {
      setDeliveryFee(baseFee);
    } finally {
      setIsCalculatingFreight(false);
    }
  };

  const handleAddToCart = (item: MenuItem) => {
    if (!storeIsOpen) { addToast("A loja está fechada no momento.", "error"); return; }
    setCart(prev => prev.find(c => c.id === item.id) ? prev.map(c => c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c) : [...prev, { ...item, quantity: 1, observation: '' }]);
  };
  const handleRemoveOne = (id: string) => setCart(prev => prev.find(c => c.id === id)?.quantity! > 1 ? prev.map(c => c.id === id ? { ...c, quantity: c.quantity - 1 } : c) : prev.filter(c => c.id !== id));
  const clearCart = () => { if(confirm("Limpar sacola?")) setCart([]); };

  const handleClearFinishedClientOrders = () => {
    if (!confirm("Remover os pedidos concluídos ou recusados da sua lista?")) return;
    const activeOrders = myOrders.filter(o => o.status !== 'Entregue' && o.status !== 'Recusado');
    localStorage.setItem('@Delivery:MyOrderIds', JSON.stringify(activeOrders.map(o => o.id)));
    setMyOrders(activeOrders);
    addToast("Histórico limpo!", "success");
  };

  const handleRemoveSingleClientOrder = (orderId: number) => {
    if (!confirm(`Remover o pedido #${orderId} da sua lista?`)) return;
    const savedIdsStr = localStorage.getItem('@Delivery:MyOrderIds');
    if (!savedIdsStr) return;
    let orderIds: number[] = [];
    try { orderIds = JSON.parse(savedIdsStr); } catch { return; }
    const updatedIds = orderIds.filter(id => id !== orderId);
    localStorage.setItem('@Delivery:MyOrderIds', JSON.stringify(updatedIds));
    setMyOrders(prev => prev.filter(o => o.id !== orderId));
    addToast("Pedido removido da lista.", "info");
  };

  const handleCancelClientOrder = async (orderId: number) => {
    const savedIdsStr = localStorage.getItem('@Delivery:MyOrderIds');
    let orderIds: number[] = [];
    try { orderIds = JSON.parse(savedIdsStr || '[]'); } catch { return; }
    if (!orderIds.includes(orderId)) { addToast("Operação não autorizada.", "error"); return; }
    if (!confirm("Deseja realmente cancelar este pedido?")) return;
    
    const { error } = await supabase.from('orders').update({ status: 'Recusado' }).eq('id', orderId).eq('status', 'Pendente');
    if (error) addToast("Erro ao cancelar pedido.", "error");
    else {
      setMyOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Recusado' } : o));
      addToast("Pedido cancelado.", "info");
    }
  };

  const handleConfirmDeliveryByClient = async (orderId: number) => {
    const savedIdsStr = localStorage.getItem('@Delivery:MyOrderIds');
    let orderIds: number[] = [];
    try { orderIds = JSON.parse(savedIdsStr || '[]'); } catch { return; }
    if (!orderIds.includes(orderId)) { addToast("Operação não autorizada.", "error"); return; }

    const { error } = await supabase.from('orders').update({ status: 'Entregue' }).eq('id', orderId).eq('status', 'Saiu para Entrega');
    if (error) addToast("Erro ao confirmar.", "error");
    else {
      setMyOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Entregue' } : o));
      addToast("Recebimento confirmado!", "success");
    }
  };

  const handleSendClientMessage = async (order: Order) => {
    if (!chatMessage.trim()) return;
    if (chatMessage.length > MAX_TEXT_LENGTH) { addToast("Mensagem muito longa.", "error"); return; }
    const newMsg = { sender: 'client' as const, text: sanitizeInput(chatMessage), time: new Date().toISOString() };
    const updatedHistory = [...(order.chat_history || []), newMsg];
    
    const { error } = await supabase.from('orders').update({ chat_history: updatedHistory }).eq('id', order.id);
    if (!error) {
      setChatMessage('');
      setMyOrders(prev => prev.map(o => o.id === order.id ? { ...o, chat_history: updatedHistory } : o));
    } else addToast("Erro ao enviar mensagem.", "error");
  };

  const handleVerifyMpPayment = async () => {
    const savedIdsStr = localStorage.getItem('@Delivery:MyOrderIds');
    if (!savedIdsStr) { addToast("Nenhum pedido recente.", "error"); return; }
    let orderIds: number[] = [];
    try { orderIds = JSON.parse(savedIdsStr); } catch { return; }
    if (orderIds.length === 0) return;

    setIsCheckingPayment(true);
    try {
      const res = await fetch(`/api/mercadopago/check?orderId=${orderIds[0]}&lojaSlug=${encodeURIComponent(currentStoreSlug || '')}`);
      const data = await res.json();
      if (data.status === 'approved') {
        addToast("Pagamento aprovado com sucesso!", "success");
        setShowPixQR(false); setMpQrCodeData(null); setIsBagOpen(false); fetchMyLocalOrders();
      } else addToast(`Status: ${sanitizeInput(data.status)}`, "info");
    } catch (err) {
      addToast("Erro ao verificar pagamento.", "error");
    } finally { setIsCheckingPayment(false); }
  };

  const handleGenerateMpPix = async () => {
    if (!validateCheckout()) { addToast("Preencha os campos obrigatórios.", "error"); return; }
    setIsGeneratingMpPix(true);
    try {
      localStorage.setItem('@Delivery:Profile', JSON.stringify({ customerName: sanitizeInput(customerName), customerPhone: sanitizeInput(customerPhone), customerCpf: sanitizeInput(customerCpf), cep: sanitizeCep(cep), street: sanitizeInput(street), number: sanitizeInput(number), neighborhood: sanitizeInput(neighborhood), city: sanitizeInput(city), state: sanitizeInput(state) }));
      const addressText = deliveryType === 'retirada' ? '📦 RETIRADA NO BALCÃO' : `CEP: ${sanitizeCep(cep)} | ${sanitizeInput(street)}, ${sanitizeInput(number)} - ${sanitizeInput(neighborhood)}, ${sanitizeInput(city)} - ${sanitizeInput(state)}`;

      let secureCartData;
      try { secureCartData = await calculateSecureCartData(); } catch (err: any) { addToast(err.message, "error"); setIsGeneratingMpPix(false); return; }
      if (!secureCartData) { addToast("Erro de segurança.", "error"); setIsGeneratingMpPix(false); return; }

      const newOrder = {
        customer_name: sanitizeInput(customerName).substring(0, MAX_NAME_LENGTH), phone: sanitizeInput(customerPhone).substring(0, 20),
        address: sanitizeInput(addressText).substring(0, MAX_TEXT_LENGTH), items: secureCartData.secureItems,
        total: Math.max(0, Number(secureCartData.secureTotal.toFixed(2))), delivery_fee: Math.max(0, Number(currentDeliveryFee.toFixed(2))),
        delivery_type: deliveryType, status: 'Pendente', user_id: storeUserId, store_slug: sanitizeInput(currentStoreSlug || ''), prep_time: getStorePrepMinutes()
      };

      const { data: orderData, error: orderError } = await supabase.from('orders').insert([newOrder]).select();
      if (orderError || !orderData) { addToast("Erro ao criar pedido.", "error"); setIsGeneratingMpPix(false); return; }

      const createdOrderId = orderData[0].id;
      const res = await fetch('/api/mercadopago/pix', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionAmount: Math.max(0, Number(secureCartData.secureTotal.toFixed(2))), description: `Pedido #${createdOrderId} - ${sanitizeInput(customStoreName)}`, externalReference: createdOrderId, payerName: sanitizeInput(customerName), payerPhone: sanitizeInput(customerPhone), payerCpf: sanitizeInput(customerCpf), lojaSlug: sanitizeInput(currentStoreSlug || '') })
      });

      const data = await res.json();
      if (data && data.point_of_interaction) {
        const qrData = data.point_of_interaction.transaction_data;
        setMpQrCodeData({ qr_code: qrData.qr_code, qr_code_base64: qrData.qr_code_base64, ticket_url: qrData.ticket_url });
        setShowPixQR(true);
        
        let orderIds: number[] = JSON.parse(localStorage.getItem('@Delivery:MyOrderIds') || '[]');
        orderIds.unshift(createdOrderId);
        if(orderIds.length > 20) orderIds = orderIds.slice(0, 20); 
        localStorage.setItem('@Delivery:MyOrderIds', JSON.stringify(orderIds));
        fetchMyLocalOrders(); setTrackingOrderId(createdOrderId);
      } else addToast("Erro ao gerar PIX.", "error");
    } catch (err) { addToast("Falha de conexão.", "error"); } finally { setIsGeneratingMpPix(false); }
  };

  const validateCheckout = () => {
    const errors: { [key: string]: boolean } = {};
    if (!customerName.trim()) errors.customerName = true;
    if (!customerPhone.trim()) errors.customerPhone = true;
    if (deliveryType === 'entrega') {
      if (!street.trim()) errors.street = true;
      if (!city.trim()) errors.city = true;
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const calculateSecureCartData = async () => {
    if (cart.length === 0) return null;
    const cartItemIds = cart.map(item => item.id);
    const { data: dbProducts, error } = await supabase.from('store_products').select('id, price, is_visible').in('id', cartItemIds);
    if (error || !dbProducts) return null;

    let secureSubtotal = 0;
    const secureItems = cart.map(cartItem => {
      const dbInfo = dbProducts.find(p => p.id === cartItem.id);
      if (!dbInfo || dbInfo.is_visible === false) throw new Error(`Produto indisponível: ${cartItem.name}`);
      secureSubtotal += dbInfo.price * cartItem.quantity;
      return {
        ...cartItem, price: dbInfo.price, 
        name: sanitizeInput(cartItem.name).substring(0, MAX_NAME_LENGTH),
        observation: sanitizeInput(cartItem.observation || '').substring(0, MAX_OBSERVATION_LENGTH)
      };
    });
    return { secureItems, secureTotal: secureSubtotal + currentDeliveryFee };
  };

  const handleCheckoutProcess = async () => {
    if (!storeIsOpen) { addToast("A loja está fechada!", "error"); return; }
    if (!validateCheckout()) { addToast("Verifique os campos em vermelho.", "error"); return; }
    
    setIsProcessingCheckout(true);
    localStorage.setItem('@Delivery:Profile', JSON.stringify({ customerName: sanitizeInput(customerName), customerPhone: sanitizeInput(customerPhone), customerCpf: sanitizeInput(customerCpf), cep: sanitizeCep(cep), street: sanitizeInput(street), number: sanitizeInput(number), neighborhood: sanitizeInput(neighborhood), city: sanitizeInput(city), state: sanitizeInput(state) }));
    const addressText = deliveryType === 'retirada' ? '📦 RETIRADA NO BALCÃO' : `CEP: ${sanitizeCep(cep)} | ${sanitizeInput(street)}, ${sanitizeInput(number)} - ${sanitizeInput(neighborhood)}, ${sanitizeInput(city)} - ${sanitizeInput(state)}`;

    let secureCartData;
    try { secureCartData = await calculateSecureCartData(); } catch (err: any) { addToast(err.message, "error"); setIsProcessingCheckout(false); return; }
    if (!secureCartData) { addToast("Erro de segurança.", "error"); setIsProcessingCheckout(false); return; }

    const newOrder = {
      customer_name: sanitizeInput(customerName).substring(0, MAX_NAME_LENGTH), phone: sanitizeInput(customerPhone).substring(0, 20),
      address: sanitizeInput(addressText).substring(0, MAX_TEXT_LENGTH), items: secureCartData.secureItems,
      total: Math.max(0, Number(secureCartData.secureTotal.toFixed(2))), delivery_fee: Math.max(0, Number(currentDeliveryFee.toFixed(2))),
      delivery_type: deliveryType, status: 'Pendente', user_id: storeUserId, store_slug: sanitizeInput(currentStoreSlug || ''), prep_time: getStorePrepMinutes()
    };

    const { data, error } = await supabase.from('orders').insert([newOrder]).select();
    setIsProcessingCheckout(false);

    if (error) { addToast("Erro ao enviar pedido.", "error"); return; }
    if (data && data[0]) {
      const newOrderId = data[0].id;
      let orderIds: number[] = JSON.parse(localStorage.getItem('@Delivery:MyOrderIds') || '[]');
      orderIds.unshift(newOrderId);
      if(orderIds.length > 20) orderIds = orderIds.slice(0, 20); 
      localStorage.setItem('@Delivery:MyOrderIds', JSON.stringify(orderIds));
      setTrackingOrderId(newOrderId); addToast("Pedido enviado!", "success");
    }

    fetchMyLocalOrders(); setIsBagOpen(false); setShowPixQR(false); setMpQrCodeData(null); setCart([]);
  };

  const handleOpenReviewModal = (order: Order) => {
    setSelectedOrderForReview(order);
    const existing = existingReviewsMap[order.id];
    if (existing) { setNewReviewRating(existing.rating); setNewReviewComment(existing.comment || ''); } 
    else { setNewReviewRating(5); setNewReviewComment(''); }
    setIsReviewModalOpen(true);
  };

  const handleSubmitReview = async () => {
    if (!selectedOrderForReview || !storeUserId) return;
    setIsSubmittingReview(true);
    const reviewPayload = { order_id: selectedOrderForReview.id, store_user_id: storeUserId, customer_name: sanitizeInput(customerName || selectedOrderForReview.customer_name || 'Cliente').substring(0, MAX_NAME_LENGTH), rating: newReviewRating, comment: sanitizeInput(newReviewComment).substring(0, MAX_TEXT_LENGTH) };
    const existing = existingReviewsMap[selectedOrderForReview.id];
    let error = null;

    if (existing) {
      const res = await supabase.from('store_reviews').update({ rating: newReviewRating, comment: sanitizeInput(newReviewComment).substring(0, MAX_TEXT_LENGTH) }).eq('id', existing.id);
      error = res.error;
    } else {
      const res = await supabase.from('store_reviews').insert([reviewPayload]);
      error = res.error;
    }

    setIsSubmittingReview(false);
    if (error) addToast("Erro: " + error.message, "error");
    else { addToast("Avaliação salva!", "success"); setIsReviewModalOpen(false); resolveStoreAndProducts(currentStoreSlug!); }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-32 relative selection:bg-rose-500 selection:text-white">
      
      {/* Toast Notifications */}
      <div className="fixed top-5 left-0 right-0 z-50 pointer-events-none flex flex-col items-center gap-2.5 px-4">
        {toasts.map(toast => (
          <div key={toast.id} className={`max-w-md w-full px-5 py-3.5 rounded-2xl shadow-xl flex items-center justify-between text-xs font-bold tracking-wide pointer-events-auto backdrop-blur-md transition-all duration-300 animate-slideDown ${toast.type === 'error' ? 'bg-rose-600/95 text-white shadow-rose-600/20' : toast.type === 'success' ? 'bg-emerald-600/95 text-white shadow-emerald-600/20' : 'bg-slate-900/95 text-white shadow-slate-900/20'}`}>
            <span>{toast.message}</span>
            <button onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))} className="opacity-70 hover:opacity-100 p-1 text-sm">✕</button>
          </div>
        ))}
      </div>

      {!currentStoreSlug ? (
        <MarketplaceView 
          stores={stores} 
          loadingStores={loadingStores} 
          clientSession={clientSession}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
        />
      ) : (
        <StoreView 
           customStoreName={customStoreName} 
           storeImageUrl={storeImageUrl} 
           storeRating={storeRating} 
           storeReviewsCount={storeReviewsCount}
           storeIsOpen={storeIsOpen} 
           calculatedKm={calculatedKm} 
           storeDeliveryEstimate={storeDeliveryEstimate}
           realtimeDistanceText={realtimeDistanceText} 
           menuItems={menuItems} 
           loadingProducts={loadingProducts} 
           handleAddToCart={handleAddToCart} 
           cart={cart}
           myOrders={myOrders} 
           handleClearFinishedClientOrders={handleClearFinishedClientOrders}
           handleRemoveSingleClientOrder={handleRemoveSingleClientOrder} 
           handleCancelClientOrder={handleCancelClientOrder}
           handleConfirmDeliveryByClient={handleConfirmDeliveryByClient} 
           setTrackingOrderId={setTrackingOrderId}
           handleOpenReviewModal={handleOpenReviewModal} 
           openChatId={openChatId} 
           setOpenChatId={setOpenChatId}
           chatMessage={chatMessage} 
           setChatMessage={setChatMessage} 
           handleSendClientMessage={handleSendClientMessage}
           reviews={reviews} 
           existingReviewsMap={existingReviewsMap}
           clientSession={clientSession}
           onOpenAuthModal={() => setIsAuthModalOpen(true)}
        />
      )}

      {currentStoreSlug && cartCount > 0 && !isBagOpen && (
        <div className="fixed bottom-6 left-0 right-0 px-4 z-40 pointer-events-none flex justify-center animate-fadeIn">
          <button onClick={() => setIsBagOpen(true)} className="w-full max-w-md bg-rose-600 hover:bg-rose-700 text-white p-4 rounded-2xl shadow-xl shadow-rose-600/30 flex items-center justify-between font-black text-sm active:scale-[0.98] transition-all pointer-events-auto border border-rose-500">
            <div className="flex items-center gap-3">
              <span className="bg-white text-rose-700 w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shadow-sm animate-pulse">{cartCount}</span>
              <span className="tracking-wide">Ver Sacola de Compras</span>
            </div>
            <span className="bg-rose-800/60 px-3.5 py-2 rounded-xl border border-rose-500/50">R$ {finalTotal.toFixed(2).replace('.', ',')}</span>
          </button>
        </div>
      )}

      <CartDrawer 
         isBagOpen={isBagOpen} setIsBagOpen={setIsBagOpen} cart={cart} setCart={setCart} clearCart={clearCart}
         handleAddToCart={handleAddToCart} handleRemoveOne={handleRemoveOne}
         customerName={customerName} setCustomerName={setCustomerName} customerPhone={customerPhone} setCustomerPhone={setCustomerPhone} customerCpf={customerCpf} setCustomerCpf={setCustomerCpf} formErrors={formErrors}
         deliveryType={deliveryType} setDeliveryType={setDeliveryType} cep={cep} setCep={setCep} handleCepBlur={handleCepBlur}
         city={city} setCity={setCity} street={street} setStreet={setStreet} number={number} setNumber={setNumber}
         neighborhood={neighborhood} setNeighborhood={setNeighborhood} handleCalculateFreight={handleCalculateFreight}
         isCalculatingFreight={isCalculatingFreight} calculatedKm={calculatedKm}
         paymentLocation={paymentLocation} setPaymentLocation={setPaymentLocation} paymentMethod={paymentMethod} setPaymentMethod={setPaymentMethod} paymentTypeConfig={paymentTypeConfig}
         mpQrCodeData={mpQrCodeData} isGeneratingMpPix={isGeneratingMpPix} handleGenerateMpPix={handleGenerateMpPix} isCheckingPayment={isCheckingPayment} handleVerifyMpPayment={handleVerifyMpPayment}
         showPixQR={showPixQR} setShowPixQR={setShowPixQR} storePixKey={storePixKey}
         cartSubtotal={cartSubtotal} currentDeliveryFee={currentDeliveryFee} finalTotal={finalTotal} handleCheckoutProcess={handleCheckoutProcess} isProcessingCheckout={isProcessingCheckout} storeIsOpen={storeIsOpen}
      />

      <OrderTracking trackingOrderId={trackingOrderId} setTrackingOrderId={setTrackingOrderId} myOrders={myOrders} getStorePrepMinutes={getStorePrepMinutes} elapsedSeconds={elapsedSeconds} />

      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={(data) => {
          setClientSession(data);
          setCustomerName(data.name);
          setCustomerPhone(data.phone);
          fetchMyLocalOrders();
          addToast(`Bem-vindo de volta, ${data.name.split(' ')[0]}!`, "success");
        }}
        addToast={addToast}
      />

      {isReviewModalOpen && selectedOrderForReview && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn" onClick={() => setIsReviewModalOpen(false)}>
          <div className="bg-white w-full max-w-md p-6 sm:p-8 rounded-[2.5rem] shadow-2xl space-y-6 relative border border-slate-200/60" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <h3 className="font-black text-slate-900 text-lg">Avaliar Pedido #{selectedOrderForReview.id}</h3>
              <button onClick={() => setIsReviewModalOpen(false)} className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center hover:bg-slate-200">✕</button>
            </div>
            <div className="flex flex-col items-center justify-center py-2 space-y-3">
              <p className="text-xs font-black text-slate-400 uppercase tracking-wider">Qual sua nota geral?</p>
              <div className="flex gap-2 text-4xl">
                {[1, 2, 3, 4, 5].map(star => (
                  <button key={star} type="button" onClick={() => setNewReviewRating(star)} className={`transition-transform hover:scale-110 active:scale-90 outline-none ${star <= newReviewRating ? 'text-amber-400 drop-shadow-sm' : 'text-slate-200'}`}>★</button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-700 block ml-1 uppercase tracking-wider">Comentário opcional</label>
              <textarea value={newReviewComment} onChange={e => setNewReviewComment(e.target.value)} placeholder="O lanche estava ótimo?" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-900 outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 h-32 resize-none transition-all" />
            </div>
            <button type="button" onClick={handleSubmitReview} disabled={isSubmittingReview} className="w-full bg-rose-600 hover:bg-rose-700 text-white font-black py-4 rounded-2xl text-sm shadow-lg shadow-rose-600/25 transition-all active:scale-95">
              {isSubmittingReview ? "Salvando..." : "Publicar Avaliação"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}