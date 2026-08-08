"use client";
import React, { useState, useEffect, useRef } from 'react';
import { supabase, sanitizeInput } from '@/lib/supabase';
import { Package, Clock, Search, X, MessageSquare, Send, RefreshCw, Bike, Volume2, VolumeX } from 'lucide-react';

export default function OrdersTab({ user, isDarkMode, isSoundMuted, addToast }: any) {
  const [orders, setOrders] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'Pendente' | 'Preparando' | 'Saiu para Entrega' | 'Entregue' | 'Recusado'>('Pendente');
  const [searchTerm, setSearchTerm] = useState('');
  const [nowTick, setNowTick] = useState(Date.now());
  const [orderTimeFilter, setOrderTimeFilter] = useState<'todos' | 'no_prazo' | 'proximo_limite' | 'atrasados'>('todos');
  const [sortByPriority, setSortByPriority] = useState(false);
  const [openChatId, setOpenChatId] = useState<number | null>(null);
  const [chatMessage, setChatMessage] = useState('');
  const [storeRiders, setStoreRiders] = useState<string[]>([]);
  const [dispatchingOrderId, setDispatchingOrderId] = useState<number | null>(null);
  const [selectedRider, setSelectedRider] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio('/notification.mp3');
    loadOrders();
    loadRiders();
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadOrders = async () => {
    const { data } = await supabase.from('orders').select('*').eq('user_id', user.id).order('id', { ascending: false });
    if (data) setOrders(data);
  };

  const loadRiders = async () => {
    const { data } = await supabase.from('store_settings').select('riders').eq('user_id', user.id).single();
    if (data?.riders) setStoreRiders(data.riders);
  };

  const updateOrderStatus = async (id: number, newStatus: string, riderName?: string) => {
    const payload: any = { status: newStatus };
    if (riderName) payload.delivery_rider = riderName;
    await supabase.from('orders').update(payload).eq('id', id);
    loadOrders();
    addToast(`Pedido #${id} atualizado para: ${newStatus}`, "success");
  };

  const handleDeleteSingleOrderAdmin = async (orderId: number) => {
    if (!confirm(`Recusar pedido #${orderId}?`)) return;
    await supabase.from('orders').update({ status: 'Recusado' }).eq('id', orderId);
    loadOrders(); addToast("Pedido recusado.", "info");
  };

  const handleDeleteSingleRefusedOrder = async (orderId: number) => {
    if (!confirm(`Deseja remover o pedido #${orderId} da sua tela?`)) return;
    setOrders(prev => prev.filter(o => o.id !== orderId));
  };

  const handleSendAdminMessage = async (order: any) => {
    if (!chatMessage.trim()) return;
    const newMsg = { sender: 'store', text: sanitizeInput(chatMessage), time: new Date().toISOString() };
    const updatedHistory = [...(order.chat_history || []), newMsg];
    await supabase.from('orders').update({ chat_history: updatedHistory }).eq('id', order.id);
    setChatMessage(''); loadOrders();
  };

  // Lógica original de filtro e prioridade preservada
  const filteredOrders = orders.filter(o => {
    if (o.status !== activeTab) return false;
    if (searchTerm && !o.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) && !String(o.id).includes(searchTerm)) return false;
    if (orderTimeFilter !== 'todos' && o.status !== 'Entregue' && o.status !== 'Recusado') {
      const created = new Date(o.created_at).getTime();
      const elapsed = Math.floor((nowTick - created) / 1000);
      const limit = (o.prep_time || 45) * 60;
      const rem = limit - elapsed;
      if (orderTimeFilter === 'atrasados' && rem >= 0) return false;
      if (orderTimeFilter === 'proximo_limite' && (rem < 0 || rem > limit * 0.2)) return false;
      if (orderTimeFilter === 'no_prazo' && (rem < 0 || rem <= limit * 0.2)) return false;
    }
    return true;
  });

  if (sortByPriority) {
    filteredOrders.sort((a, b) => {
       const pA = a.status === 'Entregue' ? 3 : 0; 
       const pB = b.status === 'Entregue' ? 3 : 0;
       return pA - pB;
    });
  }

  return (
    <div className="space-y-6">
      {/* Search e Filtros Originais */}
      <div className="relative group">
         <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Pesquisar pedido..." className="w-full p-4 border rounded-2xl text-xs" />
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {(['Pendente', 'Preparando', 'Saiu para Entrega', 'Entregue', 'Recusado'] as const).map(tab => (
           <button key={tab} onClick={() => setActiveTab(tab)} className={`p-3 rounded-xl font-black text-xs ${activeTab === tab ? 'bg-rose-600 text-white' : 'bg-slate-200'}`}>{tab}</button>
        ))}
      </div>

      {filteredOrders.map(order => (
        <div key={order.id} className="p-6 rounded-3xl border bg-white space-y-4">
           <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-black text-rose-500">Pedido #{order.id}</h3>
              <span className="text-xs font-mono">{new Date(order.created_at).toLocaleTimeString()}</span>
           </div>
           
           <div className="text-xs space-y-1">
             <p><b>Cliente:</b> {order.customer_name}</p>
             <p><b>Endereço:</b> {order.address}</p>
             {order.delivery_rider && <p className="text-emerald-600 font-bold">🛵 Motoboy: {order.delivery_rider}</p>}
           </div>

           <div className="flex gap-2">
             {order.status === 'Pendente' && <button onClick={() => updateStatus(order.id, 'Preparando')} className="bg-amber-600 text-white px-4 py-2 rounded-xl text-xs font-bold">Aceitar</button>}
             {order.status === 'Preparando' && (
                <div className="relative">
                  <button onClick={() => setDispatchingOrderId(order.id)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold">Enviar</button>
                  {dispatchingOrderId === order.id && (
                     <div className="absolute right-0 top-full mt-2 p-3 bg-white border rounded-xl shadow-xl w-48 z-20">
                       <select onChange={e => setSelectedRider(e.target.value)} className="w-full text-xs border p-2 mb-2"><option>Selecione Motoboy</option>{storeRiders.map(r => <option key={r}>{r}</option>)}</select>
                       <button onClick={() => { updateStatus(order.id, 'Saiu para Entrega', selectedRider); setDispatchingOrderId(null); }} className="w-full bg-emerald-600 text-white py-2 rounded-lg text-xs font-bold">Confirmar</button>
                     </div>
                  )}
                </div>
             )}
             {order.status === 'Saiu para Entrega' && <button onClick={() => updateStatus(order.id, 'Entregue')} className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold">Concluir</button>}
           </div>
           
           <button onClick={() => setOpenChatId(openChatId === order.id ? null : order.id)} className="text-xs font-bold text-rose-600 underline">Mensagens</button>
        </div>
      ))}
    </div>
  );
}