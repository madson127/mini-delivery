"use client";
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  ShoppingBag, UtensilsCrossed, Settings, BarChart3, Star, LogOut, 
  ExternalLink, Search, Plus, Trash2, Edit3, Eye, EyeOff, CheckCircle2, 
  Clock, AlertCircle, MessageSquare, ChevronRight, Moon, Sun, User, 
  Check, X, ArrowUpRight, DollarSign, TrendingUp, Package, 
  Share2, Copy, Send, Smartphone, MapPin, Key, RefreshCw, Volume2, VolumeX, Timer, Bike, Camera, Upload, Lock, CreditCard
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Order {
  id: number;
  customer_name: string;
  phone: string;
  address: string;
  items: any[];
  total: number;
  status: string;
  created_at: string;
  user_id?: string;
  store_slug?: string;
  prep_time?: number;
  chat_history?: { sender: 'client' | 'store', text: string, time: string }[];
  delivery_rider?: string;
}

interface ComplementItem {
  name: string;
  price: number;
}

interface ComplementGroup {
  id: string;
  name: string;
  isRequired: boolean;
  min: number;
  max: number;
  items: ComplementItem[];
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  is_visible: boolean;
  paused_until?: string | null;
  complements?: ComplementGroup[];
}

interface Review {
  id: number;
  order_id: number;
  store_user_id: string;
  customer_name: string;
  rating: number;
  comment: string;
  store_reply?: string;
  created_at: string;
}

interface OperationalDashboardProps {
  user: any;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  handleLogout: () => void;
  addToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const sanitizeInput = (str: string): string => {
  if (!str) return '';
  return str.trim();
};

const sanitizeCep = (cep: string): string => cep.replace(/\D/g, '').slice(0, 8);
const isValidUrl = (url: string) => {
  try { new URL(url); return true; } catch { return false; }
};

export default function OperationalDashboard({ user, isDarkMode, setIsDarkMode, handleLogout, addToast }: OperationalDashboardProps) {
  
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>('ativo');
  const [subscriptionExpiresAt, setSubscriptionExpiresAt] = useState<string | null>(null);

  const [isGeneratingRenovacaoPix, setIsGeneratingRenovacaoPix] = useState(false);
  const [renovacaoPixData, setRenovacaoPixData] = useState<{ qr_code: string; qr_code_base64: string; ticket_url: string } | null>(null);
  const [renovacaoExternalRef, setRenovacaoExternalRef] = useState<string | null>(null);
  const [isCheckingRenovacao, setIsCheckingRenovacao] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [adminTab, setAdminTab] = useState<'pedidos' | 'produtos' | 'config' | 'relatorios' | 'avaliacoes' | 'mensalidade'>('pedidos');
  const [activeTab, setActiveTab] = useState<'Pendente' | 'Preparando' | 'Saiu para Entrega' | 'Entregue' | 'Recusado'>('Pendente');
  const [searchTerm, setSearchTerm] = useState('');

  const [nowTick, setNowTick] = useState(Date.now());
  const [orderTimeFilter, setOrderTimeFilter] = useState<'todos' | 'no_prazo' | 'proximo_limite' | 'atrasados'>('todos');
  const [sortByPriority, setSortByPriority] = useState<boolean>(false);

  const [isSoundMuted, setIsSoundMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewFilter, setReviewFilter] = useState<'todas' | 'pendentes' | 'respondidas' | '5' | '4' | '3' | '2' | '1'>('todas');
  const [reviewSearch, setReviewSearch] = useState('');
  const [replyText, setReplyText] = useState<{ [reviewId: number]: string }>({});
  const [replyingReviewId, setReplyingReviewId] = useState<number | null>(null);

  const [storeCep, setStoreCep] = useState('');
  const [storeStreet, setStoreStreet] = useState('');
  const [storeNumber, setStoreNumber] = useState('');
  const [storeCity, setStoreCity] = useState('');
  const [storeState, setStoreState] = useState('');
  const [storeLat, setStoreLat] = useState<number | null>(null);
  const [storeLng, setStoreLng] = useState<number | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);

  const [storeImageUrl, setStoreImageUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>('');

  const [reportPeriod, setReportPeriod] = useState<'diario' | 'semanal' | 'mensal' | 'anual'>('mensal');
  const [reportProductFilter, setReportProductFilter] = useState<string>('todos');

  const [openChatId, setOpenChatId] = useState<number | null>(null);
  const [chatMessage, setChatMessage] = useState('');

  const [storeLinkModal, setStoreLinkModal] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [customStoreName, setCustomStoreName] = useState("Égua da Fome");
  const [isOpenStore, setIsOpenStore] = useState(true);
  const [storeDeliveryEstimate, setStoreDeliveryEstimate] = useState("35-45 min");
  
  const [autoSchedule, setAutoSchedule] = useState(false);
  const [openTime, setOpenTime] = useState('18:00');
  const [closeTime, setCloseTime] = useState('23:00');

  const [storeRiders, setStoreRiders] = useState<string[]>([]);
  const [newRiderName, setNewRiderName] = useState('');
  const [dispatchingOrderId, setDispatchingOrderId] = useState<number | null>(null);
  const [selectedRider, setSelectedRider] = useState<string>('');

  const [whatsappLink, setWhatsappLink] = useState('');
  const [instagramLink, setInstagramLink] = useState('');
  const [facebookLink, setFacebookLink] = useState('');
  const [twitterLink, setTwitterLink] = useState('');

  const [paymentType, setPaymentType] = useState<'pix_direto' | 'mercadopago'>('pix_direto');
  const [directPixKey, setDirectPixKey] = useState('');
  const [mpAccessToken, setMpAccessToken] = useState('');

  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState('Destaque');
  const [prodImage, setProdImage] = useState('');
  const [prodComplements, setProdComplements] = useState<ComplementGroup[]>([]);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);

  useEffect(() => {
    audioRef.current = new Audio('/notification.mp3');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStoreLinkModal(false);
        setDispatchingOrderId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getStorePrepMinutes = useCallback(() => {
    const matches = storeDeliveryEstimate.match(/\d+/g);
    if (matches && matches.length > 0) return parseInt(matches[matches.length - 1], 10);
    return 45;
  }, [storeDeliveryEstimate]);

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const checkAccess = async () => {
      if (!user?.id) return;
      const { data: profile } = await supabase.from('profiles').select('subscription_status, expires_at').eq('id', user.id).single();
      if (profile) {
        setSubscriptionStatus(profile.subscription_status || 'ativo');
        setSubscriptionExpiresAt(profile.expires_at || null);
      }
    };
    checkAccess();
  }, [user]);

