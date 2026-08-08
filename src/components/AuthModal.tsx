import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (clientData: { name: string; phone: string; email: string }) => void;
  addToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export function AuthModal({ isOpen, onClose, onLoginSuccess, addToast }: AuthModalProps) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleClientLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !name.trim()) {
      addToast("Preencha seu nome e telefone.", "error");
      return;
    }

    setLoading(true);
    try {
      // Salvamos/Identificamos o cliente localmente e no estado global
      const clientData = { name: name.trim(), phone: phone.trim(), email: `${phone.replace(/\D/g, '')}@cliente.com` };
      localStorage.setItem('@Delivery:ClientSession', JSON.stringify(clientData));
      
      addToast("Identificado com sucesso!", "success");
      onLoginSuccess(clientData);
      onClose();
    } catch (err) {
      addToast("Erro ao realizar login.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn" onClick={onClose}>
      <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-6 sm:p-8 shadow-2xl space-y-6 relative border border-slate-200/60" onClick={e => e.stopPropagation()}>
        
        <div className="flex justify-between items-center border-b border-slate-100 pb-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-100">Área do Cliente</span>
            <h3 className="text-xl font-black text-slate-950 mt-2">Identificação</h3>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold transition-colors">✕</button>
        </div>

        <form onSubmit={handleClientLogin} className="space-y-4">
          <div>
            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">Seu Nome *</label>
            <input 
              type="text" 
              placeholder="Ex: Madson Cleiton" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="w-full p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-bold text-slate-900 outline-none focus:border-rose-500 focus:bg-white transition-all shadow-2xs" 
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-500 uppercase tracking-wider mb-1 ml-1">Seu WhatsApp / Telefone *</label>
            <input 
              type="tel" 
              placeholder="Ex: 91992717314" 
              value={phone} 
              onChange={e => setPhone(e.target.value)} 
              className="w-full p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-bold text-slate-900 outline-none focus:border-rose-500 focus:bg-white transition-all shadow-2xs" 
            />
          </div>

          <button 
            type="submit" 
            disabled={loading} 
            className="w-full bg-rose-600 hover:bg-rose-700 text-white font-black py-4 rounded-2xl text-xs shadow-lg shadow-rose-600/25 transition-all active:scale-95 mt-2"
          >
            {loading ? "Entrando..." : "Acessar / Salvar Dados"}
          </button>
        </form>
      </div>
    </div>
  );
}