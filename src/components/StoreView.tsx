import React, { useState, useRef, useEffect } from 'react';
import { MenuItem, Order, Review, CartItem } from '../types';

interface StoreViewProps {
  customStoreName: string;
  storeImageUrl?: string | null; // URL da foto da loja vinda do Supabase
  storeRating: number;
  storeReviewsCount: number;
  storeIsOpen: boolean;
  calculatedKm: number | null;
  storeDeliveryEstimate: string;
  realtimeDistanceText: string;
  
  // Cardápio
  menuItems: MenuItem[];
  loadingProducts: boolean;
  handleAddToCart: (item: MenuItem) => void;
  cart: CartItem[]; 

  // Pedidos & Chat
  myOrders: Order[];
  handleClearFinishedClientOrders: () => void;
  handleRemoveSingleClientOrder: (id: number) => void;
  handleCancelClientOrder: (id: number) => void;
  handleConfirmDeliveryByClient: (id: number) => void;
  setTrackingOrderId: (id: number) => void;
  handleOpenReviewModal: (order: Order) => void;
  openChatId: number | null;
  setOpenChatId: (id: number | null) => void;
  chatMessage: string;
  setChatMessage: (msg: string) => void;
  handleSendClientMessage: (order: Order) => void;

  // Avaliações
  reviews: Review[];
  existingReviewsMap: { [orderId: number]: Review };

  // Autenticação / Perfil
  clientSession?: { name: string; phone: string; email: string } | null;
  onOpenAuthModal?: () => void;
}