  const handleGenerateRenovacaoPix = async () => {
    if (!user?.id) return;
    setIsGeneratingRenovacaoPix(true);
    try {
      const res = await fetch('/api/mercadopago/renovar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeUserId: user.id, planAmount: 49.90, planName: 'Plano Mensal' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setRenovacaoPixData(data.point_of_interaction.transaction_data);
      setRenovacaoExternalRef(data.external_reference);
      addToast("PIX gerado! Escaneie para pagar.", "success");
    } catch (err: any) {
      addToast(err.message, "error");
    } finally {
      setIsGeneratingRenovacaoPix(false);
    }
  };

  const handleCheckRenovacaoPayment = async () => {
    if (!user?.id || !renovacaoExternalRef) return;
    setIsCheckingRenovacao(true);
    try {
      const res = await fetch(`/api/mercadopago/check-renovacao?storeUserId=${user.id}&externalReference=${encodeURIComponent(renovacaoExternalRef)}`);
      const data = await res.json();
      if (data.status === 'approved') {
        setSubscriptionStatus('ativo');
        setRenovacaoPixData(null);
        setRenovacaoExternalRef(null);
        addToast("Loja liberada com sucesso!", "success");
      } else {
        addToast("Ainda não confirmado. Tente novamente em instantes.", "info");
      }
    } catch (err) {
      addToast("Erro ao verificar.", "error");
    } finally {
      setIsCheckingRenovacao(false);
    }
  };

  useEffect(() => {
    if (!autoSchedule || !user?.id) return;
    const checkSchedule = async () => {
      const now = new Date();
      const currentTime = now.getHours() * 60 + now.getMinutes();
      const [openH, openM] = openTime.split(':').map(Number);
      const [closeH, closeM] = closeTime.split(':').map(Number);
      const openMin = openH * 60 + openM;
      const closeMin = closeH * 60 + closeM;

      let shouldBeOpen = false;
      if (closeMin < openMin) {
         shouldBeOpen = currentTime >= openMin || currentTime < closeMin;
      } else {
         shouldBeOpen = currentTime >= openMin && currentTime < closeMin;
      }

      if (isOpenStore !== shouldBeOpen) {
         setIsOpenStore(shouldBeOpen);
         await supabase.from('store_settings').update({ is_open: shouldBeOpen }).eq('user_id', user.id);
         addToast(shouldBeOpen ? "Sua loja abriu automaticamente!" : "Sua loja fechou automaticamente!", "info");
      }
    };
    checkSchedule();
    const scheduleTimer = setInterval(checkSchedule, 60000);
    return () => clearInterval(scheduleTimer);
  }, [autoSchedule, openTime, closeTime, isOpenStore, user?.id]);

  useEffect(() => {
    if (user?.id) {
      loadStoreSettings(user.id);
      loadStoreProducts(user.id);
      loadStoreReviews(user.id);

      const fetchOrders = async () => {
        const { data } = await supabase
          .from('orders')
          .select('*')
          .eq('user_id', user.id)
          .order('id', { ascending: false });
        if (data) setOrders(data);
      };
      fetchOrders();

      const channel = supabase.channel(`admin-orders-realtime-${user.id}`)
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'orders',
          filter: `user_id=eq.${user.id}`
        }, (payload) => {
          if (payload.eventType === 'INSERT') {
            setOrders(prev => [payload.new as Order, ...prev]);
            addToast(`Novo pedido recebido #${(payload.new as Order).id}!`, "info");
            if (!isSoundMuted && audioRef.current) {
              audioRef.current.currentTime = 0;
              audioRef.current.play().catch(e => console.log('Autoplay bloqueado', e));
            }
          } else if (payload.eventType === 'UPDATE') {
            setOrders(prev => prev.map(o => o.id === payload.new.id ? { ...o, ...payload.new } : o));
          } else if (payload.eventType === 'DELETE') {
            setOrders(prev => prev.filter(o => o.id !== payload.old.id));
          }
        }).subscribe();

      return () => { supabase.removeChannel(channel); };
    }
  }, [user, isSoundMuted]);

  const loadStoreSettings = async (userId: string) => {
    const { data } = await supabase.from('store_settings').select('*').eq('user_id', userId).single();
    if (data) {
      if (data.store_name) setCustomStoreName(data.store_name);
      if (data.is_open !== undefined) setIsOpenStore(data.is_open);
      if (data.delivery_estimate) setStoreDeliveryEstimate(data.delivery_estimate);
      if (data.auto_schedule !== undefined) setAutoSchedule(data.auto_schedule);
      if (data.open_time) setOpenTime(data.open_time);
      if (data.close_time) setCloseTime(data.close_time);
      if (data.riders) setStoreRiders(data.riders);
      if (data.store_cep) setStoreCep(data.store_cep);
      if (data.store_street) setStoreStreet(data.store_street);
      if (data.store_number) setStoreNumber(data.store_number);
      if (data.store_city) setStoreCity(data.store_city);
      if (data.store_state) setStoreState(data.store_state);
      if (data.latitude) setStoreLat(data.latitude);
      if (data.longitude) setStoreLng(data.longitude);
      if (data.store_image_url) {
        setStoreImageUrl(data.store_image_url);
        setPreviewUrl(data.store_image_url);
      }
      if (data.whatsapp) setWhatsappLink(data.whatsapp);
      if (data.instagram) setInstagramLink(data.instagram);
      if (data.facebook) setFacebookLink(data.facebook);
      if (data.twitter) setTwitterLink(data.twitter);
      if (data.payment_type) setPaymentType(data.payment_type);
      if (data.direct_pix_key) setDirectPixKey(data.direct_pix_key);
      if (data.mp_access_token) setMpAccessToken(data.mp_access_token);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      addToast("Formato de imagem não suportado. Escolha JPG, PNG ou WebP.", "error");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      addToast("A imagem é muito grande. Escolha uma imagem menor.", "error");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUploadStoreImage = async () => {
    if (!selectedFile || !user?.id) return;

    setIsUploadingImage(true);
    setUploadStatus("Enviando...");

    try {
      const fileExt = selectedFile.name.split('.').pop() || 'webp';
      const filePath = `${user.id}/profile.${fileExt}`;

      setUploadStatus("Salvando...");
      const { error: uploadError } = await supabase.storage
        .from('store-images')
        .upload(filePath, selectedFile, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from('store-images')
        .getPublicUrl(filePath);

      const cacheBustedUrl = `${publicData.publicUrl}?t=${Date.now()}`;

      const { error: dbError } = await supabase
        .from('store_settings')
        .update({ store_image_url: cacheBustedUrl })
        .eq('user_id', user.id);

      if (dbError) throw dbError;

      setStoreImageUrl(cacheBustedUrl);
      setPreviewUrl(cacheBustedUrl);
      setSelectedFile(null);
      addToast("Foto da loja atualizada com sucesso.", "success");
    } catch (error: any) {
      addToast("Erro ao enviar imagem. Tente novamente.", "error");
    } finally {
      setIsUploadingImage(false);
      setUploadStatus('');
    }
  };

  const handleStoreCepBlur = async (inputCep: string) => {
    const cleanCep = sanitizeCep(inputCep);
    if (cleanCep.length !== 8) return;
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await res.json();
      if (!data.erro) {
        if (data.logradouro) setStoreStreet(data.logradouro);
        if (data.localidade) setStoreCity(data.localidade);
        if (data.uf) setStoreState(data.uf);
        addToast("Endereço carregado via CEP!", "success");
      } else {
        addToast("CEP não encontrado.", "error");
      }
    } catch (e) {
      console.error("Erro na busca do CEP:", e);
    }
  };

  const handleGeocodeStoreAddress = async () => {
    if (!storeCep && (!storeStreet || !storeCity)) {
      addToast("Preencha ao menos o CEP ou a Rua/Cidade da loja.", "info");
      return;
    }
    setIsGeocoding(true);
    try {
      const fullAddress = storeCep 
        ? `${sanitizeCep(storeCep)}, Brasil` 
        : `${sanitizeInput(storeStreet)}, ${sanitizeInput(storeNumber) || ''}, ${sanitizeInput(storeCity)}, ${sanitizeInput(storeState) || ''}`;

      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(fullAddress)}`, {
        headers: { 'User-Agent': 'DeliveryApp/1.0' }
      });
      const data = await response.json();

      if (data && data.length > 0) {
        setStoreLat(parseFloat(data[0].lat));
        setStoreLng(parseFloat(data[0].lon));
        addToast(`Coordenadas obtidas com sucesso!`, "success");
      } else {
        addToast("Não foi possível encontrar as coordenadas.", "error");
      }
    } catch (err) {
      addToast("Erro ao buscar coordenadas geográficas.", "error");
    } finally {
      setIsGeocoding(false);
    }
  };

  const loadStoreProducts = async (userId: string) => {
    const { data } = await supabase.from('store_products').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (data) setProducts(data);
  };

  const loadStoreReviews = async (userId: string) => {
    const { data } = await supabase.from('store_reviews').select('*').eq('store_user_id', userId).order('created_at', { ascending: false });
    if (data) setReviews(data);
  };

  const handleSendStoreReply = async (reviewId: number) => {
    const text = replyText[reviewId];
    if (!text || !text.trim()) { addToast("Digite a resposta antes de enviar.", "info"); return; }
    
    const { error } = await supabase.from('store_reviews').update({ store_reply: sanitizeInput(text) }).eq('id', reviewId).eq('store_user_id', user.id);
    if (error) {
      addToast("Erro ao enviar resposta.", "error");
    } else {
      addToast("Resposta enviada com sucesso!", "success");
      setReplyingReviewId(null);
      loadStoreReviews(user.id);
    }
  };

  const handleDeleteStoreReply = async (reviewId: number) => {
    if (!confirm("Deseja remover a resposta oficial?")) return;
    const { error } = await supabase.from('store_reviews').update({ store_reply: null }).eq('id', reviewId).eq('store_user_id', user.id);
    if (!error) { addToast("Resposta removida.", "success"); loadStoreReviews(user.id); }
  };

  const handleSaveStoreConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (whatsappLink && !isValidUrl(whatsappLink)) { addToast("O link do WhatsApp é inválido.", "error"); return; }
    if (instagramLink && !isValidUrl(instagramLink)) { addToast("O link do Instagram é inválido.", "error"); return; }
    if (facebookLink && !isValidUrl(facebookLink)) { addToast("O link do Facebook é inválido.", "error"); return; }
    if (twitterLink && !isValidUrl(twitterLink)) { addToast("O link do Twitter é inválido.", "error"); return; }

    const { error: settingsError } = await supabase.from('store_settings').upsert({ 
      user_id: user.id, 
      store_name: sanitizeInput(customStoreName),
      is_open: isOpenStore,
      auto_schedule: autoSchedule,
      open_time: sanitizeInput(openTime),
      close_time: sanitizeInput(closeTime),
      riders: storeRiders,
      delivery_estimate: sanitizeInput(storeDeliveryEstimate),
      store_cep: sanitizeCep(storeCep),
      store_street: sanitizeInput(storeStreet),
      store_number: sanitizeInput(storeNumber),
      store_city: sanitizeInput(storeCity),
      store_state: sanitizeInput(storeState),
      latitude: storeLat,
      longitude: storeLng,
      store_image_url: storeImageUrl,
      whatsapp: sanitizeInput(whatsappLink),
      instagram: sanitizeInput(instagramLink),
      facebook: sanitizeInput(facebookLink),
      twitter: sanitizeInput(twitterLink),
      payment_type: paymentType,
      direct_pix_key: sanitizeInput(directPixKey),
      mp_access_token: sanitizeInput(mpAccessToken)
    });

    if (settingsError) {
      addToast("Erro ao salvar configurações.", "error"); return;
    }
    const { error: profileError } = await supabase.from('profiles').update({ mp_access_token: sanitizeInput(mpAccessToken) }).eq('id', user.id);
    if (!profileError) addToast("Configurações salvas com sucesso!", "success");
  };

  const handleAddRider = () => {
    const name = sanitizeInput(newRiderName);
    if (!name) return;
    if (storeRiders.includes(name)) { addToast("Entregador já cadastrado.", "error"); return; }
    setStoreRiders([...storeRiders, name]);
    setNewRiderName('');
  };
  const handleRemoveRider = (name: string) => setStoreRiders(storeRiders.filter(r => r !== name));

  const addComplementGroup = () => {
    setProdComplements([...prodComplements, { id: Date.now().toString(), name: '', isRequired: false, min: 0, max: 1, items: [] }]);
  };
  const updateComplementGroup = (index: number, field: keyof ComplementGroup, value: any) => {
    const updated = [...prodComplements];
    updated[index] = { ...updated[index], [field]: value };
    setProdComplements(updated);
  };
  const removeComplementGroup = (index: number) => {
    setProdComplements(prodComplements.filter((_, i) => i !== index));
  };
  const addComplementItem = (groupIndex: number) => {
    const updated = [...prodComplements];
    updated[groupIndex].items.push({ name: '', price: 0 });
    setProdComplements(updated);
  };
  const updateComplementItem = (groupIndex: number, itemIndex: number, field: keyof ComplementItem, value: any) => {
    const updated = [...prodComplements];
    updated[groupIndex].items[itemIndex] = { ...updated[groupIndex].items[itemIndex], [field]: value };
    setProdComplements(updated);
  };
  const removeComplementItem = (groupIndex: number, itemIndex: number) => {
    const updated = [...prodComplements];
    updated[groupIndex].items = updated[groupIndex].items.filter((_, i) => i !== itemIndex);
    setProdComplements(updated);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName || !prodPrice || !prodCategory) { addToast("Preencha Nome, Preço e Categoria!", "info"); return; }
    if (prodImage && !isValidUrl(prodImage)) { addToast("O link da imagem fornecido é inválido.", "error"); return; }

    const payload = {
      user_id: user.id,
      name: sanitizeInput(prodName),
      description: sanitizeInput(prodDesc),
      price: parseFloat(prodPrice.replace(',', '.')),
      category: sanitizeInput(prodCategory),
      image: sanitizeInput(prodImage),
      is_visible: true,
      paused_until: null,
      complements: prodComplements
    };

    if (editingProdId) {
      await supabase.from('store_products').update(payload).eq('id', editingProdId).eq('user_id', user.id);
      addToast("Produto atualizado!", "success");
    } else {
      await supabase.from('store_products').insert([payload]);
      addToast("Produto cadastrado com sucesso!", "success");
    }
    clearProductForm();
    loadStoreProducts(user.id);
  };

  const handleEditProduct = (p: Product) => {
    setEditingProdId(p.id); setProdName(p.name); setProdDesc(p.description || ''); setProdPrice(String(p.price)); setProdCategory(p.category); setProdImage(p.image || '');
    setProdComplements(p.complements || []);
  };

  const clearProductForm = () => { setEditingProdId(null); setProdName(''); setProdDesc(''); setProdPrice(''); setProdCategory('Destaque'); setProdImage(''); setProdComplements([]); };

  const toggleProductVisibility = async (id: string, currentStatus: boolean) => {
    await supabase.from('store_products').update({ is_visible: !currentStatus, paused_until: null }).eq('id', id).eq('user_id', user.id);
    loadStoreProducts(user.id); addToast("Visibilidade atualizada.", "info");
  };

  const pauseProductToday = async (id: string) => {
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 0);
    await supabase.from('store_products').update({ paused_until: tomorrow.toISOString(), is_visible: false }).eq('id', id).eq('user_id', user.id);
    loadStoreProducts(user.id); 
    addToast("Produto esgotado hoje! Retornará automaticamente amanhã.", "success");
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Deseja realmente excluir este produto?")) return;
    await supabase.from('store_products').delete().eq('id', id).eq('user_id', user.id);
    loadStoreProducts(user.id); addToast("Produto excluído.", "success");
  };

  const handleOpenStoreLinkModal = () => {
    const slug = user.email ? user.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') : 'loja';
    setGeneratedLink(`${window.location.origin}/?loja=${slug}`);
    setStoreLinkModal(true);
  };

  const updateOrderStatus = async (id: number, newStatus: string, riderName?: string) => {
    const payload: any = { status: newStatus };
    if (riderName) payload.delivery_rider = riderName;

    await supabase.from('orders').update(payload).eq('id', id).eq('user_id', user.id);
    addToast(`Pedido #${id} atualizado para: ${newStatus}`, "success");
    const { data } = await supabase.from('orders').select('*').eq('user_id', user.id).order('id', { ascending: false });
    if (data) setOrders(data);
  };

  const handleDispatchOrder = (id: number) => {
    if (storeRiders.length === 0) {
      updateOrderStatus(id, 'Saiu para Entrega');
    } else {
      setDispatchingOrderId(id);
      setSelectedRider(storeRiders[0]);
    }
  };

  const confirmDispatch = () => {
    if (dispatchingOrderId && selectedRider) {
      updateOrderStatus(dispatchingOrderId, 'Saiu para Entrega', selectedRider);
      setDispatchingOrderId(null);
    }
  };

  const handleClearFinishedOrdersAdmin = async () => {
    if (!confirm("Deseja realmente limpar todos os pedidos finalizados?")) return;
    const finishedIds = orders.filter(o => o.status === 'Entregue').map(o => o.id);
    if (finishedIds.length === 0) return;
    const { error } = await supabase.from('orders').delete().in('id', finishedIds).eq('user_id', user.id);
    if (!error) {
      setOrders(prev => prev.filter(o => o.status !== 'Entregue')); addToast("Pedidos finalizados limpos!", "success");
    }
  };

  const handleClearAllRefusedOrdersAdmin = async () => {
    if (!confirm("Deseja limpar todos os pedidos recusados da sua tela?")) return;
    setOrders(prev => prev.filter(o => o.status !== 'Recusado'));
    addToast("Pedidos recusados ocultados da tela com sucesso!", "success");
  };

  const handleDeleteSingleRefusedOrder = async (orderId: number) => {
    if (!confirm(`Deseja remover o pedido #${orderId} da sua tela?`)) return;
    setOrders(prev => prev.filter(o => o.id !== orderId));
    addToast("Pedido removido da visualização.", "success");
  };

  const handleDeleteSingleOrderAdmin = async (orderId: number) => {
    if (!confirm(`Recusar pedido #${orderId}?`)) return;
    const { error } = await supabase.from('orders').update({ status: 'Recusado' }).eq('id', orderId).eq('user_id', user.id);
    if (!error) {
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Recusado' } : o)); addToast("Pedido recusado.", "info");
    }
  };

  const handleSendAdminMessage = async (order: Order) => {
    if (!chatMessage.trim()) return;
    const newMsg = { sender: 'store' as const, text: sanitizeInput(chatMessage), time: new Date().toISOString() };
    const updatedHistory = [...(order.chat_history || []), newMsg];
    
    const { error } = await supabase.from('orders').update({ chat_history: updatedHistory }).eq('id', order.id).eq('user_id', user.id);
    if (!error) {
      setChatMessage(''); setOrders(prev => prev.map(o => o.id === order.id ? { ...o, chat_history: updatedHistory } : o));
    } else {
      addToast("Erro ao enviar mensagem.", "error");
    }
  };

  const filteredOrders = orders.filter(o => {
    if (o.status !== activeTab) return false;
    if (searchTerm && !o.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) && !String(o.id).includes(searchTerm)) return false;

    if (orderTimeFilter !== 'todos' && o.status !== 'Entregue' && o.status !== 'Recusado') {
      const created = new Date(o.created_at).getTime();
      const elapsed = Math.floor((nowTick - created) / 1000);
      const limit = (o.prep_time || getStorePrepMinutes()) * 60;
      const rem = limit - elapsed;
      const exceeded = rem < 0;
      const near = rem >= 0 && rem <= limit * 0.2;

      if (orderTimeFilter === 'atrasados' && !exceeded) return false;
      if (orderTimeFilter === 'proximo_limite' && !near) return false;
      if (orderTimeFilter === 'no_prazo' && (exceeded || near)) return false;
    }
    return true;
  });

  if (sortByPriority) {
    filteredOrders.sort((a, b) => {
      const getPriority = (ord: Order) => {
        if (ord.status === 'Entregue' || ord.status === 'Recusado') return 3;
        const created = new Date(ord.created_at).getTime();
        const elapsed = Math.floor((nowTick - created) / 1000);
        const limit = (ord.prep_time || getStorePrepMinutes()) * 60;
        const rem = limit - elapsed;
        if (rem < 0) return 0;
        if (rem <= limit * 0.2) return 1;
        return 2;
      };
      return getPriority(a) - getPriority(b);
    });
  }

  const tabCounts = {
    Pendente: orders.filter(o => o.status === 'Pendente').length,
    Preparando: orders.filter(o => o.status === 'Preparando').length,
    'Saiu para Entrega': orders.filter(o => o.status === 'Saiu para Entrega').length,
    Entregue: orders.filter(o => o.status === 'Entregue').length,
    Recusado: orders.filter(o => o.status === 'Recusado').length,
  };

  const deliveredOrders = orders.filter(o => o.status === 'Entregue' || o.status === 'Recusado');

  const now = new Date();
  const timeFilteredOrders = deliveredOrders.filter(o => {
    const orderDate = new Date(o.created_at);
    if (reportPeriod === 'diario') return orderDate.toDateString() === now.toDateString();
    if (reportPeriod === 'semanal') return Math.abs(now.getTime() - orderDate.getTime()) / (1000 * 3600 * 24) <= 7;
    if (reportPeriod === 'mensal') return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
    if (reportPeriod === 'anual') return orderDate.getFullYear() === now.getFullYear();
    return true;
  });

  const productSalesMap: { [key: string]: { name: string; qty: number; revenue: number } } = {};
  products.forEach(p => { productSalesMap[p.name] = { name: p.name, qty: 0, revenue: 0 }; });

  timeFilteredOrders.forEach(order => {
    if (Array.isArray(order.items)) {
      order.items.forEach(item => {
        const pName = item.name;
        if (productSalesMap[pName]) {
          productSalesMap[pName].qty += Number(item.quantity || 1);
          productSalesMap[pName].revenue += Number(item.price || 0) * Number(item.quantity || 1);
        }
      });
    }
  });

  const productSalesList = Object.values(productSalesMap).sort((a, b) => b.qty - a.qty);
  const grandTotalRevenue = timeFilteredOrders.filter(o => o.status === 'Entregue').reduce((acc, curr) => acc + (curr.total || 0), 0);
  const grandTotalQty = productSalesList.reduce((acc, curr) => acc + curr.qty, 0);

  const activeSoldProducts = productSalesList.filter(p => p.qty > 0);
  const bestSeller = activeSoldProducts.length > 0 ? activeSoldProducts[0] : null;
  const worstSeller = activeSoldProducts.length > 1 ? activeSoldProducts[activeSoldProducts.length - 1] : null;

  const displayedProductSales = reportProductFilter === 'todos' 
    ? productSalesList 
    : productSalesList.filter(p => p.name === reportProductFilter);

  const totalReviewsCount = reviews.length;
  const avgStoreRating = totalReviewsCount > 0 ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviewsCount).toFixed(1)) : 5.0;
  const pendingReviewsCount = reviews.filter(r => !r.store_reply || r.store_reply.trim() === '').length;
  const satisfiedCount = reviews.filter(r => r.rating >= 4).length;
  const satisfiedPercentage = totalReviewsCount > 0 ? Math.round((satisfiedCount / totalReviewsCount) * 100) : 100;

  const filteredAdminReviews = reviews.filter(rev => {
    const matchesSearch = rev.customer_name?.toLowerCase().includes(reviewSearch.toLowerCase()) || String(rev.order_id).includes(reviewSearch);
    if (!matchesSearch) return false;
    if (reviewFilter === 'pendentes') return !rev.store_reply || rev.store_reply.trim() === '';
    if (reviewFilter === 'respondidas') return rev.store_reply && rev.store_reply.trim() !== '';
    if (['5', '4', '3', '2', '1'].includes(reviewFilter)) return rev.rating === Number(reviewFilter);
    return true;
  });

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#090D16] text-slate-100' : 'bg-slate-50 text-slate-900'} font-sans pb-16 transition-colors duration-300 selection:bg-rose-500/30 selection:text-rose-200 w-full`}>
      
      {subscriptionStatus === 'bloqueado' && (
        <div className="bg-rose-600 text-white px-4 py-3 text-center text-xs font-black shadow-lg flex items-center justify-center gap-2">
          <span>⚠️ Sua assinatura venceu e sua loja está invisível para os clientes! Regularize na aba "Mensalidade" para desbloquear.</span>
          <button onClick={() => setAdminTab('mensalidade')} className="bg-white text-rose-700 px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-slate-100 transition-all">Pagar Agora</button>
        </div>
      )}

      <header className={`${isDarkMode ? 'bg-slate-900/85 border-slate-800/80' : 'bg-white/85 border-slate-200'} backdrop-blur-xl border-b sticky top-0 z-30 shadow-md transition-colors`}>
        <div className="max-w-5xl mx-auto px-5 py-3.5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center shadow-md shadow-rose-600/25 text-white">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight flex items-center gap-2">
                Painel Operacional
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </h2>
              <p className="text-[11px] font-semibold text-slate-400 truncate max-w-[180px] sm:max-w-xs">{user?.email}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2.5">
            <button 
              onClick={() => {
                setIsSoundMuted(!isSoundMuted);
                addToast(isSoundMuted ? "Alarme sonoro ativado." : "Alarme sonoro silenciado.", "info");
              }} 
              className={`p-2.5 rounded-xl border transition-all shadow-2xs ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'}`}
              title={isSoundMuted ? "Ativar som de novo pedido" : "Silenciar alertas"}
            >
              {isSoundMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-emerald-500" />}
            </button>

            <button onClick={() => setIsDarkMode(!isDarkMode)} className={`p-2.5 rounded-xl border transition-all shadow-2xs ${isDarkMode ? 'bg-slate-800 border-slate-700 text-amber-400' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={handleOpenStoreLinkModal} className="text-xs font-extrabold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 px-3.5 py-2 rounded-xl border border-rose-500/30 shadow-2xs transition-all flex items-center gap-1.5 active:scale-95">
              <Share2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Link da</span> Loja
            </button>
            <button onClick={handleLogout} className={`text-xs font-extrabold ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 border-slate-700/80 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'} px-3.5 py-2 rounded-xl border transition-all shadow-2xs active:scale-95 flex items-center gap-1.5`}>
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 pt-6 space-y-6">
        <div className={`${isDarkMode ? 'bg-slate-900/80 border-slate-800/80' : 'bg-white border-slate-200 shadow-sm'} p-1.5 rounded-2xl border backdrop-blur-xl flex gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden transition-colors`}>
          <button onClick={() => setAdminTab('pedidos')} className={`flex-1 min-w-[90px] py-2.5 px-3 rounded-xl font-extrabold text-xs tracking-wide transition-all flex items-center justify-center gap-2 ${adminTab === 'pedidos' ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-lg shadow-rose-600/20' : isDarkMode ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>
            <Package className="w-4 h-4" /> <span>Pedidos</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${adminTab === 'pedidos' ? 'bg-white/20 text-white' : isDarkMode ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-slate-200 text-slate-700'}`}>
              {orders.filter(o => o.status !== 'Entregue' && o.status !== 'Recusado').length}
            </span>
          </button>

          <button onClick={() => setAdminTab('produtos')} className={`flex-1 min-w-[90px] py-2.5 px-3 rounded-xl font-extrabold text-xs tracking-wide transition-all flex items-center justify-center gap-2 ${adminTab === 'produtos' ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-lg shadow-rose-600/20' : isDarkMode ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>
            <UtensilsCrossed className="w-4 h-4" /> <span>Produtos</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${adminTab === 'produtos' ? 'bg-white/20 text-white' : isDarkMode ? 'bg-slate-800 text-slate-300 border border-slate-700' : 'bg-slate-200 text-slate-700'}`}>
              {products.length}
            </span>
          </button>

          <button onClick={() => setAdminTab('avaliacoes')} className={`flex-1 min-w-[90px] py-2.5 px-3 rounded-xl font-extrabold text-xs tracking-wide transition-all relative flex items-center justify-center gap-2 ${adminTab === 'avaliacoes' ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-lg shadow-rose-600/20' : isDarkMode ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>
            <Star className="w-4 h-4" /> <span>Avaliações</span>
            {pendingReviewsCount > 0 && <span className="bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold shadow-sm">{pendingReviewsCount}</span>}
          </button>

          <button onClick={() => setAdminTab('relatorios')} className={`flex-1 min-w-[90px] py-2.5 px-3 rounded-xl font-extrabold text-xs tracking-wide transition-all flex items-center justify-center gap-2 ${adminTab === 'relatorios' ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-lg shadow-rose-600/20' : isDarkMode ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>
            <BarChart3 className="w-4 h-4" /> <span>Relatórios</span>
          </button>

          <button onClick={() => setAdminTab('config')} className={`flex-1 min-w-[90px] py-2.5 px-3 rounded-xl font-extrabold text-xs tracking-wide transition-all flex items-center justify-center gap-2 ${adminTab === 'config' ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-lg shadow-rose-600/20' : isDarkMode ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>
            <Settings className="w-4 h-4" /> <span>Config</span>
          </button>

          <button onClick={() => setAdminTab('mensalidade')} className={`flex-1 min-w-[105px] py-2.5 px-3 rounded-xl font-extrabold text-xs tracking-wide transition-all relative flex items-center justify-center gap-2 ${adminTab === 'mensalidade' ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-600/20' : isDarkMode ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>
            <CreditCard className="w-4 h-4" /> <span>Mensalidade</span>
            {subscriptionStatus === 'bloqueado' && <span className="bg-rose-500 text-white px-1.5 py-0.5 rounded-full text-[9px] font-black animate-pulse">!</span>}
          </button>
        </div>

        {/* ABA: MENSALIDADE E ASSINATURA */}
        {adminTab === 'mensalidade' && (
          <div className="space-y-6">
            <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200'} border p-6 sm:p-8 rounded-3xl shadow-xl backdrop-blur-xl space-y-6 transition-colors max-w-xl mx-auto text-center`}>
              <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto border border-emerald-500/20">
                <CreditCard className="w-8 h-8 text-emerald-500" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-black tracking-tight">Sua Assinatura Mensal</h3>
                <p className="text-xs text-slate-400 font-medium">
                  Mantenha sua loja ativa e aceitando pedidos dos clientes na internet.
                </p>
              </div>

              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'} flex items-center justify-between text-xs font-bold`}>
                <span className="text-slate-400">Status atual:</span>
                <span className={`px-3 py-1 rounded-full uppercase text-[10px] font-black ${subscriptionStatus === 'ativo' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'}`}>
                  {subscriptionStatus === 'ativo' ? '🟢 Ativa' : '🔴 Bloqueada / Vencida'}
                </span>
              </div>

              {!renovacaoPixData ? (
                <div className="space-y-4 pt-2">
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/30 to-teal-950/30 border border-emerald-800/40 text-left space-y-1">
                    <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-widest block">Plano Mensal Standard</span>
                    <p className="text-2xl font-black">R$ 49,90 <span className="text-xs font-normal text-slate-400">/ mês</span></p>
                  </div>

                  <button
                    onClick={handleGenerateRenovacaoPix}
                    disabled={isGeneratingRenovacaoPix}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-4 rounded-2xl text-sm shadow-lg shadow-emerald-600/25 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    {isGeneratingRenovacaoPix ? <RefreshCw className="w-4 h-4 animate-spin" /> : <DollarSign className="w-4 h-4" />}
                    <span>{isGeneratingRenovacaoPix ? "Gerando Pix..." : "Gerar PIX da Mensalidade"}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4 pt-2">
                  <div className={`p-5 rounded-2xl border ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} space-y-4 flex flex-col items-center shadow-inner`}>
                    <p className="text-xs font-extrabold text-slate-300">Escaneie o QR Code abaixo com o aplicativo do seu banco:</p>
                    
                    {renovacaoPixData.qr_code_base64 && (
                      <img 
                        src={`data:image/png;base64,${renovacaoPixData.qr_code_base64}`} 
                        alt="QR Code Pix" 
                        className="w-48 h-48 rounded-xl object-contain border bg-white p-2 shadow-sm"
                      />
                    )}

                    <div className="w-full space-y-1.5 text-left">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Ou copie o código Pix Copia e Cola:</span>
                      <textarea 
                        readOnly 
                        value={renovacaoPixData.qr_code} 
                        className={`w-full text-[10px] p-3 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'} border rounded-xl h-20 resize-none font-mono select-all`}
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleCheckRenovacaoPayment}
                    disabled={isCheckingRenovacao}
                    className="w-full bg-rose-600 hover:bg-rose-500 text-white font-black py-4 rounded-2xl text-sm shadow-lg shadow-rose-600/25 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    {isCheckingRenovacao ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    <span>{isCheckingRenovacao ? "Verificando Pagamento..." : "Já Paguei! Verificar e Liberar Loja"}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA: AVALIAÇÕES */}
        {adminTab === 'avaliacoes' && (
          <div className="space-y-6">
            <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200'} border p-6 rounded-3xl shadow-xl backdrop-blur-xl space-y-6 transition-colors`}>
              <div className={`border-b ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'} pb-4`}>
                <h3 className="font-extrabold text-base tracking-tight flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-400" />
                  <span>Dashboard de Avaliações e Reputação</span>
                </h3>
                <p className="text-xs text-slate-400 font-semibold mt-1">Monitore o feedback em tempo real e mantenha alto engajamento</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className={`${isDarkMode ? 'bg-slate-950/60 border-amber-500/20' : 'bg-slate-50 border-amber-500/30'} border p-4.5 rounded-2xl space-y-1 shadow-inner`}>
                  <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wider block">Média Geral</span>
                  <p className="text-2xl font-extrabold flex items-center gap-1.5"><Star className="w-5 h-5 text-amber-400 fill-amber-400" /> {avgStoreRating}</p>
                </div>
                <div className={`${isDarkMode ? 'bg-slate-950/60 border-blue-500/20' : 'bg-slate-50 border-blue-500/30'} border p-4.5 rounded-2xl space-y-1 shadow-inner`}>
                  <span className="text-[10px] font-extrabold text-blue-400 uppercase tracking-wider block">Total Avaliações</span>
                  <p className="text-2xl font-extrabold">{totalReviewsCount}</p>
                </div>
                <div className={`${isDarkMode ? 'bg-slate-950/60 border-emerald-500/20' : 'bg-slate-50 border-emerald-500/30'} border p-4.5 rounded-2xl space-y-1 shadow-inner`}>
                  <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wider block">Satisfeitos</span>
                  <p className="text-2xl font-extrabold">{satisfiedPercentage}%</p>
                </div>
                <div className={`${isDarkMode ? 'bg-slate-950/60 border-rose-500/20' : 'bg-slate-50 border-rose-500/30'} border p-4.5 rounded-2xl space-y-1 shadow-inner`}>
                  <span className="text-[10px] font-extrabold text-rose-400 uppercase tracking-wider block">Pendentes</span>
                  <p className="text-2xl font-extrabold">{pendingReviewsCount}</p>
                </div>
              </div>

              <div className={`${isDarkMode ? 'bg-slate-950/40 border-slate-800/80' : 'bg-slate-50 border-slate-200'} p-5 rounded-2xl border space-y-2.5`}>
                <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">Distribuição das Estrelas</h4>
                {[5, 4, 3, 2, 1].map(star => {
                  const count = reviews.filter(r => r.rating === star).length;
                  const pct = totalReviewsCount > 0 ? Math.round((count / totalReviewsCount) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-3 text-xs font-bold text-slate-300">
                      <span className="w-20 text-slate-400 font-mono">{star} estrelas</span>
                      <div className={`flex-1 ${isDarkMode ? 'bg-slate-900 border-slate-800/60' : 'bg-slate-200 border-slate-300'} rounded-full h-2.5 overflow-hidden border`}>
                        <div className="bg-gradient-to-r from-amber-500 to-amber-400 h-full rounded-full transition-all duration-500 shadow-sm" style={{ width: `${pct}%` }}></div>
                      </div>
                      <span className="w-16 text-right font-mono text-slate-400">{count} ({pct}%)</span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 pt-2">
                <div className="relative">
                  <input type="text" placeholder="Pesquisar por nome do cliente ou número do pedido..." value={reviewSearch} onChange={e => setReviewSearch(e.target.value)} className={`w-full px-4 py-3.5 pl-11 ${isDarkMode ? 'bg-slate-950/80 border-slate-800 text-slate-100 placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 transition-all shadow-xs`} />
                  <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
                  {(['todas', 'pendentes', 'respondidas', '5', '4', '3', '2', '1'] as const).map(f => (
                    <button key={f} onClick={() => setReviewFilter(f)} className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-all whitespace-nowrap active:scale-95 ${reviewFilter === f ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-600/20' : isDarkMode ? 'bg-slate-950/60 text-slate-300 border-slate-800 hover:bg-slate-800/50' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'}`}>
                      {f === 'todas' ? 'Todas' : f === 'pendentes' ? 'Não Respondidas ⚠️' : f === 'respondidas' ? 'Respondidas ✓' : `${f} estrelas`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-2">
                {filteredAdminReviews.length === 0 ? (
                  <div className={`text-center py-16 ${isDarkMode ? 'bg-slate-950/40 border-slate-800/60' : 'bg-slate-50 border-slate-200'} rounded-3xl border flex flex-col items-center gap-2`}>
                    <Star className="w-8 h-8 opacity-40 text-amber-400" />
                    <p className="text-xs text-slate-400 font-bold">Nenhuma avaliação encontrada com este filtro.</p>
                  </div>
                ) : (
                  filteredAdminReviews.map(rev => (
                    <div key={rev.id} className={`p-5 rounded-3xl border space-y-4 shadow-lg backdrop-blur-xl transition-all ${rev.rating <= 2 ? 'border-rose-900/50 bg-rose-950/20' : isDarkMode ? 'border-slate-800/80 bg-slate-950/40' : 'border-slate-200 bg-white'}`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <h4 className="font-extrabold text-sm">{rev.customer_name}</h4>
                            <span className={`text-[10px] ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'} border px-2 py-0.5 rounded-md font-mono font-extrabold`}>Pedido #{rev.order_id}</span>
                            {rev.rating <= 2 && <span className="text-[10px] bg-rose-500/10 border border-rose-500/30 text-rose-400 px-2 py-0.5 rounded-md font-extrabold">Prioridade ⚠️</span>}
                          </div>
                          <div className="flex items-center text-amber-400 text-xs mt-1.5 gap-1">
                            {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-amber-400' : 'opacity-30'}`} />)}
                            <span className="text-slate-500 text-[11px] font-semibold ml-2">• {new Date(rev.created_at).toLocaleDateString('pt-BR')}</span>
                          </div>
                        </div>
                      </div>

                      {rev.comment && <p className={`text-xs font-medium ${isDarkMode ? 'bg-slate-900/80 border-slate-800/60 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'} p-3.5 rounded-2xl border italic leading-relaxed`}>&ldquo;{rev.comment}&rdquo;</p>}

                      {rev.store_reply ? (
                        <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-2xl space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wider">Sua Resposta Oficial:</span>
                            <button onClick={() => handleDeleteStoreReply(rev.id)} className="text-[11px] font-extrabold text-rose-400 hover:underline">Excluir Resposta</button>
                          </div>
                          <p className={`text-xs ${isDarkMode ? 'text-slate-200' : 'text-slate-800'} font-semibold leading-relaxed`}>{rev.store_reply}</p>
                        </div>
                      ) : (
                        <div>
                          {replyingReviewId === rev.id ? (
                            <div className="space-y-3 pt-1">
                              <textarea value={replyText[rev.id] || ''} onChange={e => setReplyText({ ...replyText, [rev.id]: e.target.value })} placeholder="Escreva uma resposta educada e profissional ao cliente..." className={`w-full p-3.5 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 h-24 resize-none shadow-xs`} />
                              <div className="flex gap-2">
                                <button onClick={() => setReplyingReviewId(null)} className={`px-4 py-2.5 rounded-xl text-xs font-extrabold ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} active:scale-95`}>Cancelar</button>
                                <button onClick={() => handleSendStoreReply(rev.id)} className="bg-rose-600 hover:bg-rose-500 text-white font-extrabold px-4 py-2.5 rounded-xl text-xs shadow-md shadow-rose-600/20 transition-all active:scale-95">Enviar Resposta</button>
                              </div>
                            </div>
                          ) : (
                            <button onClick={() => setReplyingReviewId(rev.id)} className="text-xs font-extrabold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 px-4 py-2.5 rounded-xl transition-all flex items-center gap-1.5 active:scale-95 shadow-2xs">
                              <MessageSquare className="w-3.5 h-3.5" /><span>Responder Avaliação</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ABA: RELATÓRIOS */}
        {adminTab === 'relatorios' && (
          <div className="space-y-6">
            <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200'} border p-6 rounded-3xl shadow-xl backdrop-blur-xl space-y-6 transition-colors`}>
              <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'} pb-4`}>
                <div>
                  <h3 className="font-extrabold text-base tracking-tight flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-rose-500" /><span>Relatório de Vendas</span>
                  </h3>
                  <p className="text-xs text-slate-400 font-semibold mt-0.5">Análise exclusiva de itens do catálogo cadastrado</p>
                </div>
                <div className={`flex ${isDarkMode ? 'bg-slate-950 border-slate-800/80' : 'bg-slate-100 border-slate-200'} p-1 rounded-2xl border shadow-inner`}>
                  {(['diario', 'semanal', 'mensal', 'anual'] as const).map(p => (
                    <button key={p} onClick={() => setReportPeriod(p)} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold capitalize transition-all ${reportPeriod === p ? 'bg-rose-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'}`}>{p}</button>
                  ))}
                </div>
              </div>

              <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${isDarkMode ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-50 border-slate-200'} p-4.5 rounded-2xl border shadow-inner`}>
                <span className="text-xs font-extrabold">Filtrar por Produto:</span>
                <select value={reportProductFilter} onChange={e => setReportProductFilter(e.target.value)} className={`w-full sm:w-72 px-4 py-3 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500`}>
                  <option value="todos">📦 Todos os Produtos Cadastrados</option>
                  {products.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className={`${isDarkMode ? 'bg-slate-950/60 border-rose-500/20' : 'bg-slate-50 border-rose-500/30'} border p-5 rounded-2xl space-y-1 shadow-inner`}>
                  <span className="text-[10px] font-extrabold text-rose-500 uppercase tracking-wider block flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" /> Faturamento no Período</span>
                  <p className="text-2xl font-extrabold">R$ {grandTotalRevenue.toFixed(2).replace('.', ',')}</p>
                  <p className="text-xs font-bold text-rose-500/80">{grandTotalQty} itens vendidos</p>
                </div>
                <div className={`${isDarkMode ? 'bg-slate-950/60 border-emerald-500/20' : 'bg-slate-50 border-emerald-500/30'} border p-5 rounded-2xl space-y-1 shadow-inner`}>
                  <span className="text-[10px] font-extrabold text-emerald-500 uppercase tracking-wider block flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5" /> Mais Vendido 🏆</span>
                  <p className="text-base font-extrabold truncate">{bestSeller ? bestSeller.name : 'Nenhum'}</p>
                  <p className="text-xs font-bold text-emerald-500">{bestSeller ? `${bestSeller.qty} unidades` : '0 un'}</p>
                </div>
                <div className={`${isDarkMode ? 'bg-slate-950/60 border-amber-500/20' : 'bg-slate-50 border-amber-500/30'} border p-5 rounded-2xl space-y-1 shadow-inner`}>
                  <span className="text-[10px] font-extrabold text-amber-500 uppercase tracking-wider block flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> Menos Vendido 📉</span>
                  <p className="text-base font-extrabold truncate">{worstSeller ? worstSeller.name : 'Indisponível'}</p>
                  <p className="text-xs font-bold text-amber-500">{worstSeller ? `${worstSeller.qty} unidades` : 'Requer + de 1 item'}</p>
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">Desempenho Exclusivo do Seu Catálogo</h4>
                {displayedProductSales.length === 0 ? (
                  <p className="text-xs text-slate-500 font-semibold text-center py-8">Nenhum produto cadastrado.</p>
                ) : (
                  <div className={`space-y-3.5 ${isDarkMode ? 'bg-slate-950/40 border-slate-800/80' : 'bg-slate-50 border-slate-200'} p-5 rounded-3xl border max-h-96 overflow-y-auto`}>
                    {displayedProductSales.map(item => {
                      const maxQty = bestSeller ? bestSeller.qty : 1;
                      const percentage = maxQty > 0 ? Math.round((item.qty / maxQty) * 100) : 0;
                      return (
                        <div key={item.name} className="space-y-1.5">
                          <div className="flex justify-between text-xs font-bold">
                            <span>{item.name}</span>
                            <span className="font-mono text-rose-500 font-extrabold">{item.qty} un • R$ {item.revenue.toFixed(2).replace('.', ',')}</span>
                          </div>
                          <div className={`w-full ${isDarkMode ? 'bg-slate-900 border-slate-800/60' : 'bg-slate-200 border-slate-300'} rounded-full h-2.5 overflow-hidden border`}>
                            <div className="bg-gradient-to-r from-rose-600 to-rose-400 h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(percentage, item.qty > 0 ? 5 : 0)}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ABA: CONFIGURAÇÕES */}
        {adminTab === 'config' && (
          <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200'} border p-6 rounded-3xl shadow-xl backdrop-blur-xl space-y-6 transition-colors`}>
            <div className={`border-b ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'} pb-3.5 flex items-center justify-between`}>
              <div>
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <Settings className="w-5 h-5 text-rose-500" /><span>Configurações da Loja, Endereço e Coordenadas</span>
                </h3>
                <p className="text-xs text-slate-400 font-semibold mt-0.5">Gerencie o funcionamento e dados do estabelecimento</p>
              </div>
            </div>

            {/* PAINEL EXCLUSIVO DO ADMIN MASTER PARA CONFIGURAR O TOKEN DO MERCADO PAGO */}
            {user?.email === 'madsondamasceno90@gmail.com' && (
              <div className={`p-6 rounded-3xl border-2 border-dashed ${isDarkMode ? 'border-rose-900/80 bg-slate-950/80' : 'border-rose-300 bg-rose-50/70'} space-y-4`}>
                <div>
                  <h4 className="text-sm font-black text-rose-500 uppercase tracking-wider flex items-center gap-2">
                    <Key className="w-4 h-4" /> Configuração Master: Token do Mercado Pago
                  </h4>
                  <p className="text-xs text-slate-400 font-semibold mt-1">
                    Insira o Access Token mestre de produção. Ele será salvo no banco de dados para gerar os Pix de renovação de todas as lojas.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input 
                    type="password" 
                    id="masterTokenInput"
                    placeholder="Cole o token APP_USR-... aqui" 
                    className={`flex-1 px-4 py-3.5 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-300 text-slate-900'} border rounded-2xl text-xs font-mono outline-none focus:border-rose-500 shadow-xs`}
                  />
                  <button 
                    type="button"
                    onClick={async () => {
                      const input = (document.getElementById('masterTokenInput') as HTMLInputElement);
                      const tokenVal = input?.value;

                      if (!tokenVal || !tokenVal.trim()) {
                        addToast("Digite um token válido antes de salvar.", "error");
                        return;
                      }

                      try {
                        const res = await fetch('/api/mercadopago/save-token', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ token: tokenVal })
                        });

                        const data = await res.json();
                        if (!res.ok) throw new Error(data.error || "Erro ao salvar.");

                        addToast("Token Mestre salvo com sucesso no banco de dados!", "success");
                        input.value = '';
                      } catch (err: any) {
                        addToast(err.message || "Erro ao conectar com a API.", "error");
                      }
                    }}
                    className="bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white px-6 py-3.5 rounded-2xl text-xs font-black shadow-lg shadow-rose-600/20 active:scale-95 transition-all uppercase whitespace-nowrap"
                  >
                    Salvar Token no Banco
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSaveStoreConfig} className="space-y-5">
              
              <div className={`p-4 border rounded-2xl space-y-4 ${isDarkMode ? 'border-slate-800 bg-slate-950/30' : 'border-slate-200 bg-slate-50/50'}`}>
                <label className="text-xs font-bold flex items-center gap-2">
                  <Camera size={16} className="text-rose-500" /> Foto de Perfil da Loja
                </label>
                
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-20 h-20 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 shrink-0 relative flex items-center justify-center shadow-inner">
                    {previewUrl ? (
                      <img 
                        src={previewUrl} 
                        alt="Logo da Loja" 
                        className="w-full h-full object-cover"
                        onError={() => setPreviewUrl(null)}
                      />
                    ) : (
                      <span className="text-2xl">🏪</span>
                    )}
                  </div>

                  <div className="space-y-2 flex-1 w-full text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <label className="cursor-pointer bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs">
                        <Upload size={14} />
                        <span>{previewUrl ? 'Alterar foto' : 'Selecionar foto'}</span>
                        <input 
                          type="file" 
                          accept="image/png, image/jpeg, image/jpg, image/webp" 
                          onChange={handleFileChange} 
                          className="hidden" 
                        />
                      </label>

                      {selectedFile && (
                        <button 
                          type="button"
                          onClick={handleUploadStoreImage}
                          disabled={isUploadingImage}
                          className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50 flex items-center gap-1.5 active:scale-95"
                        >
                          <Check size={14} />
                          <span>{isUploadingImage ? (uploadStatus || 'Enviando...') : 'Salvar Foto Agora'}</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium">Formatos aceitos: JPG, PNG ou WebP (Máx. 2MB).</p>
                  </div>
                </div>
              </div>

              <div className={`p-5 rounded-2xl border shadow-inner ${isDarkMode ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-50 border-slate-200'} space-y-4`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-extrabold flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-500" /> Funcionamento Automático
                    </h4>
                    <p className="text-[11px] text-slate-400 font-semibold mt-1">A loja abre e fecha sozinha nos horários definidos</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={autoSchedule} onChange={e => setAutoSchedule(e.target.checked)} className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                </div>

                {autoSchedule && (
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div>
                      <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1.5">Hora de Abrir</label>
                      <input type="time" value={openTime} onChange={e => setOpenTime(e.target.value)} className={`w-full px-3 py-2.5 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} border rounded-xl text-xs font-bold outline-none`} />
                    </div>
                    <div>
                      <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1.5">Hora de Fechar</label>
                      <input type="time" value={closeTime} onChange={e => setCloseTime(e.target.value)} className={`w-full px-3 py-2.5 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} border rounded-xl text-xs font-bold outline-none`} />
                    </div>
                  </div>
                )}
              </div>

              <div className={`p-5 rounded-2xl border shadow-inner ${isDarkMode ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-50 border-slate-200'} space-y-4`}>
                <div>
                  <h4 className="text-sm font-extrabold flex items-center gap-2"><Bike className="w-4 h-4 text-rose-500" /> Equipe de Entregadores (Motoboys)</h4>
                  <p className="text-[11px] text-slate-400 font-semibold mt-1">Cadastre os motoboys da sua loja para atribuí-los aos pedidos na hora do despacho.</p>
                </div>
                <div className="flex gap-2">
                  <input type="text" value={newRiderName} onChange={e => setNewRiderName(e.target.value)} placeholder="Nome do Entregador" className={`flex-1 px-4 py-2.5 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} border rounded-xl text-xs font-semibold outline-none focus:border-rose-500`} />
                  <button type="button" onClick={handleAddRider} className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 rounded-xl text-xs font-extrabold active:scale-95 shadow-md">Adicionar</button>
                </div>
                {storeRiders.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {storeRiders.map((rider, i) => (
                      <span key={i} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'}`}>
                        {rider}
                        <button type="button" onClick={() => handleRemoveRider(rider)} className="text-rose-500 hover:text-rose-700 font-bold">✕</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Status de Funcionamento Manual</label>
                <div className={`flex items-center gap-3 ${isDarkMode ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-50 border-slate-200'} p-4.5 border rounded-2xl shadow-inner ${autoSchedule ? 'opacity-50 pointer-events-none' : ''}`}>
                  <input type="checkbox" id="isOpenStoreToggle" checked={isOpenStore} onChange={e => setIsOpenStore(e.target.checked)} className="w-5 h-5 text-rose-600 bg-slate-900 border-slate-800 rounded focus:ring-rose-500" disabled={autoSchedule} />
                  <label htmlFor="isOpenStoreToggle" className="text-xs font-extrabold cursor-pointer">
                    {isOpenStore ? "🟢 Loja Aberta (Aceitando Pedidos)" : "🔴 Loja Fechada (Avisando Clientes)"}
                  </label>
                </div>
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Nome da Loja (Exibido no Cardápio)</label>
                <input type="text" value={customStoreName} onChange={e => setCustomStoreName(e.target.value)} className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} placeholder="Ex: Loja Matriz" />
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Tempo Estimado de Entrega</label>
                <input type="text" value={storeDeliveryEstimate} onChange={e => setStoreDeliveryEstimate(e.target.value)} className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} placeholder="Ex: 35-45 min" />
              </div>

              <div className={`pt-4 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'} space-y-3.5`}>
                <p className="text-xs font-extrabold text-rose-500 uppercase tracking-wider flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Endereço, CEP e Geolocalização da Loja (Origem do Frete)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="text" value={storeCep} onChange={e => setStoreCep(e.target.value)} onBlur={e => handleStoreCepBlur(e.target.value)} placeholder="CEP da Loja" className={`px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} maxLength={8} />
                  <input type="text" value={storeStreet} onChange={e => setStoreStreet(e.target.value)} placeholder="Rua / Avenida" className={`sm:col-span-2 px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input type="text" value={storeNumber} onChange={e => setStoreNumber(e.target.value)} placeholder="Nº" className={`px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} />
                  <input type="text" value={storeCity} onChange={e => setStoreCity(e.target.value)} placeholder="Cidade" className={`px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} />
                  <input type="text" value={storeState} onChange={e => setStoreState(e.target.value)} placeholder="UF (PA)" className={`px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} />
                </div>

                <button type="button" onClick={handleGeocodeStoreAddress} disabled={isGeocoding} className={`w-full ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 border-slate-700/80 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'} border font-extrabold py-3.5 rounded-2xl text-xs transition-all flex items-center justify-center gap-2 shadow-2xs active:scale-95`}>
                  <span>{isGeocoding ? "Buscando coordenadas..." : "🛰️ Geolocalizar por CEP/Endereço da Loja"}</span>
                </button>

                {storeLat !== null && storeLng !== null && (
                  <div className="bg-emerald-950/40 border border-emerald-800/60 p-3.5 rounded-2xl text-xs font-extrabold text-emerald-400 flex items-center gap-2 shadow-inner">
                    <span>✅ Coordenadas gravadas:</span><span className="font-mono">Lat: {storeLat}, Lng: {storeLng}</span>
                  </div>
                )}
              </div>

              <div className={`pt-4 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'} space-y-3.5`}>
                <p className="text-xs font-extrabold text-rose-500 uppercase tracking-wider flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5" /> Configuração de Recebimento
                </p>
                <div>
                  <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Forma de Recebimento Online</label>
                  <select value={paymentType} onChange={e => setPaymentType(e.target.value as any)} className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-extrabold outline-none focus:border-rose-500 shadow-xs`}>
                    <option value="pix_direto">Chave PIX Direta</option>
                    <option value="mercadopago">Mercado Pago (Token de Acesso)</option>
                  </select>
                </div>

                {paymentType === 'pix_direto' ? (
                  <div>
                    <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Sua Chave PIX</label>
                    <input type="text" value={directPixKey} onChange={e => setDirectPixKey(e.target.value)} placeholder="CPF, E-mail, Telefone ou Chave Aleatória" className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-mono outline-none focus:border-rose-500 shadow-xs`} />
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Access Token do Mercado Pago (Produção)</label>
                    <input type="password" value={mpAccessToken} onChange={e => setMpAccessToken(e.target.value)} placeholder="APP_USR-..." className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-mono outline-none focus:border-rose-500 shadow-xs`} />
                  </div>
                )}
              </div>

              <div className={`pt-4 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`}>
                <p className="text-xs font-extrabold mb-3 uppercase tracking-wider">🔗 Links das Redes Sociais</p>
                <div className="space-y-3">
                  <div><label className="text-xs font-extrabold text-slate-400 block mb-1">Link do WhatsApp</label><input type="text" value={whatsappLink} onChange={e => setWhatsappLink(e.target.value)} placeholder="https://wa.me/..." className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} /></div>
                  <div><label className="text-xs font-extrabold text-slate-400 block mb-1">Link do Instagram</label><input type="text" value={instagramLink} onChange={e => setInstagramLink(e.target.value)} placeholder="https://instagram.com/..." className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} /></div>
                </div>
              </div>

              <button type="submit" className="w-full bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-extrabold py-4 px-4 rounded-2xl text-xs tracking-wide shadow-lg shadow-rose-600/20 active:scale-[0.98] transition-all uppercase mt-2 flex items-center justify-center gap-2">
                <Check className="w-4 h-4" /><span>Salvar Configurações, Endereço e Pagamento</span>
              </button>
            </form>
          </div>
        )}

        {/* ABA: PRODUTOS & ADICIONAIS */}
        {adminTab === 'produtos' && (
          <div className="space-y-6">
            <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200'} border p-6 rounded-3xl shadow-xl backdrop-blur-xl space-y-4 transition-colors`}>
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <UtensilsCrossed className="w-5 h-5 text-rose-500" />
                <span>{editingProdId ? 'Editar Produto' : 'Adicionar Novo Produto'}</span>
              </h3>
              <form onSubmit={handleSaveProduct} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Nome do Produto *</label>
                    <input type="text" value={prodName} onChange={e => setProdName(e.target.value)} placeholder="Ex: Pizza Calabresa" className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} />
                  </div>
                  <div>
                    <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Preço (R$) *</label>
                    <input type="text" value={prodPrice} onChange={e => setProdPrice(e.target.value)} placeholder="Ex: 45.00" className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Categoria *</label>
                    <select value={prodCategory} onChange={e => setProdCategory(e.target.value)} className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-extrabold outline-none focus:border-rose-500 shadow-xs`}>
                      <option value="Destaque">Destaque</option>
                      <option value="Açaí">Açaí</option>
                      <option value="Bebidas">Bebidas</option>
                      <option value="Bebidas Alcoólicas">Bebidas Alcoólicas</option>
                      <option value="Carnes / Churrasco">Carnes / Churrasco</option>
                      <option value="Combos">Combos</option>
                      <option value="Comidas típicas">Comidas típicas</option>
                      <option value="Doces e Sobremesas">Doces e Sobremesas</option>
                      <option value="Fitness / Saudável">Fitness / Saudável</option>
                      <option value="Frutos do Mar">Frutos do Mar</option>
                      <option value="Hambúrguer">Hambúrguer</option>
                      <option value="Hot Dog / Cachorro-quente">Hot Dog / Cachorro-quente</option>
                      <option value="Lanches">Lanches</option>
                      <option value="Marmita / Pratos Feitos">Marmita / Pratos Feitos</option>
                      <option value="Massas">Massas</option>
                      <option value="Padaria / Salgados">Padaria / Salgados</option>
                      <option value="Pizza">Pizza</option>
                      <option value="Porções / Petiscos">Porções / Petiscos</option>
                      <option value="Sorvetes">Sorvetes</option>
                      <option value="Sushi / Oriental">Sushi / Oriental</option>
                      <option value="Vegano / Vegetariano">Vegano / Vegetariano</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Link da Imagem (URL)</label>
                    <input type="text" value={prodImage} onChange={e => setProdImage(e.target.value)} placeholder="https://..." className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase tracking-wider">Descrição</label>
                  <input type="text" value={prodDesc} onChange={e => setProdDesc(e.target.value)} placeholder="Ingredientes e detalhes..." className={`w-full px-4.5 py-3.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-rose-500 shadow-xs`} />
                </div>

                <div className={`p-4 rounded-2xl border border-dashed ${isDarkMode ? 'border-slate-700 bg-slate-900/50' : 'border-slate-300 bg-slate-50/50'} space-y-4`}>
                  <div className="flex justify-between items-center">
                     <div>
                       <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">Grupos de Adicionais / Complementos</h4>
                       <p className="text-[10px] text-slate-400 mt-0.5">Ex: "Escolha o Ponto da Carne", "Adicionais Extras"</p>
                     </div>
                     <button type="button" onClick={addComplementGroup} className="bg-rose-600 hover:bg-rose-500 text-white px-3 py-1.5 rounded-xl text-xs font-extrabold active:scale-95 transition-all shadow-xs">+ Novo Grupo</button>
                  </div>

                  {prodComplements.map((group, gIndex) => (
                    <div key={group.id} className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'} space-y-3 shadow-inner`}>
                       <div className="flex justify-between gap-2 items-start">
                          <input type="text" value={group.name} onChange={e => updateComplementGroup(gIndex, 'name', e.target.value)} placeholder="Nome do Grupo (Ex: Escolha o Molho)" className={`flex-1 px-3.5 py-2.5 text-xs font-bold border rounded-xl ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'} outline-none`} />
                          <button type="button" onClick={() => removeComplementGroup(gIndex)} className="text-rose-500 hover:text-rose-700 font-bold p-1">✕</button>
                       </div>
                       <div className="flex gap-4 items-center flex-wrap">
                          <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                            <input type="checkbox" checked={group.isRequired} onChange={e => updateComplementGroup(gIndex, 'isRequired', e.target.checked)} className="rounded text-rose-600 w-4 h-4" /> Obrigatório
                          </label>
                          <div className="flex items-center gap-2 text-xs font-bold">
                             Min: <input type="number" value={group.min} onChange={e => updateComplementGroup(gIndex, 'min', Number(e.target.value))} className={`w-14 p-1.5 border rounded-xl text-center ${isDarkMode?'bg-slate-900 border-slate-700 text-white':'bg-white'}`} min="0" />
                             Max: <input type="number" value={group.max} onChange={e => updateComplementGroup(gIndex, 'max', Number(e.target.value))} className={`w-14 p-1.5 border rounded-xl text-center ${isDarkMode?'bg-slate-900 border-slate-700 text-white':'bg-white'}`} min="1" />
                          </div>
                       </div>
                       
                       <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                         {group.items.map((item, iIndex) => (
                           <div key={iIndex} className="flex gap-2 items-center">
                             <input type="text" value={item.name} onChange={e => updateComplementItem(gIndex, iIndex, 'name', e.target.value)} placeholder="Nome do Item (Ex: Bacon Extras)" className={`flex-1 px-3 py-2 text-xs border rounded-xl ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'} outline-none`} />
                             <span className="text-xs font-bold text-slate-400">R$</span>
                             <input type="number" value={item.price} onChange={e => updateComplementItem(gIndex, iIndex, 'price', Number(e.target.value))} placeholder="0.00" className={`w-24 px-3 py-2 text-xs border rounded-xl ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'} outline-none`} step="0.01" />
                             <button type="button" onClick={() => removeComplementItem(gIndex, iIndex)} className="text-rose-500 font-bold px-2">✕</button>
                           </div>
                         ))}
                         <button type="button" onClick={() => addComplementItem(gIndex)} className="text-[11px] font-extrabold text-emerald-500 hover:text-emerald-600 bg-emerald-500/10 px-3 py-2 rounded-xl transition-colors">+ Adicionar Opção</button>
                       </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2.5 pt-1">
                  {editingProdId && <button type="button" onClick={clearProductForm} className={`px-4 py-3.5 rounded-2xl text-xs font-extrabold ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} active:scale-95`}>Cancelar</button>}
                  <button type="submit" className="bg-rose-600 hover:bg-rose-500 text-white font-extrabold py-3.5 px-5 rounded-2xl text-xs shadow-md shadow-rose-600/20 transition-all active:scale-95 flex items-center gap-1.5">
                    <Plus className="w-4 h-4" /><span>{editingProdId ? 'Atualizar Produto' : 'Cadastrar Produto'}</span>
                  </button>
                </div>
              </form>
            </div>

            <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200'} rounded-3xl shadow-xl backdrop-blur-xl overflow-hidden p-6 space-y-4 transition-colors`}>
              <h3 className="font-extrabold text-base">Seus Produtos ({products.length})</h3>
              <div className={`divide-y ${isDarkMode ? 'divide-slate-800/60' : 'divide-slate-100'} space-y-3`}>
                {products.length === 0 ? (
                  <p className="text-xs text-slate-500 font-semibold text-center py-6">Nenhum produto cadastrado ainda.</p>
                ) : (
                  products.map(p => {
                    const isPausedToday = p.paused_until && new Date(p.paused_until) > new Date();

                    return (
                      <div key={p.id} className={`pt-3.5 flex justify-between items-center ${isPausedToday ? 'opacity-50 grayscale' : ''}`}>
                        <div className="flex items-center gap-4">
                          {p.image ? (
                            <img src={p.image} alt={p.name} className={`w-14 h-14 object-cover rounded-2xl ${isDarkMode ? 'border-slate-800' : 'border-slate-200'} border shrink-0 shadow-2xs`} />
                          ) : (
                            <div className={`w-14 h-14 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-500' : 'bg-slate-100 border-slate-200 text-slate-400'} rounded-2xl border flex items-center justify-center text-[10px] font-extrabold shrink-0`}>Sem foto</div>
                          )}
                          <div>
                            <h4 className="font-extrabold text-sm">{p.name} <span className="text-xs text-rose-500 font-bold">[{p.category}]</span></h4>
                            {isPausedToday && <span className="bg-amber-100 text-amber-800 text-[9px] px-2 py-0.5 rounded-full font-black uppercase ml-2">Esgotado Hoje</span>}
                            <p className="text-xs text-emerald-500 font-mono font-extrabold mt-0.5">R$ {p.price.toFixed(2).replace('.', ',')}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => pauseProductToday(p.id)} className={`p-2.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${isPausedToday ? 'bg-amber-500/20 text-amber-400' : isDarkMode ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`} title="Esgotado Hoje"><Timer className="w-3.5 h-3.5" /></button>
                          <button onClick={() => toggleProductVisibility(p.id, p.is_visible)} className={`px-3 py-2 rounded-xl text-xs font-extrabold transition-all active:scale-95 flex items-center gap-1 ${p.is_visible && !isPausedToday ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/60' : 'bg-amber-950/50 text-amber-400 border border-amber-800/60'}`}>
                            {p.is_visible && !isPausedToday ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}<span className="hidden sm:inline">{p.is_visible && !isPausedToday ? 'Visível' : 'Oculto'}</span>
                          </button>
                          <button onClick={() => handleEditProduct(p)} className={`p-2.5 rounded-xl text-xs font-bold border transition-all active:scale-95 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'}`} title="Editar"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handleDeleteProduct(p.id)} className="bg-rose-950/50 hover:bg-rose-900/50 text-rose-400 p-2.5 rounded-xl text-xs font-bold border border-rose-800/60 active:scale-95" title="Excluir"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ABA: PEDIDOS */}
        {adminTab === 'pedidos' && (
          <div className="space-y-6">
            <div className="relative group">
              <input type="text" placeholder="Pesquisar pedido por nome ou número..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className={`w-full px-4.5 py-4 pl-11 ${isDarkMode ? 'bg-slate-900/90 border-slate-800 text-slate-100 placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'} border rounded-2xl text-xs font-semibold shadow-xl outline-none focus:border-rose-500 transition-all`} />
              <Search className="absolute left-4 top-4 w-4 h-4 text-slate-400" />
            </div>

            <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200'} p-4.5 rounded-3xl border shadow-xl backdrop-blur-xl space-y-3 transition-colors`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-rose-500" /> Monitoramento de Tempo:
                </span>
                <label className={`flex items-center gap-2 cursor-pointer ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-200 hover:bg-slate-800/50' : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200'} px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all select-none shadow-2xs`}>
                  <input type="checkbox" checked={sortByPriority} onChange={e => setSortByPriority(e.target.checked)} className="w-4 h-4 text-rose-600 bg-slate-950 border-slate-800 rounded focus:ring-rose-500" />
                  <span>Ordenar por Prioridade (Atrasados primeiro) ⚡</span>
                </label>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden">
                {[
                  { key: 'todos', label: 'Todos' },
                  { key: 'no_prazo', label: '🟢 No Prazo' },
                  { key: 'proximo_limite', label: '🟡 Próximo do Limite' },
                  { key: 'atrasados', label: '🔴 Atrasados' }
                ].map(f => (
                  <button
                    key={f.key}
                    onClick={() => setOrderTimeFilter(f.key as any)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all whitespace-nowrap active:scale-95 ${
                      orderTimeFilter === f.key 
                        ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-600/20' 
                        : isDarkMode ? 'bg-slate-950/60 text-slate-300 border-slate-800 hover:bg-slate-800/50' : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {(['Pendente', 'Preparando', 'Saiu para Entrega', 'Entregue', 'Recusado'] as const).map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)} className={`p-3.5 rounded-2xl font-extrabold text-xs flex flex-col items-center justify-center gap-1.5 border transition-all active:scale-95 ${
                    activeTab === tab 
                      ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white border-rose-500 shadow-lg shadow-rose-600/20 scale-[1.02]' 
                      : isDarkMode ? 'bg-slate-900/60 text-slate-300 border-slate-800/80 hover:bg-slate-800/50' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{tab}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${activeTab === tab ? 'bg-white/20 text-white' : isDarkMode ? 'bg-slate-950 text-slate-400 border border-slate-800' : 'bg-slate-200 text-slate-700'}`}>
                    {tabCounts[tab]}
                  </span>
                </button>
              ))}
            </div>

            {activeTab === 'Entregue' && orders.filter(o => o.status === 'Entregue').length > 0 && (
              <div className="flex justify-end">
                <button onClick={handleClearFinishedOrdersAdmin} className="bg-rose-950/40 hover:bg-rose-900/50 text-rose-400 border border-rose-800/60 text-xs font-extrabold px-4.5 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow-2xs active:scale-95">
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar Todos os Pedidos Finalizados ({orders.filter(o => o.status === 'Entregue').length})</span>
                </button>
              </div>
            )}

            {activeTab === 'Recusado' && orders.filter(o => o.status === 'Recusado').length > 0 && (
              <div className="flex justify-end">
                <button onClick={handleClearAllRefusedOrdersAdmin} className="bg-rose-950/40 hover:bg-rose-900/50 text-rose-400 border border-rose-800/60 text-xs font-extrabold px-4.5 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow-2xs active:scale-95">
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Ocultar Todos os Pedidos Recusados da Tela ({orders.filter(o => o.status === 'Recusado').length})</span>
                </button>
              </div>
            )}

            <div className="space-y-4">
              {filteredOrders.length === 0 ? (
                <div className={`text-center py-16 ${isDarkMode ? 'bg-slate-900/40 border-slate-800/80 text-slate-500' : 'bg-white border-slate-200 text-slate-400'} rounded-3xl border text-sm font-semibold flex flex-col items-center gap-2 transition-colors`}>
                  <Package className="w-10 h-10 opacity-30" />
                  <span>Nenhum pedido encontrado nesta categoria.</span>
                </div>
              ) : (
                filteredOrders.map(order => {
                  const createdAt = new Date(order.created_at).getTime();
                  const elapsedSec = Math.max(0, Math.floor((nowTick - createdAt) / 1000));
                  const timeLimitMinutes = order.prep_time || getStorePrepMinutes();
                  const totalEstSec = timeLimitMinutes * 60;
                  const remainingSec = totalEstSec - elapsedSec;
                  const isFinished = order.status === 'Entregue' || order.status === 'Recusado';

                  const isExceeded = remainingSec < 0 && !isFinished;
                  const isNearLimit = remainingSec >= 0 && remainingSec <= totalEstSec * 0.2 && !isFinished;
                  const progressPct = isFinished ? 100 : Math.min(100, Math.max(0, Math.round((elapsedSec / totalEstSec) * 100)));

                  const formatTimer = (sec: number) => {
                    const absSec = Math.abs(sec);
                    const h = Math.floor(absSec / 3600);
                    const m = Math.floor((absSec % 3600) / 60);
                    const s = absSec % 60;
                    const res = `${h > 0 ? String(h).padStart(2, '0') + ':' : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
                    return sec < 0 ? `+${res}` : res;
                  };

                  const cardColorClass = isExceeded 
                    ? 'border-2 border-rose-600/80 bg-rose-950/25 shadow-xl shadow-rose-950/30' 
                    : isNearLimit 
                    ? 'border-2 border-amber-500/80 bg-amber-950/25 shadow-xl shadow-amber-950/20' 
                    : isDarkMode ? 'border border-slate-800/80 bg-slate-900/60 shadow-xl' : 'border border-slate-200 bg-white shadow-md';

                  return (
                    <div key={order.id} className={`p-6 rounded-3xl space-y-4 relative backdrop-blur-xl transition-all ${cardColorClass}`}>
                      {order.status !== 'Recusado' ? (
                        <button onClick={() => handleDeleteSingleOrderAdmin(order.id)} className="absolute top-5 right-5 text-slate-400 hover:text-rose-500 text-base font-bold p-1 transition-colors z-10" title="Recusar pedido"><X className="w-4 h-4" /></button>
                      ) : (
                        <button onClick={() => handleDeleteSingleRefusedOrder(order.id)} className="absolute top-5 right-5 text-slate-400 hover:text-rose-500 text-base font-bold p-1 transition-colors z-10" title="Ocultar da tela"><X className="w-4 h-4" /></button>
                      )}

                      <div className={`flex justify-between items-center border-b ${isDarkMode ? 'border-slate-800/80' : 'border-slate-100'} pb-3 pr-8`}>
                        <div className="flex items-center gap-2.5">
                          <h3 className="font-extrabold text-rose-500 text-base">Pedido #{order.id}</h3>
                          {!isFinished && (
                            <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${isExceeded ? 'bg-rose-600 text-white animate-pulse' : isNearLimit ? 'bg-amber-500 text-slate-950' : 'bg-emerald-600 text-white'}`}>
                              {isExceeded ? '🔴 ATRASADO' : isNearLimit ? '🟡 PRÓXIMO DO LIMITE' : '🟢 NO PRAZO'}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono font-bold text-slate-400">
                          {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      {!isFinished && (
                        <div className={`${isDarkMode ? 'bg-slate-950/80 border-slate-800/80' : 'bg-slate-50 border-slate-200'} p-4 rounded-2xl border space-y-3 shadow-inner`}>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-rose-500" /> Controle de Tempo:
                            </span>
                            <div className="flex items-center gap-2">
                              <input 
                                type="number" 
                                defaultValue={order.prep_time || getStorePrepMinutes()} 
                                className={`w-16 p-1.5 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} border rounded-xl text-xs font-extrabold text-center outline-none focus:border-rose-500`}
                                onBlur={async (e) => {
                                  const val = parseInt(e.target.value, 10) || getStorePrepMinutes();
                                  if (user && user.id) {
                                    await supabase.from('orders').update({ prep_time: val }).eq('id', order.id).eq('user_id', user.id);
                                    addToast("Tempo estimado atualizado.", "info");
                                  }
                                }}
                              />
                              <span className="text-xs font-bold text-slate-400">min est.</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-center text-xs">
                            <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800/60' : 'bg-white border-slate-200'} p-2.5 rounded-xl border`}>
                              <span className="text-[10px] font-extrabold text-slate-500 block uppercase">Decorrido</span>
                              <span className="font-extrabold font-mono text-sm">{formatTimer(elapsedSec)}</span>
                            </div>
                            <div className={`p-2.5 rounded-xl border ${isExceeded ? 'bg-rose-950/60 border-rose-800/80 text-rose-300' : isDarkMode ? 'bg-slate-900 border-slate-800/60' : 'bg-white border-slate-200'}`}>
                              <span className="text-[10px] font-extrabold opacity-75 block uppercase">{isExceeded ? 'Excedido' : 'Restante'}</span>
                              <span className="font-extrabold font-mono text-sm">{formatTimer(remainingSec)}</span>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[10px] font-extrabold text-slate-400">
                              <span>Progresso</span><span>{progressPct}%</span>
                            </div>
                            <div className={`w-full ${isDarkMode ? 'bg-slate-900 border-slate-800/60' : 'bg-slate-200 border-slate-300'} rounded-full h-2.5 overflow-hidden border`}>
                              <div className={`h-full rounded-full transition-all duration-500 ${isExceeded ? 'bg-rose-600' : isNearLimit ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${progressPct}%` }}></div>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className={`text-xs space-y-1.5 ${isDarkMode ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-50 border-slate-200'} p-4 rounded-2xl border`}>
                        <p><b className="text-slate-400 font-normal">Cliente:</b> <span className="font-extrabold">{order.customer_name}</span></p>
                        <p><b className="text-slate-400 font-normal">Telefone:</b> {order.phone}</p>
                        <p><b className="text-slate-400 font-normal">Endereço:</b> {order.address}</p>
                        {order.delivery_rider && (
                           <p className="flex items-center gap-1.5 mt-2 text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2.5 py-1.5 rounded-lg border border-emerald-100 dark:border-emerald-800 font-bold"><Bike className="w-3.5 h-3.5" /> Entregador: {order.delivery_rider}</p>
                        )}
                      </div>

                      <div className="text-xs space-y-2">
                        <p className="font-extrabold text-slate-400 uppercase tracking-wider text-[11px]">Itens do Pedido:</p>
                        <div className="space-y-2">
                          {Array.isArray(order.items) && order.items.map((it: any, idx: number) => (
                            <div key={idx} className={`flex flex-col font-semibold border-b ${isDarkMode ? 'border-slate-800/60' : 'border-slate-100'} pb-2 last:border-0`}>
                              <div className="flex justify-between text-xs font-extrabold">
                                <span>{it.quantity}x {it.name}</span>
                                <span className="font-mono text-rose-500">R$ {(it.price * it.quantity).toFixed(2).replace('.', ',')}</span>
                              </div>
                              {it.observation && <span className="text-xs text-amber-500 font-bold italic mt-0.5">Obs: {it.observation}</span>}
                              {it.selectedComplements && Array.isArray(it.selectedComplements) && it.selectedComplements.map((comp: any, cIdx: number) => (
                                <span key={cIdx} className="text-[10px] text-slate-500 pl-3 mt-0.5">+ {comp.name} {comp.price > 0 && `(R$ ${comp.price.toFixed(2)})`}</span>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className={`flex justify-between items-center pt-3 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`}>
                        <span className="font-extrabold text-base">Total: R$ {order.total.toFixed(2).replace('.', ',')}</span>
                        <div className="flex gap-2 relative">
                          {order.status === 'Pendente' && <button onClick={() => updateOrderStatus(order.id, 'Preparando')} className="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2.5 rounded-xl font-extrabold text-xs shadow-md shadow-amber-600/20 transition-all active:scale-95">Aceitar 🍳</button>}
                          
                          {order.status === 'Preparando' && (
                             <>
                               <button onClick={() => handleDispatchOrder(order.id)} className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-extrabold text-xs shadow-md active:scale-95">Enviar 🛵</button>
                               {dispatchingOrderId === order.id && (
                                 <div className="absolute bottom-full right-0 mb-2 w-64 p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl z-50 flex flex-col gap-2.5 animate-fadeIn">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Atribuir Entregador</span>
                                    <select value={selectedRider} onChange={e => setSelectedRider(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-bold dark:bg-slate-950 dark:border-slate-800 dark:text-white">
                                       <option value="">(Sem Entregador Definido)</option>
                                       {storeRiders.map((r, i) => <option key={i} value={r}>{r}</option>)}
                                    </select>
                                    <div className="flex gap-2">
                                      <button onClick={() => setDispatchingOrderId(null)} className="flex-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 py-2 rounded-xl text-xs font-bold">Cancelar</button>
                                      <button onClick={confirmDispatch} className="flex-1 bg-emerald-600 text-white py-2 rounded-xl text-xs font-bold shadow-md">Confirmar</button>
                                    </div>
                                 </div>
                               )}
                             </>
                          )}

                          {order.status === 'Saiu para Entrega' && <button onClick={() => updateOrderStatus(order.id, 'Entregue')} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl font-extrabold text-xs shadow-md active:scale-95">Concluir ✓</button>}
                          {order.status === 'Entregue' && <span className="text-xs font-extrabold text-blue-400 bg-blue-950/50 px-3.5 py-2 rounded-xl border border-blue-800/60">Finalizado 📦</span>}
                          {order.status === 'Recusado' && (
                            <button onClick={() => updateOrderStatus(order.id, 'Pendente')} className="bg-amber-600 hover:bg-amber-500 text-white px-4 py-2.5 rounded-xl font-extrabold text-xs shadow-md transition-all active:scale-95 flex items-center gap-1">
                              <RefreshCw className="w-3.5 h-3.5" /><span>Restaurar Pedido</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className={`pt-2 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`}>
                        <button onClick={() => setOpenChatId(openChatId === order.id ? null : order.id)} className={`w-full ${isDarkMode ? 'bg-slate-950 hover:bg-slate-800/80 border-slate-800 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'} py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all border shadow-2xs active:scale-98`}>
                          <MessageSquare className="w-4 h-4 text-rose-500" />
                          <span>Mensagens do Pedido</span> 
                          {order.chat_history && order.chat_history.length > 0 && <span className="bg-rose-600 text-white text-[10px] px-2 py-0.5 rounded-full font-extrabold">{order.chat_history.length}</span>}
                        </button>
                        
                        {openChatId === order.id && (
                          <div className={`mt-3 ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'} border rounded-2xl p-4 space-y-3 shadow-inner`}>
                            <div className="max-h-48 overflow-y-auto space-y-2.5 pr-1">
                              {(!order.chat_history || order.chat_history.length === 0) ? (
                                <p className="text-xs text-slate-500 font-semibold text-center py-2">Nenhuma mensagem ainda.</p>
                              ) : (
                                order.chat_history.map((msg, i) => (
                                  <div key={i} className={`flex ${msg.sender === 'store' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`px-4 py-2.5 rounded-2xl text-xs font-semibold max-w-[85%] shadow-2xs ${msg.sender === 'store' ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white rounded-tr-none' : isDarkMode ? 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none' : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'}`}>
                                      {msg.text}
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                            <div className={`flex gap-2 pt-3 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`}>
                              <input type="text" value={chatMessage} onChange={e => setChatMessage(e.target.value)} placeholder="Responder ao cliente..." className={`flex-1 px-3.5 py-2.5 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} border rounded-xl text-xs font-semibold outline-none focus:border-rose-500`} />
                              <button onClick={() => handleSendAdminMessage(order)} className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 rounded-xl text-xs font-extrabold shadow-md shadow-rose-600/20 transition-all active:scale-95 flex items-center gap-1">
                                <Send className="w-3.5 h-3.5" /><span>Enviar</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {storeLinkModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn" onClick={() => setStoreLinkModal(false)}>
            <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} border w-full max-w-md p-6 rounded-3xl shadow-2xl space-y-5 relative transition-all`} onClick={e => e.stopPropagation()}>
              <div className={`flex justify-between items-center border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'} pb-3.5`}>
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <Share2 className="w-4 h-4 text-rose-500" /><span>Link Exclusivo da Loja</span>
                </h3>
                <button onClick={() => setStoreLinkModal(false)} className="text-slate-400 hover:text-rose-500 font-bold text-lg px-2"><X className="w-5 h-5" /></button>
              </div>
              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'} font-mono text-xs text-rose-500 font-extrabold break-all select-all shadow-inner`}>{generatedLink}</div>
              <button onClick={() => { navigator.clipboard.writeText(generatedLink); addToast("Link copiado para a área de transferência!", "success"); }} className="w-full bg-rose-600 hover:bg-rose-500 text-white font-extrabold py-3.5 rounded-2xl text-xs shadow-lg shadow-rose-600/20 transition-all active:scale-95 flex items-center justify-center gap-2">
                <Copy className="w-4 h-4" /><span>Copiar Link</span>
              </button>
              <button onClick={() => window.open(`https://api.whatsapp.com/send?text=` + encodeURIComponent("Peça por este link: " + generatedLink), '_blank')} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3.5 rounded-2xl text-xs shadow-lg shadow-emerald-600/20 transition-all active:scale-95 flex items-center justify-center gap-2">
                <ExternalLink className="w-4 h-4" /><span>Compartilhar WhatsApp</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}