import React from 'react';
import { Order } from '../types';

interface OrderTrackingProps {
  trackingOrderId: number | null;
  setTrackingOrderId: (id: number | null) => void;
  myOrders: Order[];
  getStorePrepMinutes: () => number;
  elapsedSeconds: number;
}

export function OrderTracking({ trackingOrderId, setTrackingOrderId, myOrders, getStorePrepMinutes, elapsedSeconds }: OrderTrackingProps) {
  if (trackingOrderId === null) return null;

  const trOrder = myOrders.find(o => o.id === trackingOrderId);
  if (!trOrder) return null;

  // TRAVA DE SEGURANÇA: Bloqueia o rastreio se o pedido foi recusado/cancelado
  if (trOrder.status === 'Recusado') {
    return (
      <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn" onClick={() => setTrackingOrderId(null)}>
        <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl text-center space-y-4 border border-slate-200/60" onClick={e => e.stopPropagation()}>
          <div className="text-5xl mb-2">❌</div>
          <h3 className="text-xl font-black text-slate-950">Pedido Cancelado</h3>
          <p className="text-sm font-medium text-slate-500">Este pedido foi cancelado ou recusado e não está mais em andamento.</p>
          <button onClick={() => setTrackingOrderId(null)} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-4 rounded-2xl text-xs shadow-md transition-all active:scale-95 mt-2">
            Fechar Rastreio
          </button>
        </div>
      </div>
    );
  }

  const estMinutes = trOrder.prep_time || getStorePrepMinutes();
  const totalEstSeconds = estMinutes * 60;
  const progressPercent = trOrder.status === 'Entregue' ? 100 : Math.min(100, Math.round((elapsedSeconds / totalEstSeconds) * 100));

  const steps = [
    { key: 'Pendente', label: 'Pedido recebido', icon: '📥' },
    { key: 'Confirmado', label: 'Pedido confirmado', icon: '✅' },
    { key: 'Preparando', label: 'Em preparação', icon: '🍳' },
    { key: 'Saiu para Entrega', label: 'Saiu para entrega', icon: '🛵' },
    { key: 'Entregue', label: 'Entregue', icon: '📦' }
  ];

  const currentStatusIndex = steps.findIndex(s => s.key.toLowerCase() === trOrder.status.toLowerCase()) !== -1 
    ? steps.findIndex(s => s.key.toLowerCase() === trOrder.status.toLowerCase()) 
    : trOrder.status === 'Pendente' ? 0 : 2;

  // Função auxiliar para retornar cores de alto contraste baseadas no status
  const getStatusBadgeStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pendente':
        return 'bg-amber-400 text-slate-950 border-amber-500 font-black';
      case 'confirmado':
        return 'bg-blue-600 text-white border-blue-700 font-black';
      case 'preparando':
        return 'bg-indigo-600 text-white border-indigo-700 font-black';
      case 'saiu para entrega':
        return 'bg-orange-600 text-white border-orange-700 font-black';
      case 'entregue':
        return 'bg-emerald-600 text-white border-emerald-700 font-black';
      default:
        return 'bg-slate-900 text-white border-slate-950 font-black';
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn" onClick={() => setTrackingOrderId(null)}>
      <div className="bg-white w-full max-w-md rounded-[2.5rem] p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto border border-slate-200/60 relative" onClick={e => e.stopPropagation()}>
        
        <div className="flex justify-between items-center border-b border-slate-100 pb-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-100">Tempo Real</span>
            <h3 className="text-xl font-black text-slate-950 mt-2">Pedido #{trOrder.id}</h3>
          </div>
          <button onClick={() => setTrackingOrderId(null)} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold transition-colors">✕</button>
        </div>

        <div className="bg-gradient-to-br from-rose-600 to-orange-600 p-6 rounded-3xl text-white shadow-xl shadow-rose-600/20 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-rose-100 uppercase tracking-wider">Status Atual</span>
            {/* Badge de Status com Alto Contraste */}
            <span className={`text-xs px-4 py-1.5 rounded-full shadow-md border uppercase tracking-wide ${getStatusBadgeStyle(trOrder.status)}`}>
              {trOrder.status}
            </span>
          </div>
          <div className="pt-1">
            <p className="text-3xl font-black">{estMinutes} min</p>
            <p className="text-xs text-rose-100 font-medium">Previsão estimada de {trOrder.delivery_type === 'retirada' ? 'preparo' : 'entrega'}</p>
          </div>

          {/* 🛵 NOME DO MOTOBOY: Exibe apenas se o lojista definiu um entregador e o pedido saiu ou foi entregue */}
          {trOrder.delivery_rider && (trOrder.status === 'Saiu para Entrega' || trOrder.status === 'Entregue') && (
            <div className="pt-3 border-t border-white/20 flex items-center gap-2 text-xs font-extrabold text-white">
              <span className="bg-white/20 p-1.5 rounded-xl">🛵</span>
              <span>Entregador responsável: <span className="underline decoration-white/40">{trOrder.delivery_rider}</span></span>
            </div>
          )}
        </div>

        <div className="space-y-4 bg-slate-50 p-5 rounded-3xl border border-slate-200/60">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-600">
              <span>Progresso do Pedido</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-3.5 overflow-hidden shadow-inner p-0.5">
              <div className="bg-gradient-to-r from-rose-500 to-emerald-500 h-full rounded-full transition-all duration-1000 shadow-sm" style={{ width: `${progressPercent}%` }}></div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Etapas</h4>
          <div className="space-y-3 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {steps.map((st, idx) => {
              const isCompleted = idx <= currentStatusIndex;
              const isCurrent = idx === currentStatusIndex;
              return (
                <div key={st.key} className="flex items-center gap-4 relative z-10">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all shadow-sm ${isCurrent ? 'bg-rose-600 text-white ring-4 ring-rose-100 scale-110' : isCompleted ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                    {isCompleted ? '✓' : st.icon}
                  </div>
                  <div className="flex-1">
                    <p className={`text-xs ${isCurrent ? 'text-rose-600 font-black text-sm' : isCompleted ? 'text-slate-900 font-bold' : 'text-slate-400 font-medium'}`}>{st.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button onClick={() => setTrackingOrderId(null)} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-4 rounded-2xl text-xs shadow-md transition-all active:scale-95">
          Voltar ao Cardápio
        </button>
      </div>
    </div>
  );
}