export function StoreView(props: StoreViewProps) {
  const [viewMode, setViewMode] = useState<'cardapio' | 'pedidos' | 'avaliacoes'>('cardapio');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [reviewFilter, setReviewFilter] = useState<'todas' | '5' | '4' | '3' | '2' | '1'>('todas');
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Filtra por busca e garante que categorias dinâmicas funcionem
  const filteredMenuItems = props.menuItems.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // EXTRAÇÃO DINÂMICA DE CATEGORIAS
  const uniqueCategories = Array.from(new Set(filteredMenuItems.map(item => item.category).filter(Boolean)));
  
  // ORDENAÇÃO
  const availableCategories = uniqueCategories.sort((a, b) => {
    if (a.toLowerCase().includes('destaque')) return -1;
    if (b.toLowerCase().includes('destaque')) return 1;
    return a.localeCompare(b);
  });

  const groupedItems = availableCategories.map(cat => ({ 
    name: cat, 
    items: filteredMenuItems.filter(i => i.category === cat) 
  }));

  useEffect(() => {
    if (availableCategories.length > 0 && !availableCategories.includes(activeCategory)) {
      setActiveCategory(availableCategories[0]);
    }
  }, [availableCategories, activeCategory]);

  const scrollToCategory = (cat: string) => {
    setActiveCategory(cat);
    const index = availableCategories.indexOf(cat);
    if (index !== -1 && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ left: scrollContainerRef.current.offsetWidth * index, behavior: 'smooth' });
    }
  };

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const index = Math.round(scrollContainerRef.current.scrollLeft / scrollContainerRef.current.offsetWidth);
      if (availableCategories[index]) setActiveCategory(availableCategories[index]);
    }
  };

  // Helper robusto para tratar a URL da imagem da loja
  const getStoreImageUrl = (): string | null => {
    const rawUrl = props.storeImageUrl;
    if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.trim() === '') return null;
    return rawUrl.trim();
  };

  const getProductImage = (item: any): string | null => {
    const rawUrl = item.image_url || item.image || item.photo_url || item.imageUrl;
    if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.trim() === '') return null;
    
    const clean = rawUrl.trim();
    if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('data:image')) {
      return clean;
    }
    return clean.startsWith('/') ? clean : `/${clean}`;
  };

  const storeImg = getStoreImageUrl();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-fadeIn">
      
      {/* Header da Loja com Botão de Voltar, Nome e Perfil Integrado */}
      <header className="bg-white/90 backdrop-blur-xl p-4 rounded-3xl border border-slate-200/60 shadow-sm sticky top-4 z-30 flex items-center justify-between gap-3">
        <button 
          onClick={() => { window.location.href = '/'; }} 
          className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold transition-all flex items-center gap-1.5 shrink-0 active:scale-95 shadow-2xs"
        >
          <span>←</span> <span className="hidden sm:inline">Voltar às Lojas</span>
        </button>

        <div className="flex-1 bg-slate-50 px-3 py-2 rounded-2xl border border-slate-200/60 flex items-center gap-2 overflow-hidden">
          <span className="text-rose-600 shrink-0 text-sm">📍</span>
          <div className="truncate text-xs sm:text-sm font-black text-slate-900">{props.customStoreName}</div>
        </div>

        {/* Botão de Entrar / Perfil Integrado */}
        {props.onOpenAuthModal && (
          <button 
            onClick={props.onOpenAuthModal}
            className="group bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/80 hover:border-rose-300 px-3 py-2 rounded-2xl text-xs font-black shadow-sm transition-all active:scale-95 flex items-center gap-2 shrink-0"
            title={props.clientSession ? `Conectado como ${props.clientSession.name}` : "Fazer login ou acessar meus dados"}
          >
            {props.clientSession ? (
              <>
                <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-rose-600 to-orange-500 text-white flex items-center justify-center text-[9px] font-black shadow-sm group-hover:scale-105 transition-transform">
                  {props.clientSession.name ? props.clientSession.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <span className="tracking-tight text-slate-800 hidden md:inline">
                  {props.clientSession.name.split(' ')[0]}
                </span>
                <span className="text-rose-500 text-[10px] font-bold">●</span>
              </>
            ) : (
              <>
                <span className="text-xs">👤</span>
                <span className="tracking-wide text-slate-700 group-hover:text-rose-600 transition-colors hidden sm:inline">Entrar</span>
              </>
            )}
          </button>
        )}
      </header>

      {/* Banner da Loja com Foto de Perfil Dinâmica */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200/60 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-gradient-to-br from-rose-50 to-orange-50 border-2 border-slate-200/80 shrink-0 relative shadow-inner flex items-center justify-center">
              {storeImg ? (
                <img 
                  src={storeImg} 
                  alt={props.customStoreName} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <span className="text-3xl">🏪</span>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-black text-slate-950 text-xl sm:text-2xl leading-tight truncate">{props.customStoreName}</h2>
              <p className="text-xs font-medium text-slate-400 mt-1">Excelência em sabor e agilidade</p>
            </div>
          </div>
          
          <div 
            className="flex items-center gap-1.5 bg-amber-50 text-amber-900 border border-amber-200/80 text-xs font-black px-3.5 py-2 rounded-2xl cursor-pointer hover:bg-amber-100/80 transition-all active:scale-95 shadow-2xs shrink-0" 
            onClick={() => { setViewMode('avaliacoes'); window.scrollTo(0,0); }}
          >
            <span>⭐</span>
            <span>{props.storeRating}</span>
            <span className="text-amber-700/70 font-semibold">({props.storeReviewsCount})</span>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600 border-t border-slate-100 pt-4">
          <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
            📍 {props.calculatedKm !== null ? `${props.calculatedKm} km de distância` : 'Calcule sua taxa'}
          </span>
          <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
            ⏱️ {props.storeDeliveryEstimate}
          </span>
        </div>

        {props.realtimeDistanceText && (
          <div className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-100 px-4 py-3 rounded-2xl animate-fadeIn">
            {props.realtimeDistanceText}
          </div>
        )}
      </div>

      {!props.storeIsOpen && (
        <div className="bg-rose-600 text-white p-4 rounded-2xl shadow-md text-center font-bold text-xs flex items-center justify-center gap-2 shadow-rose-600/20">
          <span>🔴</span>
          <span>Loja fechada no momento. Volte mais tarde para fazer pedidos!</span>
        </div>
      )}

      {/* Busca no Cardápio */}
      <div className="relative">
        <span className="absolute inset-y-0 left-4 flex items-center text-slate-400">🔍</span>
        <input 
          type="text" 
          placeholder="Pesquisar itens no cardápio..." 
          value={searchQuery} 
          onChange={e => setSearchQuery(e.target.value)} 
          className="w-full pl-12 pr-10 py-4 bg-white border border-slate-200/80 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 shadow-sm outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all placeholder:text-slate-400" 
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} className="absolute inset-y-0 right-4 flex items-center text-slate-400 hover:text-slate-600 text-xs font-bold w-8 justify-center">
            ✕
          </button>
        )}
      </div>

      {/* Abas de Navegação */}
      <div className="bg-slate-200/70 p-1.5 rounded-2xl flex gap-1.5 border border-slate-300/50 shadow-inner">
        <button onClick={() => {setViewMode('cardapio'); window.scrollTo(0,0);}} className={`flex-1 py-3 rounded-xl font-black text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${viewMode === 'cardapio' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/50'}`}>
          <span>🍔</span> Cardápio
        </button>
        <button onClick={() => {setViewMode('pedidos'); window.scrollTo(0,0);}} className={`flex-1 py-3 rounded-xl font-black text-xs sm:text-sm transition-all relative flex items-center justify-center gap-2 ${viewMode === 'pedidos' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/50'}`}>
          <span>📋</span> Pedidos
          {props.myOrders.filter(o => o.status !== 'Entregue' && o.status !== 'Recusado').length > 0 && <span className="absolute top-2.5 right-3 w-2.5 h-2.5 bg-rose-600 rounded-full animate-ping"></span>}
        </button>
        <button onClick={() => {setViewMode('avaliacoes'); window.scrollTo(0,0);}} className={`flex-1 py-3 rounded-xl font-black text-xs sm:text-sm transition-all flex items-center justify-center gap-2 ${viewMode === 'avaliacoes' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/50'}`}>
          <span>⭐</span> Avaliações
        </button>
      </div>

      {/* ABA: AVALIAÇÕES */}
      {viewMode === 'avaliacoes' && (
        <div className="space-y-4">
           <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200/60 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                <div>
                  <h3 className="text-3xl font-black text-slate-950 flex items-center gap-2"><span>⭐</span> {props.storeRating}</h3>
                  <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-wider">Baseado em {props.storeReviewsCount} avaliações</p>
                </div>
              </div>
              <div className="flex gap-2 overflow-x-auto pt-2 pb-1 [&::-webkit-scrollbar]:hidden">
                {(['todas', '5', '4', '3', '2', '1'] as const).map(f => (
                  <button key={f} onClick={() => setReviewFilter(f)} className={`px-4 py-2.5 rounded-xl text-xs font-black border transition-all whitespace-nowrap active:scale-95 ${reviewFilter === f ? 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/20' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'}`}>
                    {f === 'todas' ? 'Todas' : `${f} ⭐`}
                  </button>
                ))}
              </div>
           </div>
           
           <div className="space-y-3.5 pb-8">
              {props.reviews.filter(r => reviewFilter === 'todas' || r.rating === Number(reviewFilter)).length === 0 ? (
                <div className="text-center py-16 bg-white rounded-[2.5rem] border border-slate-200/60 shadow-sm flex flex-col items-center gap-2">
                  <span className="text-4xl opacity-50">⭐</span>
                  <span className="text-slate-700 font-black text-sm">Nenhuma avaliação encontrada.</span>
                </div>
              ) : (
                props.reviews.filter(r => reviewFilter === 'todas' || r.rating === Number(reviewFilter)).map(rev => (
                  <div key={rev.id} className="bg-white border border-slate-200/60 p-5 rounded-[2rem] shadow-sm space-y-2.5">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-slate-950 text-sm">{rev.customer_name}</span>
                      <span className="text-[11px] font-semibold text-slate-400">{new Date(rev.created_at).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="flex text-amber-400 text-sm gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (<span key={i}>{i < rev.rating ? '★' : '☆'}</span>))}
                    </div>
                    {rev.comment && <p className="text-xs sm:text-sm text-slate-700 font-medium pt-1 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-100">{rev.comment}</p>}
                  </div>
                ))
              )}
           </div>
        </div>
      )}

      {/* ABA: PEDIDOS */}
      {viewMode === 'pedidos' && (
         <div className="space-y-4 pb-8">
            <div className="flex justify-between items-center px-1">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">Seus Pedidos Recentes</h3>
              {props.myOrders.some(o => o.status === 'Entregue' || o.status === 'Recusado') && (
                <button onClick={props.handleClearFinishedClientOrders} className="bg-slate-100 text-slate-600 border border-slate-200 text-xs font-black px-3.5 py-2 rounded-xl hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-all active:scale-95 flex items-center gap-1.5 shadow-2xs">
                  <span>🗑️</span> Limpar Histórico
                </button>
              )}
            </div>

            {props.myOrders.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-[2.5rem] border border-slate-200/60 shadow-sm space-y-4 flex flex-col items-center">
                <span className="text-5xl opacity-80">🛒</span>
                <div className="space-y-1">
                  <p className="text-base text-slate-900 font-black">Nenhum pedido realizado.</p>
                  <p className="text-xs text-slate-400">Seus pedidos locais aparecerão armazenados aqui.</p>
                </div>
                <button onClick={() => setViewMode('cardapio')} className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-black px-6 py-3.5 rounded-2xl shadow-lg shadow-rose-600/25 transition-all active:scale-95">Ver Cardápio</button>
              </div>
            ) : (
              props.myOrders.map(order => {
                const hasReviewed = props.existingReviewsMap[order.id];
                return (
                  <div key={order.id} className="bg-white border border-slate-200/60 p-5 sm:p-6 rounded-[2.5rem] shadow-sm space-y-4 relative">
                    {(order.status === 'Entregue' || order.status === 'Recusado') && (
                      <button onClick={() => props.handleRemoveSingleClientOrder(order.id)} className="absolute top-5 right-5 text-slate-400 hover:text-rose-700 text-sm font-black w-8 h-8 flex items-center justify-center rounded-full bg-slate-50 hover:bg-rose-50 transition-colors">✕</button>
                    )}

                    <div className="flex justify-between items-center border-b border-slate-100 pb-4 pr-10">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Pedido #{order.id}</span>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">{new Date(order.created_at).toLocaleString('pt-BR')}</p>
                      </div>
                      <span className={`text-[10px] px-3 py-1.5 rounded-full font-black uppercase tracking-wider shadow-2xs ${order.status === 'Entregue' ? 'bg-sky-50 text-sky-700 border border-sky-200' : order.status === 'Recusado' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-50 text-slate-700'}`}>
                        {order.status}
                      </span>
                    </div>
                    
                    <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                      <div>
                        <span className="text-[11px] font-bold text-slate-400 block uppercase">Total Geral</span>
                        <span className="font-black text-slate-950 text-base sm:text-lg text-rose-600">R$ {order.total.toFixed(2).replace('.', ',')}</span>
                      </div>
                      <div className="flex gap-2 items-center flex-wrap justify-end">
                        {order.status !== 'Recusado' && (
                          <button onClick={() => props.setTrackingOrderId(order.id)} className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all active:scale-95 flex items-center gap-1.5 shadow-2xs"><span>📍</span> Rastrear</button>
                        )}
                        {order.status === 'Pendente' && (
                          <button onClick={() => props.handleCancelClientOrder(order.id)} className="bg-rose-50 hover:bg-rose-100 text-rose-700 px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all active:scale-95">Cancelar</button>
                        )}
                        {order.status === 'Saiu para Entrega' && (
                          <button onClick={() => props.handleConfirmDeliveryByClient(order.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-2xl font-black text-xs shadow-md shadow-emerald-600/20 transition-all active:scale-95">✓ Recebi</button>
                        )}
                      </div>
                    </div>

                    {order.status === 'Entregue' && (
                      <div className="pt-2">
                        <button onClick={() => props.handleOpenReviewModal(order)} className={`w-full py-3 rounded-2xl text-xs font-black shadow-sm border transition-all active:scale-95 ${hasReviewed ? 'bg-amber-50 text-amber-900 border-amber-300' : 'bg-rose-600 text-white border-rose-600'}`}>
                          {hasReviewed ? '⭐ Alterar Avaliação' : '⭐ Avaliar Este Pedido'}
                        </button>
                      </div>
                    )}
                    
                    <div className="pt-2 border-t border-slate-100">
                      <button onClick={() => props.setOpenChatId(props.openChatId === order.id ? null : order.id)} className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 py-3 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition-all border border-slate-200/80 shadow-2xs active:scale-98">
                        <span>💬</span> Chat com o Lojista
                      </button>
                      
                      {props.openChatId === order.id && (
                        <div className="mt-3 bg-slate-50 border border-slate-200/80 rounded-3xl p-4 space-y-4 shadow-inner">
                          {/* Histórico de Mensagens do Chat */}
                          <div className="max-h-60 overflow-y-auto space-y-2.5 pr-1">
                            {(!order.chat_history || order.chat_history.length === 0) ? (
                              <p className="text-center text-xs text-slate-400 py-4 font-semibold">Nenhuma mensagem ainda. Envie uma dúvida para a loja!</p>
                            ) : (
                              order.chat_history.map((msg, idx) => {
                                const isClient = msg.sender === 'client';
                                return (
                                  <div key={idx} className={`flex flex-col ${isClient ? 'items-end' : 'items-start'}`}>
                                    <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-xs font-medium shadow-2xs ${isClient ? 'bg-rose-600 text-white rounded-br-xs' : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs'}`}>
                                      <p>{msg.text}</p>
                                    </div>
                                    <span className="text-[9px] text-slate-400 mt-0.5 px-1 font-bold">
                                      {new Date(msg.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          {/* Campo de Envio */}
                          <div className="flex gap-2 pt-2 border-t border-slate-200/60">
                            <input 
                              type="text" 
                              value={props.chatMessage} 
                              onChange={e => props.setChatMessage(e.target.value)} 
                              onKeyDown={e => { if (e.key === 'Enter') props.handleSendClientMessage(order); }}
                              placeholder="Digite sua mensagem..." 
                              className="flex-1 p-3 bg-white border border-slate-200 rounded-2xl text-xs font-semibold text-slate-900 outline-none focus:border-rose-500 shadow-2xs transition-all" 
                            />
                            <button onClick={() => props.handleSendClientMessage(order)} className="bg-rose-600 hover:bg-rose-700 text-white px-5 py-3 rounded-2xl text-xs font-black shadow-md shadow-rose-600/20 transition-all active:scale-95 shrink-0">Enviar</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
         </div>
      )}

      {/* ABA: CARDÁPIO */}
      {viewMode === 'cardapio' && (
        <>
          {props.loadingProducts ? (
            <div className="space-y-4">
                <div className="flex gap-3 overflow-hidden mb-6">
                  {[1,2,3,4].map(i => <div key={i} className="w-24 h-10 bg-slate-200/80 rounded-2xl animate-pulse shrink-0"></div>)}
                </div>
            </div>
          ) : (
            <>
              {availableCategories.length > 0 && (
                <div className="sticky top-20 bg-white/95 backdrop-blur-xl shadow-xs z-20 pb-2 border-b border-slate-100">
                  <div className="flex overflow-x-auto gap-3 py-2 [&::-webkit-scrollbar]:hidden">
                    {availableCategories.map(cat => (
                      <button key={cat} onClick={() => scrollToCategory(cat)} className={`whitespace-nowrap px-4 py-2.5 rounded-2xl font-black text-xs sm:text-sm transition-all outline-none active:scale-95 shadow-2xs ${activeCategory === cat ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {availableCategories.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-[2.5rem] border border-slate-200/60 shadow-sm flex flex-col items-center gap-2">
                  <span className="text-4xl opacity-50">🍔</span>
                  <span className="text-slate-700 font-black text-sm">Nenhum produto encontrado.</span>
                </div>
              ) : (
                <main ref={scrollContainerRef} onScroll={handleScroll} className="flex overflow-x-auto snap-x snap-mandatory pt-2 [&::-webkit-scrollbar]:hidden items-start scroll-smooth" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                  {groupedItems.map((group) => (
                    <section key={group.name} className="w-full shrink-0 snap-center px-1 mb-8">
                      <h3 className="font-black text-slate-900 mb-4 text-sm sm:text-base flex items-center gap-2">
                        {group.name.toLowerCase().includes('destaque') ? `⭐ Mais Vendidos e ${group.name}` : group.name}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {group.items.map(item => {
                          const inCart = props.cart.find(c => c.id === item.id);
                          const imageUrl = getProductImage(item);
                          return (
                            <div key={item.id} className="bg-white p-4 rounded-[2rem] border border-slate-200/60 shadow-sm flex items-center justify-between gap-4 transition-all hover:border-rose-200">
                              
                              {/* Foto do Produto Otimizada */}
                              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-rose-50 to-orange-50 border border-rose-100 shrink-0 relative shadow-inner flex items-center justify-center">
                                {imageUrl ? (
                                  <img 
                                    src={imageUrl} 
                                    alt={item.name} 
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <span className="text-2xl">🍽️</span>
                                )}
                              </div>

                              <div className="flex-1 space-y-1 min-w-0">
                                <h4 className="font-black text-slate-950 text-sm leading-snug truncate">{item.name}</h4>
                                {item.description && <p className="text-[11px] font-medium text-slate-500 line-clamp-2">{item.description}</p>}
                                <p className="text-xs font-black text-rose-600 pt-1">R$ {item.price.toFixed(2).replace('.', ',')}</p>
                              </div>

                              <div className="shrink-0 flex flex-col items-end gap-2">
                                <button 
                                  onClick={() => props.handleAddToCart(item)}
                                  className="bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white w-10 h-10 rounded-2xl font-black text-sm flex items-center justify-center transition-all shadow-2xs active:scale-90 border border-rose-100 group"
                                >
                                  <span className="group-hover:scale-110 transition-transform">+</span>
                                </button>
                                {inCart && (
                                  <span className="text-[10px] font-black bg-rose-600 text-white px-2 py-0.5 rounded-full shadow-2xs">
                                    {inCart.quantity}x
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </main>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}