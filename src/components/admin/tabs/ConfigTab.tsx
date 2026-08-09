"use client";
import React, { useState, useEffect } from 'react';
import { supabase, sanitizeInput, isValidUrl, sanitizeCep } from '@/lib/supabase';
import { Settings, MapPin, DollarSign, Clock, Bike } from 'lucide-react';
import { StoreImageUpload } from '../StoreImageUpload'; // Importando o novo componente isolado

export default function ConfigTab({ user, isDarkMode, addToast }: { user: any; isDarkMode: boolean; addToast: any }) {
  const [customStoreName, setCustomStoreName] = useState("");
  const [isOpenStore, setIsOpenStore] = useState(true);
  const [storeDeliveryEstimate, setStoreDeliveryEstimate] = useState("35-45 min");
  const [storeCep, setStoreCep] = useState('');
  const [storeStreet, setStoreStreet] = useState('');
  const [storeNumber, setStoreNumber] = useState('');
  const [storeCity, setStoreCity] = useState('');
  const [storeState, setStoreState] = useState('');
  const [storeLat, setStoreLat] = useState<number | null>(null);
  const [storeLng, setStoreLng] = useState<number | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);

  // Estado da URL da foto da loja gerenciado aqui
  const [storeImageUrl, setStoreImageUrl] = useState<string | null>(null);

  const [autoSchedule, setAutoSchedule] = useState(false);
  const [openTime, setOpenTime] = useState('18:00');
  const [closeTime, setCloseTime] = useState('23:00');

  const [storeRiders, setStoreRiders] = useState<string[]>([]);
  const [newRiderName, setNewRiderName] = useState('');

  const [whatsappLink, setWhatsappLink] = useState('');
  const [instagramLink, setInstagramLink] = useState('');
  const [facebookLink, setFacebookLink] = useState('');
  const [twitterLink, setTwitterLink] = useState('');

  const [paymentType, setPaymentType] = useState<'pix_direto' | 'mercadopago'>('pix_direto');
  const [directPixKey, setDirectPixKey] = useState('');
  const [mpAccessToken, setMpAccessToken] = useState('');

  useEffect(() => { 
    if (user?.id) loadSettings(); 
  }, [user]);

  const loadSettings = async () => {
    const { data } = await supabase.from('store_settings').select('*').eq('user_id', user.id).maybeSingle();
    if (data) {
      setCustomStoreName(data.store_name || "");
      setIsOpenStore(data.is_open ?? true);
      setStoreDeliveryEstimate(data.delivery_estimate || "");
      setAutoSchedule(data.auto_schedule || false);
      setOpenTime(data.open_time || '18:00');
      setCloseTime(data.close_time || '23:00');
      setStoreRiders(data.riders || []);
      setStoreCep(data.store_cep || "");
      setStoreStreet(data.store_street || "");
      setStoreNumber(data.store_number || "");
      setStoreCity(data.store_city || "");
      setStoreState(data.store_state || "");
      setStoreLat(data.latitude ?? null);
      setStoreLng(data.longitude ?? null);
      setStoreImageUrl(data.store_image_url || null);
      setWhatsappLink(data.whatsapp || "");
      setInstagramLink(data.instagram || "");
      setFacebookLink(data.facebook || "");
      setTwitterLink(data.twitter || "");
      setPaymentType(data.payment_type || 'pix_direto');
      setDirectPixKey(data.direct_pix_key || "");
      setMpAccessToken(data.mp_access_token || "");
    }
  };

  // ... (todas as suas funções auxiliares como handleStoreCepBlur, handleGeocodeStoreAddress, handleSave continuam iguais)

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
        addToast("Coordenadas obtidas com sucesso!", "success");
      } else {
        addToast("Não foi possível encontrar as coordenadas.", "error");
      }
    } catch (err) {
      addToast("Erro ao buscar coordenadas geográficas.", "error");
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleAddRider = () => {
    const name = sanitizeInput(newRiderName);
    if (!name) return;
    if (storeRiders.includes(name)) { addToast("Entregador já cadastrado.", "error"); return; }
    setStoreRiders([...storeRiders, name]);
    setNewRiderName('');
  };

  const handleRemoveRider = (name: string) => setStoreRiders(storeRiders.filter(r => r !== name));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (whatsappLink && !isValidUrl(whatsappLink)) { addToast("O link do WhatsApp é inválido.", "error"); return; }
    if (instagramLink && !isValidUrl(instagramLink)) { addToast("O link do Instagram é inválido.", "error"); return; }
    if (facebookLink && !isValidUrl(facebookLink)) { addToast("O link do Facebook é inválido.", "error"); return; }
    if (twitterLink && !isValidUrl(twitterLink)) { addToast("O link do Twitter é inválido.", "error"); return; }

    const { error } = await supabase.from('store_settings').upsert({
      user_id: user.id,
      store_name: sanitizeInput(customStoreName),
      is_open: isOpenStore,
      auto_schedule: autoSchedule,
      open_time: openTime,
      close_time: closeTime,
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
    }, { onConflict: 'user_id' });

    if (error) {
      addToast("Erro ao salvar: " + error.message, "error");
    } else {
      await supabase.from('profiles').update({ mp_access_token: sanitizeInput(mpAccessToken) }).eq('id', user.id);
      addToast("Configurações e status salvos com sucesso!", "success");
    }
  };

  return (
    <form onSubmit={handleSave} className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'} border p-6 rounded-3xl space-y-6 shadow-xl`}>
      <h3 className="font-bold flex items-center gap-2 text-base"><Settings className="text-rose-500 w-5 h-5" /> Configurações Gerais da Loja</h3>

      {/* COMPONENTE ISOLADO DA FOTO DA LOJA */}
      <StoreImageUpload 
        user={user}
        isDarkMode={isDarkMode}
        addToast={addToast}
        currentImageUrl={storeImageUrl}
        onImageUpdated={(newUrl) => setStoreImageUrl(newUrl)}
      />

      {/* Automação de Horários */}
      <div className="p-4 border rounded-2xl space-y-3 dark:border-slate-800">
         <div className="flex justify-between items-center">
            <label className="text-xs font-bold flex items-center gap-2"><Clock size={16}/> Funcionamento Automático por Horário</label>
            <input type="checkbox" checked={autoSchedule} onChange={e => setAutoSchedule(e.target.checked)} className="w-4 h-4 text-rose-600 rounded" />
         </div>
         {autoSchedule && (
           <div className="grid grid-cols-2 gap-4 pt-2">
             <div>
               <label className="text-[10px] font-bold text-slate-400 block mb-1">Abre às</label>
               <input type="time" value={openTime} onChange={e => setOpenTime(e.target.value)} className="w-full p-2 border rounded-xl text-xs dark:bg-slate-950 dark:border-slate-800" />
             </div>
             <div>
               <label className="text-[10px] font-bold text-slate-400 block mb-1">Fecha às</label>
               <input type="time" value={closeTime} onChange={e => setCloseTime(e.target.value)} className="w-full p-2 border rounded-xl text-xs dark:bg-slate-950 dark:border-slate-800" />
             </div>
           </div>
         )}
      </div>

      {/* Status Manual */}
      <div className={`p-4 border rounded-2xl space-y-2 dark:border-slate-800 ${autoSchedule ? 'opacity-50 pointer-events-none' : ''}`}>
        <label className="text-xs font-bold block uppercase text-slate-400">Status Manual da Loja</label>
        <div className="flex items-center gap-3">
          <input type="checkbox" id="openToggle" checked={isOpenStore} onChange={e => setIsOpenStore(e.target.checked)} className="w-5 h-5 text-rose-600 rounded" disabled={autoSchedule} />
          <label htmlFor="openToggle" className="text-xs font-extrabold cursor-pointer">
            {isOpenStore ? "🟢 Loja Aberta (Aceitando Pedidos)" : "🔴 Loja Fechada (Avisando Clientes)"}
          </label>
        </div>
      </div>

      {/* Entregadores */}
      <div className="p-4 border rounded-2xl space-y-3 dark:border-slate-800">
        <label className="text-xs font-bold flex items-center gap-2"><Bike size={16}/> Equipe de Entregadores (Motoboys)</label>
        <div className="flex gap-2">
          <input value={newRiderName} onChange={e => setNewRiderName(e.target.value)} placeholder="Nome do Motoboy" className="flex-1 p-2.5 border rounded-xl text-xs dark:bg-slate-950 dark:border-slate-800" />
          <button type="button" onClick={handleAddRider} className="bg-rose-600 text-white px-4 rounded-xl text-xs font-bold">Adicionar</button>
        </div>
        {storeRiders.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
             {storeRiders.map(r => (
               <span key={r} className="bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-2 border dark:border-slate-700">
                 {r} <button type="button" onClick={() => handleRemoveRider(r)} className="text-rose-500 font-bold">✕</button>
               </span>
             ))}
          </div>
        )}
      </div>

      {/* Dados Básicos */}
      <div className="space-y-3">
        <div>
          <label className="text-xs font-bold text-slate-400 block mb-1">Nome da Loja</label>
          <input value={customStoreName} onChange={e => setCustomStoreName(e.target.value)} placeholder="Nome da Loja" className="w-full p-3 border rounded-xl text-xs dark:bg-slate-950 dark:border-slate-800" />
        </div>
        <div>
          <label className="text-xs font-bold text-slate-400 block mb-1">Tempo Estimado de Entrega</label>
          <input value={storeDeliveryEstimate} onChange={e => setStoreDeliveryEstimate(e.target.value)} placeholder="Ex: 35-45 min" className="w-full p-3 border rounded-xl text-xs dark:bg-slate-950 dark:border-slate-800" />
        </div>
      </div>

      {/* Endereço e Geolocalização */}
      <div className="pt-4 border-t dark:border-slate-800 space-y-3">
        <p className="text-xs font-extrabold text-rose-500 uppercase tracking-wider flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5" /> Endereço, CEP e Geolocalização da Loja
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" value={storeCep} onChange={e => setStoreCep(e.target.value)} onBlur={e => handleStoreCepBlur(e.target.value)} placeholder="CEP" className="px-4.5 py-3 border rounded-2xl text-xs dark:bg-slate-950 dark:border-slate-800" maxLength={8} />
          <input type="text" value={storeStreet} onChange={e => setStoreStreet(e.target.value)} placeholder="Rua / Avenida" className="sm:col-span-2 px-4.5 py-3 border rounded-2xl text-xs dark:bg-slate-950 dark:border-slate-800" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <input type="text" value={storeNumber} onChange={e => setStoreNumber(e.target.value)} placeholder="Nº" className="px-4.5 py-3 border rounded-2xl text-xs dark:bg-slate-950 dark:border-slate-800" />
          <input type="text" value={storeCity} onChange={e => setStoreCity(e.target.value)} placeholder="Cidade" className="px-4.5 py-3 border rounded-2xl text-xs dark:bg-slate-950 dark:border-slate-800" />
          <input type="text" value={storeState} onChange={e => setStoreState(e.target.value)} placeholder="UF" className="px-4.5 py-3 border rounded-2xl text-xs dark:bg-slate-950 dark:border-slate-800" />
        </div>

        <button type="button" onClick={handleGeocodeStoreAddress} disabled={isGeocoding} className="w-full bg-slate-100 dark:bg-slate-800 border dark:border-slate-700 font-extrabold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2">
          <span>{isGeocoding ? "Buscando coordenadas..." : "🛰️ Geolocalizar por CEP/Endereço"}</span>
        </button>

        {storeLat !== null && storeLng !== null && (
          <div className="bg-emerald-950/40 border border-emerald-800/60 p-3.5 rounded-2xl text-xs font-extrabold text-emerald-400 flex items-center gap-2">
            <span>✅ Coordenadas gravadas:</span><span className="font-mono">Lat: {storeLat}, Lng: {storeLng}</span>
          </div>
        )}
      </div>

      {/* Pagamentos */}
      <div className="pt-4 border-t dark:border-slate-800 space-y-3">
        <p className="text-xs font-extrabold text-rose-500 uppercase tracking-wider flex items-center gap-1">
          <DollarSign className="w-3.5 h-3.5" /> Configuração de Recebimento
        </p>
        <div>
          <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase">Forma de Recebimento</label>
          <select value={paymentType} onChange={e => setPaymentType(e.target.value as any)} className="w-full px-4.5 py-3 border rounded-2xl text-xs font-extrabold dark:bg-slate-950 dark:border-slate-800">
            <option value="pix_direto">Chave PIX Direta</option>
            <option value="mercadopago">Mercado Pago (Token de Acesso)</option>
          </select>
        </div>

        {paymentType === 'pix_direto' ? (
          <div>
            <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase">Sua Chave PIX</label>
            <input type="text" value={directPixKey} onChange={e => setDirectPixKey(e.target.value)} placeholder="Chave PIX" className="w-full px-4.5 py-3 border rounded-2xl text-xs font-mono dark:bg-slate-900 dark:border-slate-800" />
          </div>
        ) : (
          <div>
            <label className="text-xs font-extrabold text-slate-400 block mb-1.5 uppercase">Access Token do Mercado Pago</label>
            <input type="password" value={mpAccessToken} onChange={e => setMpAccessToken(e.target.value)} placeholder="APP_USR-..." className="w-full px-4.5 py-3 border rounded-2xl text-xs font-mono dark:bg-slate-900 dark:border-slate-800" />
          </div>
        )}
      </div>

      {/* Redes Sociais */}
      <div className="pt-4 border-t dark:border-slate-800 space-y-3">
        <p className="text-xs font-extrabold uppercase tracking-wider">🔗 Links das Redes Sociais</p>
        <div>
          <label className="text-xs font-extrabold text-slate-400 block mb-1">WhatsApp</label>
          <input type="text" value={whatsappLink} onChange={e => setWhatsappLink(e.target.value)} placeholder="https://wa.me/..." className="w-full px-4.5 py-3 border rounded-2xl text-xs dark:bg-slate-950 dark:border-slate-800" />
        </div>
        <div>
          <label className="text-xs font-extrabold text-slate-400 block mb-1">Instagram</label>
          <input type="text" value={instagramLink} onChange={e => setInstagramLink(e.target.value)} placeholder="https://instagram.com/..." className="w-full px-4.5 py-3 border rounded-2xl text-xs dark:bg-slate-950 dark:border-slate-800" />
        </div>
      </div>

      <button type="submit" className="w-full bg-rose-600 hover:bg-rose-500 text-white font-extrabold py-4 rounded-2xl text-xs tracking-wide shadow-lg uppercase transition-all">
        Salvar Configurações
      </button>
    </form>
  );
}