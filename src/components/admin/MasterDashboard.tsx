"use client";
import React, { useState, useEffect } from 'react';
import { Shield, Sun, Moon, LogOut, Search, Settings, X, CreditCard, Calendar, Clock, CheckCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface UserProfile {
  id: string;
  email: string;
  full_name?: string;
  cpf?: string;
  subscription_status?: 'ativo' | 'pendente' | 'bloqueado';
  expires_at?: string; // Novo campo para o SaaS
}

interface MasterDashboardProps {
  user: any;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  handleLogout: () => void;
  addToast: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export default function MasterDashboard({ user, isDarkMode, setIsDarkMode, handleLogout, addToast }: MasterDashboardProps) {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [masterSearch, setMasterSearch] = useState('');
  
  // Estados de edição do lojista
  const [selectedProfile, setSelectedProfile] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editCpf, setEditCpf] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editSubscription, setEditSubscription] = useState<'ativo' | 'pendente' | 'bloqueado'>('ativo');
  const [editExpiresAt, setEditExpiresAt] = useState<string>('');

  // Estados de Configuração da Plataforma
  const [masterToken, setMasterToken] = useState('');
  const [isSavingToken, setIsSavingToken] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    fetchProfiles();
    fetchMasterSettings();
  }, []);

  const fetchProfiles = async () => {
    // Agora buscamos também o campo expires_at
    const { data, error } = await supabase
      .from('profiles')
      .select('*, expires_at')
      .neq('email', 'madsondamasceno90@gmail.com')
      .neq('email', 'madson@master.com');
    if (data) setProfiles(data);
    if (error) addToast("Erro ao carregar lojistas.", "error");
  };

  const fetchMasterSettings = async () => {
    const { data } = await supabase.from('master_settings').select('mp_access_token').limit(1).maybeSingle();
    if (data && data.mp_access_token) {
      setMasterToken(data.mp_access_token);
    }
  };

  const handleSaveMasterToken = async () => {
    setIsSavingToken(true);
    const cleanToken = masterToken.trim();
    
    // Verifica se já existe um registro
    const { data: existing } = await supabase.from('master_settings').select('id').limit(1).maybeSingle();
    
    let error;
    if (existing) {
      const res = await supabase.from('master_settings').update({ mp_access_token: cleanToken, updated_at: new Date().toISOString() }).eq('id', existing.id);
      error = res.error;
    } else {
      const res = await supabase.from('master_settings').insert([{ mp_access_token: cleanToken }]);
      error = res.error;
    }

    if (error) addToast("Erro ao salvar o token: " + error.message, "error");
    else addToast("Token do Mercado Pago salvo com segurança!", "success");
    setIsSavingToken(false);
  };

  const handleAdd30Days = () => {
    const now = new Date();
    now.setDate(now.getDate() + 30);
    // Formata para YYYY-MM-DD para o input type="date"
    setEditExpiresAt(now.toISOString().split('T')[0]);
    setEditSubscription('ativo');
    addToast("Data configurada para +30 dias!", "info");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;

    let finalExpiresAt = null;
    if (editExpiresAt) {
      // Força a hora para o final do dia escolhido (23:59:59)
      finalExpiresAt = new Date(`${editExpiresAt}T23:59:59-03:00`).toISOString();
    }

    const { error } = await supabase.from('profiles').update({ 
      full_name: editName.trim(), 
      cpf: editCpf.trim(), 
      email: editEmail.trim(),
      subscription_status: editSubscription,
      expires_at: finalExpiresAt
    }).eq('id', selectedProfile.id);

    if (error) {
      addToast("Erro ao atualizar perfil: " + error.message, "error");
      return;
    }

    if (editPassword.trim()) {
      if (editPassword.trim().length < 6) {
        addToast("A nova senha deve ter no mínimo 6 caracteres.", "error");
        return;
      }
      const { error: rpcError } = await supabase.rpc('admin_update_user_password', { 
        target_user_id: selectedProfile.id, 
        new_password: editPassword.trim() 
      });
      if (rpcError) {
        addToast("Erro ao redefinir a senha: " + rpcError.message, "error");
        return;
      }
    }
    
    addToast("Lojista atualizado com sucesso!", "success");
    setSelectedProfile(null);
    setEditPassword('');
    fetchProfiles();
  };

  // Helper para formatar dias restantes
  const getDaysRemaining = (expiresAt?: string) => {
    if (!expiresAt) return { text: 'Ilimitado', color: 'text-slate-400', expired: false };
    const diff = new Date(expiresAt).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 3600 * 24));
    if (days < 0) return { text: `Expirou há ${Math.abs(days)} dias`, color: 'text-rose-500', expired: true };
    if (days === 0) return { text: 'Expira hoje', color: 'text-amber-500', expired: false };
    if (days <= 3) return { text: `Expira em ${days} dias`, color: 'text-amber-500', expired: false };
    return { text: `${days} dias restantes`, color: 'text-emerald-500', expired: false };
  };

  const filteredProfiles = profiles.filter(p => 
    p.email?.toLowerCase().includes(masterSearch.toLowerCase()) || 
    p.full_name?.toLowerCase().includes(masterSearch.toLowerCase()) ||
    p.cpf?.includes(masterSearch)
  );

  return (
    <div className="pb-16 max-w-5xl mx-auto w-full">
      <header className={`${isDarkMode ? 'bg-slate-900/85 border-slate-800/80' : 'bg-white/85 border-slate-200'} backdrop-blur-xl border-b sticky top-0 z-30 shadow-md transition-colors w-full left-0 right-0 absolute`}>
        <div className="max-w-5xl mx-auto px-5 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-600 flex items-center justify-center shadow-md shadow-amber-500/20 text-white">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">Painel Mestre</h2>
              <p className="text-[11px] font-semibold text-slate-400">Operating System • SaaS Mode</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button onClick={() => setShowSettings(!showSettings)} className={`p-2.5 rounded-xl border transition-all shadow-sm ${showSettings ? 'bg-indigo-600 text-white border-indigo-500' : isDarkMode ? 'bg-slate-800 border-slate-700 text-indigo-400' : 'bg-slate-100 border-slate-200 text-indigo-600'}`} title="Configurações de Pagamento">
              <CreditCard className="w-4 h-4" />
            </button>
            <button onClick={() => setIsDarkMode(!isDarkMode)} className={`p-2.5 rounded-xl border transition-all shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700 text-amber-400' : 'bg-slate-100 border-slate-200 text-slate-700'}`}>
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={handleLogout} className={`text-xs font-bold ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 border-slate-700/80 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'} border px-4 py-2.5 rounded-xl transition-all shadow-2xs active:scale-95 flex items-center gap-1.5`}>
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="px-5 pt-28 space-y-6">

        {/* Módulo de Configuração Financeira do Master */}
        {showSettings && (
          <div className={`${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border rounded-3xl shadow-xl p-6 animate-fadeIn transition-colors`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm">Integração Mercado Pago</h3>
                <p className="text-xs text-slate-400">Token Master para receber pagamentos de assinaturas (SaaS).</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input 
                type="password" 
                value={masterToken} 
                onChange={e => setMasterToken(e.target.value)} 
                placeholder="APP_USR-00000000000-XXXXXX..." 
                className={`flex-1 px-4 py-3 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20`}
              />
              <button 
                onClick={handleSaveMasterToken} 
                disabled={isSavingToken}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-6 py-3 rounded-2xl text-xs transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-50 flex justify-center items-center gap-2"
              >
                {isSavingToken ? 'Salvando...' : <><CheckCircle className="w-4 h-4"/> Salvar Token</>}
              </button>
            </div>
          </div>
        )}

        <div className="relative group">
          <input type="text" placeholder="Pesquisar por nome, e-mail ou CPF do lojista..." value={masterSearch} onChange={e => setMasterSearch(e.target.value)} className={`w-full px-4 py-4 pl-11 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100 placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'} border rounded-2xl text-xs font-bold shadow-xs outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 transition-all`} />
          <Search className="absolute left-4 top-4 w-4 h-4 text-slate-400" />
        </div>

        <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800/80' : 'bg-white border-slate-200'} border rounded-3xl shadow-xl overflow-hidden backdrop-blur-xl transition-colors`}>
          <div className={`px-6 py-4.5 border-b ${isDarkMode ? 'border-slate-800/80 bg-slate-900/80 text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-700'} font-extrabold text-xs flex justify-between items-center uppercase tracking-wider`}>
            <span>Lojistas Cadastrados</span>
            <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-200 text-slate-600'}`}>{filteredProfiles.length} assinantes</span>
          </div>
          <div className={`divide-y ${isDarkMode ? 'divide-slate-800/60' : 'divide-slate-100'}`}>
            {filteredProfiles.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs font-semibold">Nenhum lojista encontrado.</div>
            ) : (
              filteredProfiles.map(p => {
                const timeInfo = getDaysRemaining(p.expires_at);
                return (
                  <div key={p.id} className={`p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isDarkMode ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'} transition-colors`}>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-sm tracking-tight">{p.full_name || "Sem Nome Cadastrado"}</h3>
                        {timeInfo.expired && <span className="bg-rose-500 text-white text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider animate-pulse">Vencido</span>}
                      </div>
                      <p className="text-xs font-semibold text-slate-400">{p.email} • CPF: {p.cpf || 'Não informado'}</p>
                      
                      <div className="pt-1 flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-1 rounded-full border uppercase ${p.subscription_status === 'bloqueado' ? 'bg-rose-950/50 text-rose-400 border-rose-800/60' : p.subscription_status === 'pendente' ? 'bg-amber-950/50 text-amber-400 border-amber-800/60' : 'bg-emerald-950/50 text-emerald-400 border-emerald-800/60'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${p.subscription_status === 'bloqueado' ? 'bg-rose-400' : p.subscription_status === 'pendente' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                          {p.subscription_status || 'ativo'}
                        </span>
                        
                        <span className={`flex items-center gap-1 text-[11px] font-bold ${timeInfo.color}`}>
                          <Clock className="w-3.5 h-3.5" />
                          {timeInfo.text}
                        </span>
                      </div>
                    </div>
                    
                    <button onClick={() => { 
                      setSelectedProfile(p); 
                      setEditName(p.full_name || ''); setEditCpf(p.cpf || ''); setEditEmail(p.email || ''); 
                      setEditSubscription(p.subscription_status || 'ativo'); setEditPassword('');
                      setEditExpiresAt(p.expires_at ? p.expires_at.split('T')[0] : '');
                    }} className="self-start sm:self-center bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 font-extrabold px-4 py-2.5 rounded-xl text-xs shadow-2xs border border-amber-500/30 transition-all flex items-center gap-1.5 active:scale-95">
                      <span>Gerenciar Acesso</span> <Settings className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {selectedProfile && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn" onClick={() => setSelectedProfile(null)}>
            <form onSubmit={handleSaveProfile} onClick={e => e.stopPropagation()} className={`${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'} border w-full max-w-lg p-6 sm:p-8 rounded-3xl shadow-2xl space-y-4 transition-all max-h-[90vh] overflow-y-auto`}>
              <div className={`border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'} pb-3.5 flex justify-between items-center`}>
                <h3 className="font-extrabold text-base">Controle de Lojista (SaaS)</h3>
                <button type="button" onClick={() => setSelectedProfile(null)} className="text-slate-400 hover:text-rose-500 text-xl font-bold"><X className="w-5 h-5" /></button>
              </div>
              
              {/* BLOCO DE ASSINATURA E TEMPO */}
              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-200'} space-y-3`}>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <label className="text-[10px] font-black text-slate-400 block mb-1 uppercase tracking-wider">Status Geral</label>
                    <select value={editSubscription} onChange={e => setEditSubscription(e.target.value as any)} className={`w-full px-3 py-2.5 ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'} border rounded-xl text-xs font-extrabold outline-none focus:border-amber-500`}>
                      <option value="ativo">🟢 Ativo (Liberado)</option>
                      <option value="pendente">🟡 Pendente (Sem Pagar)</option>
                      <option value="bloqueado">🔴 Bloqueado (Expirou)</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] font-black text-slate-400 block mb-1 uppercase tracking-wider">Vencimento da Loja</label>
                    <input type="date" value={editExpiresAt} onChange={e => setEditExpiresAt(e.target.value)} className={`w-full px-3 py-2.5 ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'} border rounded-xl text-xs font-bold outline-none focus:border-amber-500`} />
                  </div>
                </div>
                
                <button type="button" onClick={handleAdd30Days} className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all active:scale-95">
                  <Calendar className="w-4 h-4" />
                  Renovar Automaticamente (+30 Dias)
                </button>
              </div>

              {/* DADOS CADASTRAIS */}
              <div className="space-y-3.5">
                <div><label className="text-xs font-extrabold text-slate-400 block mb-1">Nome Completo</label><input type="text" value={editName} onChange={e => setEditName(e.target.value)} className={`w-full px-4 py-3 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none`} /></div>
                <div><label className="text-xs font-extrabold text-slate-400 block mb-1">E-mail</label><input type="email" value={editEmail} onChange={e => setEditEmail(e.target.value)} className={`w-full px-4 py-3 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none`} /></div>
                <div className="flex gap-3">
                  <div className="flex-1"><label className="text-xs font-extrabold text-slate-400 block mb-1">CPF</label><input type="text" value={editCpf} onChange={e => setEditCpf(e.target.value)} className={`w-full px-4 py-3 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none`} /></div>
                  <div className="flex-1"><label className="text-xs font-extrabold text-slate-400 block mb-1">Forçar Nova Senha</label><input type="password" value={editPassword} onChange={e => setEditPassword(e.target.value)} placeholder="Opcional" className={`w-full px-4 py-3 ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900'} border rounded-2xl text-xs font-semibold outline-none`} /></div>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button type="button" onClick={() => setSelectedProfile(null)} className={`flex-1 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} py-3.5 rounded-2xl text-xs font-extrabold transition-all active:scale-95`}>Cancelar</button>
                <button type="submit" className="flex-1 bg-rose-600 hover:bg-rose-500 text-white py-3.5 rounded-2xl text-xs font-extrabold shadow-md shadow-rose-600/20 transition-all active:scale-95">Salvar Acesso</button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}