import React, { useState } from 'react';
import { StoreProfile } from '../types';

interface MarketplaceViewProps {
  stores: StoreProfile[];
  loadingStores: boolean;
  clientSession?: { name: string; phone: string; email: string } | null;
  onOpenAuthModal?: () => void;
}

export function MarketplaceView({ stores, loadingStores, clientSession, onOpenAuthModal }: MarketplaceViewProps) {
  // Estado de busca local para alta performance
  const [marketSearch, setMarketSearch] = useState('');

  // Filtragem robusta de estabelecimentos
  const filteredStores = stores.filter(s => {
    const query = marketSearch.toLowerCase().trim();
    const name = s.store_name?.toLowerCase() || '';
    const email = s.email?.toLowerCase() || '';
    return name.includes(query) || email.includes(query);
  });

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-fadeIn">
      
      {/* Header do Marketplace com Parceria e Perfil Integrados */}
      <header className="flex items-center justify-between bg-white/90 backdrop-blur-xl p-4 sm:p-5 rounded-3xl border border-slate-200/60 shadow-sm sticky top-4 z-30 gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rose-600 to-orange-500 flex items-center justify-center text-white text-xl shadow-lg shadow-rose-500/30 shrink-0">
            🛍️
          </div>
          <div className="truncate">
            <h1 className="text-xs sm:text-sm font-black tracking-tight text-slate-900 uppercase truncate">Égua da Fome</h1>
            <p className="text-[11px] font-semibold text-slate-400 truncate">Marketplace de Delivery</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 shrink-0">
          {/* Ação de Parceria */}
          <a 
            href="/seja-parceiro" 
            className="bg-slate-900 hover:bg-slate-800 text-white px-3.5 sm:px-4 py-2.5 rounded-2xl text-xs font-black shadow-md shadow-slate-900/10 transition-all active:scale-95 flex items-center gap-1.5"
            aria-label="Seja um parceiro do marketplace"
          >
            <span>🤝</span>
            <span className="hidden sm:inline">Seja Parceiro</span>
          </a>

          {/* Botão de Entrar / Perfil Integrado */}
          {onOpenAuthModal && (
            <button 
              onClick={onOpenAuthModal}
              className="group bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/80 hover:border-rose-300 px-3 py-2.5 rounded-2xl text-xs font-black shadow-sm transition-all active:scale-95 flex items-center gap-2"
              title={clientSession ? `Conectado como ${clientSession.name}` : "Fazer login ou acessar meus dados"}
            >
              {clientSession ? (
                <>
                  <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-rose-600 to-orange-500 text-white flex items-center justify-center text-[9px] font-black shadow-sm group-hover:scale-105 transition-transform">
                    {clientSession.name ? clientSession.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <span className="tracking-tight text-slate-800 hidden md:inline">
                    {clientSession.name.split(' ')[0]}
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
        </div>
      </header>

      {/* Banner Promocional */}
      <div className="relative overflow-hidden bg-gradient-to-br from-rose-600 via-rose-600 to-orange-600 rounded-[2.5rem] p-6 sm:p-8 text-white shadow-xl shadow-rose-600/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="space-y-2.5 z-10 max-w-md">
          <span className="inline-block bg-white/20 backdrop-blur-md text-white font-black text-[10px] px-3.5 py-1.5 rounded-full uppercase tracking-wider shadow-inner">
            ⚡ Pedidos Rápidos
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">O melhor da culinária local na sua porta.</h2>
          <p className="text-xs sm:text-sm text-rose-100 font-medium leading-relaxed">Explore estabelecimentos parceiros, compare cardápios e peça com agilidade.</p>
        </div>
        <div className="text-5xl shrink-0 z-10 bg-white/15 p-4 rounded-3xl backdrop-blur-md shadow-inner border border-white/20 hidden sm:block">
          🚀
        </div>
      </div>

      {/* Input de Busca Otimizado */}
      <div className="relative">
        <span className="absolute inset-y-0 left-4 flex items-center text-slate-400 pointer-events-none">🔍</span>
        <input 
          type="text" 
          placeholder="Buscar estabelecimentos por nome..." 
          value={marketSearch}
          onChange={e => setMarketSearch(e.target.value)}
          className="w-full pl-12 pr-10 py-4 bg-white border border-slate-200/80 rounded-2xl text-xs sm:text-sm font-semibold text-slate-900 shadow-sm outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all placeholder:text-slate-400"
        />
        {marketSearch && (
          <button 
            onClick={() => setMarketSearch('')} 
            className="absolute inset-y-0 right-3 px-2 flex items-center text-slate-400 hover:text-slate-700 text-xs font-bold transition-colors"
            title="Limpar busca"
          >
            ✕
          </button>
        )}
      </div>

      {/* Grid de Lojas */}
      <div className="space-y-3.5 pt-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">
            Lojas Disponíveis ({filteredStores.length})
          </h3>
        </div>

        {loadingStores ? (
          <div className="text-center py-24 bg-white rounded-[2rem] border border-slate-200/60 shadow-sm space-y-3">
            <div className="w-8 h-8 border-3 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-slate-500 font-semibold">Carregando lojas disponíveis...</p>
          </div>
        ) : filteredStores.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-[2rem] border border-slate-200/60 shadow-sm flex flex-col items-center justify-center gap-3 px-4">
            <span className="text-4xl opacity-60">🏪</span>
            <p className="text-sm text-slate-800 font-bold">Nenhuma loja encontrada</p>
            <p className="text-xs text-slate-400 max-w-xs">Não encontramos nenhum estabelecimento correspondente a "{marketSearch}". Tente buscar por outro termo.</p>
            <button
              onClick={() => setMarketSearch('')}
              className="mt-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
            >
              Limpar busca
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredStores.map(store => (
              <div 
                key={store.id} 
                onClick={() => { window.location.href = `/?loja=${encodeURIComponent(store.slug)}`; }}
                className="bg-white p-5 rounded-[2rem] border border-slate-200/60 shadow-sm flex items-center justify-between cursor-pointer active:scale-[0.98] transition-all duration-200 hover:border-rose-300 hover:shadow-md hover:shadow-rose-500/5 group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  {/* Foto de Perfil da Loja ou Fallback de Emoji */}
                  <div className="w-16 h-16 bg-gradient-to-br from-rose-50 to-orange-50 rounded-2xl border border-rose-100 overflow-hidden flex items-center justify-center text-2xl shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-300 relative">
                    {store.store_image_url ? (
                      <img 
                        src={store.store_image_url} 
                        alt={store.store_name} 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <span>🍔</span>
                    )}
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <h4 className="font-black text-slate-900 text-sm sm:text-base leading-snug group-hover:text-rose-600 transition-colors truncate">
                      {store.store_name}
                    </h4>
                    
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                      <span className="flex items-center gap-1 text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200/60 font-bold">
                        ⭐ {store.rating || 4.8}
                      </span>
                      <span>•</span>
                      <span className="text-slate-600">⏱️ {store.delivery_time || '35-45 min'}</span>
                    </div>

                    <div className="flex items-center gap-1.5 pt-0.5">
                      <span className={`w-2 h-2 rounded-full ${store.is_open ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
                      <span className={`text-[11px] font-bold ${store.is_open ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {store.is_open ? 'Aberta Agora' : 'Fechada'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="w-10 h-10 bg-slate-50 group-hover:bg-rose-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:text-rose-600 font-bold text-xs border border-slate-100 transition-all shrink-0">
                  ➔
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}