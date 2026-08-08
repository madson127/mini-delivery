"use client";
import React, { useState } from 'react';
import { supabase, sanitizeInput, isValidEmail } from '@/lib/supabase';
import { UtensilsCrossed, AlertCircle, Mail, Lock, RefreshCw, ArrowUpRight, Send, Sun, Moon, X } from 'lucide-react';

interface AdminLoginProps {
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  setUser: (user: any) => void;
  addToast: (msg: string, type: 'success'|'error'|'info') => void;
}

export default function AdminLogin({ isDarkMode, setIsDarkMode, setUser, addToast }: AdminLoginProps) {
  const [authView, setAuthView] = useState<'login' | 'forgot'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsSubmitting(true);

    const cleanEmail = sanitizeInput(emailInput);
    if (!isValidEmail(cleanEmail)) {
      setAuthError("Por favor, insira um e-mail válido.");
      setIsSubmitting(false);
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    
    if (error) { 
      setAuthError("Credenciais inválidas ou conta não confirmada."); 
      setIsSubmitting(false);
      return; 
    }

    if (data.user) {
      const { data: profileData } = await supabase.from('profiles').select('subscription_status').eq('id', data.user.id).single();
      if (profileData && profileData.subscription_status === 'bloqueado') {
        setAuthError("Sua conta está bloqueada por inadimplência.");
        await supabase.auth.signOut();
        setIsSubmitting(false);
        return;
      }

      const isMaster = data.user.email === 'madsondamasceno90@gmail.com';
      setUser({ email: data.user.email || '', role: isMaster ? 'master' : 'employee', id: data.user.id });
    }
    setIsSubmitting(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanEmail = sanitizeInput(emailInput);
    if (!cleanEmail || !isValidEmail(cleanEmail)) { 
      setAuthError("Digite um e-mail válido para recuperação!"); 
      return; 
    }
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: window.location.origin });
    if (error) setAuthError("Erro ao enviar e-mail: " + error.message);
    else { addToast("E-mail de recuperação enviado!", "success"); setAuthView('login'); }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <div className="absolute top-4 right-4">
        <button 
          onClick={() => setIsDarkMode(!isDarkMode)} 
          className={`p-3 rounded-2xl border transition-all shadow-sm flex items-center gap-2 text-xs font-bold ${isDarkMode ? 'bg-slate-900 border-slate-800 text-amber-400 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'}`}
        >
          {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{isDarkMode ? 'Modo Claro' : 'Modo Escuro'}</span>
        </button>
      </div>

      <div className={`relative w-full max-w-md ${isDarkMode ? 'bg-slate-900/90 border-slate-800/80 shadow-rose-950/20' : 'bg-white border-slate-200 shadow-xl'} backdrop-blur-2xl border p-8 rounded-3xl shadow-2xl space-y-6 transition-all`}>
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 shadow-xl shadow-rose-600/25 mb-2 text-white">
            <UtensilsCrossed className="w-7 h-7" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            {authView === 'forgot' ? 'Recuperar Senha' : 'Painel Administrativo'}
          </h2>
          <p className="text-[11px] font-bold text-slate-400 tracking-widest uppercase">Égua da Fome • Operating System</p>
        </div>

        {authError && (
          <div className="bg-rose-950/80 border border-rose-800/80 text-rose-300 text-xs font-bold p-3.5 rounded-2xl text-center flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {authView === 'forgot' ? (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div>
              <label className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} block mb-1.5 uppercase tracking-wider`}>E-mail corporativo</label>
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
                <input 
                  type="email" 
                  value={emailInput} 
                  onChange={e => setEmailInput(e.target.value)} 
                  placeholder="seu@email.com" 
                  required
                  className={`w-full pl-11 pr-4 py-3.5 ${isDarkMode ? 'bg-slate-950/80 border-slate-800 text-slate-100 placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'} border rounded-2xl text-xs font-bold outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all shadow-xs`} 
                />
              </div>
            </div>
            <button type="submit" className="w-full bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-extrabold py-4 px-4 rounded-2xl shadow-lg shadow-rose-600/25 active:scale-[0.98] transition-all text-xs tracking-wide uppercase flex items-center justify-center gap-2">
              <span>Enviar Link de Recuperação</span>
              <Send className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setAuthView('login')} className="w-full text-xs font-bold text-slate-400 hover:text-slate-200 py-2 transition-colors text-center block">
              ← Voltar ao Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} block mb-1.5 uppercase tracking-wider`}>E-mail Corporativo</label>
              <div className="relative">
                <Mail className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
                <input 
                  type="email" 
                  value={emailInput} 
                  onChange={e => setEmailInput(e.target.value)} 
                  placeholder="seu@email.com" 
                  required
                  className={`w-full pl-11 pr-4 py-3.5 ${isDarkMode ? 'bg-slate-950/80 border-slate-800 text-slate-100 placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'} border rounded-2xl text-xs font-bold outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all shadow-xs`} 
                />
              </div>
            </div>
            <div>
              <label className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'} block mb-1.5 uppercase tracking-wider`}>Senha</label>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
                <input 
                  type="password" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  placeholder="••••••••" 
                  required
                  className={`w-full pl-11 pr-4 py-3.5 ${isDarkMode ? 'bg-slate-950/80 border-slate-800 text-slate-100 placeholder-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'} border rounded-2xl text-xs font-bold outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all shadow-xs`} 
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-300 font-bold select-none">
                <input type="checkbox" id="remember" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} className="w-4 h-4 text-rose-600 bg-slate-950 border-slate-800 rounded focus:ring-rose-500" />
                <span className={isDarkMode ? 'text-slate-300' : 'text-slate-700'}>Permanecer conectado</span>
              </label>
              <button type="button" onClick={() => setAuthView('forgot')} className="text-rose-500 font-extrabold hover:underline">
                Esqueci a senha
              </button>
            </div>
            <button type="submit" disabled={isSubmitting} className="w-full bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-extrabold py-4 px-4 rounded-2xl shadow-lg shadow-rose-600/25 active:scale-[0.98] transition-all text-xs tracking-wide uppercase disabled:opacity-50 mt-2 flex items-center justify-center gap-2">
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Autenticando...</span>
                </>
              ) : (
                <>
                  <span>Acessar Painel</span>
                  <ArrowUpRight className="w-4 h-4" />
                </>
              )}
            </button>
            <a href="/cadastro" className={`w-full ${isDarkMode ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-200 border-slate-700/60' : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'} font-extrabold py-3.5 px-4 rounded-2xl text-xs tracking-wide transition-all text-center block shadow-xs`}>
              Quero Cadastrar Minha Loja
            </a>
          </form>
        )}
      </div>
    </div>
  );
}