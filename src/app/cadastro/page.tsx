"use client";
import React, { useState } from 'react';
import { createClient } from '@supabase/supabase-js';

// Inicialização segura com fallback para variáveis de ambiente
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gheljymzstlxpqbeukkd.supabase.co';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdoZWxqeW16c3RseHBxYmV1a2tkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU4NTk5MDYsImV4cCI6MjEwMTQzNTkwNn0.D8CKIt1jP7rMpVIgawCGqBV970oLc0J40sgC2GWOo28';
const supabase = createClient(supabaseUrl, supabaseKey);

// Funções de Utilitário e Segurança (Sanitização e Validação)
const sanitizeInput = (str: string): string => {
  if (!str) return '';
  return str.replace(/[<>&"'`]/g, (char) => {
    const map: { [key: string]: string } = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      '"': '&quot;',
      "'": '&#x27;',
      '`': '&#x60;'
    };
    return map[char] || char;
  }).trim();
};

const sanitizeCep = (cep: string): string => {
  return cep.replace(/\D/g, '').slice(0, 8);
};

const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
};

export default function CadastroLojistaPage() {
  const [step, setStep] = useState<1 | 2>(1);

  // Dados Pessoais / Conta
  const [regFullName, setRegFullName] = useState('');
  const [regCpf, setRegCpf] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Dados do Estabelecimento
  const [storeName, setStoreName] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [storeCep, setStoreCep] = useState('');
  const [storeStreet, setStoreStreet] = useState('');
  const [storeNumber, setStoreNumber] = useState('');
  const [storeCity, setStoreCity] = useState('');
  const [storeState, setStoreState] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Busca CEP automático via ViaCEP com tratamento seguro
  const handleCepBlur = async (inputCep: string) => {
    const cleanCep = sanitizeCep(inputCep);
    if (cleanCep.length !== 8) return;

    try {
      const res = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await res.json();
      if (!data.erro) {
        if (data.logradouro) setStoreStreet(data.logradouro);
        if (data.localidade) setStoreCity(data.localidade);
        if (data.uf) setStoreState(data.uf);
      } else {
        alert("CEP não encontrado.");
      }
    } catch (e) {
      console.error("Erro no consumo da API ViaCEP:", e);
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = sanitizeInput(regEmail);
    const cleanFullName = sanitizeInput(regFullName);
    const cleanCpf = sanitizeInput(regCpf);

    if (!cleanFullName || !cleanCpf || !cleanEmail || !regPassword) {
      setErrorMessage("Preencha todos os dados pessoais obrigatórios para continuar.");
      return;
    }

    if (!isValidEmail(cleanEmail)) {
      setErrorMessage("Por favor, insira um e-mail válido.");
      return;
    }

    if (regPassword.length < 6) {
      setErrorMessage("A senha deve conter no mínimo 6 caracteres.");
      return;
    }

    setStep(2);
  };

  const handleRegisterFinal = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanStoreName = sanitizeInput(storeName);
    const cleanCep = sanitizeCep(storeCep);
    const cleanStreet = sanitizeInput(storeStreet);

    if (!cleanStoreName || !cleanCep || !cleanStreet) {
      setErrorMessage("Preencha as informações básicas e obrigatórias da sua loja.");
      return;
    }

    setLoading(true);

    try {
      const cleanEmail = sanitizeInput(regEmail);
      const cleanFullName = sanitizeInput(regFullName);
      const cleanCpf = sanitizeInput(regCpf);

      // 1. Cria conta de Autenticação no Supabase
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: regPassword,
        options: {
          data: {
            full_name: cleanFullName,
            cpf: cleanCpf
          }
        }
      });

      if (error) {
        setErrorMessage("Erro no cadastro: " + error.message);
        setLoading(false);
        return;
      }

      if (data.user) {
        const userId = data.user.id;

        // 2. Cria Perfil no banco de dados (Sincronizado com o Painel Mestre)
        const { error: profileError } = await supabase.from('profiles').upsert({
          id: userId,
          email: cleanEmail,
          full_name: cleanFullName,
          cpf: cleanCpf,
          subscription_status: 'ativo'
        });

        if (profileError) {
          console.error("Erro ao criar perfil:", profileError);
        }

        // 3. Cria Configurações Iniciais da Loja (Sincronizado com o Painel ADM)
        const { error: storeError } = await supabase.from('store_settings').upsert({
          user_id: userId,
          store_name: cleanStoreName,
          is_open: true,
          delivery_estimate: "35-45 min",
          store_cep: cleanCep,
          store_street: cleanStreet,
          store_number: sanitizeInput(storeNumber),
          store_city: sanitizeInput(storeCity),
          store_state: sanitizeInput(storeState),
          whatsapp: storePhone ? `https://wa.me/55${storePhone.replace(/\D/g, '')}` : '',
          payment_type: 'pix_direto'
        });

        if (storeError) {
          console.error("Erro ao salvar configurações da loja:", storeError);
        }

        alert("Cadastro realizado com sucesso! Redirecionando para o login...");
        window.location.href = "/admin";
      }
    } catch (err: any) {
      setErrorMessage("Erro ao realizar cadastro: " + (err.message || "Tente novamente."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-rose-500/30 selection:text-rose-200 flex flex-col justify-between">
      {/* Glow de Fundo Radial */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-900/20 via-slate-950 to-slate-950 pointer-events-none" />

      {/* Header Estilo iFood Partner */}
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800/80 relative z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20 text-xl font-black">
              🍔
            </div>
            <div>
              <span className="text-base font-bold text-white tracking-tight block">Égua da Fome</span>
              <span className="text-[10px] font-bold text-rose-400 tracking-wider uppercase">Portal de Parceiros</span>
            </div>
          </div>
          <a href="/admin" className="text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/80 border border-slate-700 px-4 py-2 rounded-xl transition-colors">
            Já sou cadastrado
          </a>
        </div>
      </header>

      {/* Container Principal */}
      <main className="relative z-10 max-w-xl mx-auto w-full px-4 py-8 sm:py-12">
        <div className="bg-slate-900/80 border border-slate-800/80 backdrop-blur-xl p-6 sm:p-8 rounded-3xl shadow-2xl shadow-rose-950/20 space-y-6">
          
          {/* Cabeçalho do Formulário */}
          <div className="text-center space-y-2">
            <span className="text-xs font-bold text-rose-400 uppercase tracking-wider bg-rose-500/10 border border-rose-500/20 px-3 py-1 rounded-full">
              Passo {step} de 2
            </span>
            <h1 className="text-2xl font-black text-white tracking-tight">
              {step === 1 ? "Cadastre seus dados de responsável" : "Cadastre os dados da sua Loja"}
            </h1>
            <p className="text-xs text-slate-400">
              {step === 1 ? "Informações para acesso e gestão da conta do estabelecimento" : "Endereço e detalhes exibidos no seu cardápio digital"}
            </p>
          </div>

          {/* Mensagem de Erro de Validação */}
          {errorMessage && (
            <div className="bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs font-semibold p-3.5 rounded-xl text-center">
              {errorMessage}
            </div>
          )}

          {/* Indicador de Progresso */}
          <div className="w-full bg-slate-950 rounded-full h-2 border border-slate-800 overflow-hidden">
            <div className={`bg-gradient-to-r from-rose-600 to-amber-500 h-full transition-all duration-300 ${step === 1 ? 'w-1/2' : 'w-full'}`} />
          </div>

          {/* Etapa 1: Dados Pessoais */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Nome Completo do Responsável *</label>
                <input 
                  type="text" 
                  value={regFullName} 
                  onChange={e => setRegFullName(e.target.value)} 
                  placeholder="Ex: João Silva" 
                  required
                  className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 focus:ring-4 focus:ring-rose-500/10 transition-all" 
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">CPF do Responsável *</label>
                <input 
                  type="text" 
                  value={regCpf} 
                  onChange={e => setRegCpf(e.target.value)} 
                  placeholder="000.000.000-00" 
                  required
                  className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 focus:ring-4 focus:ring-rose-500/10 transition-all" 
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">E-mail corporativo *</label>
                <input 
                  type="email" 
                  value={regEmail} 
                  onChange={e => setRegEmail(e.target.value)} 
                  placeholder="seu@restaurante.com" 
                  required
                  className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 focus:ring-4 focus:ring-rose-500/10 transition-all" 
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Senha de Acesso *</label>
                <input 
                  type="password" 
                  value={regPassword} 
                  onChange={e => setRegPassword(e.target.value)} 
                  placeholder="••••••••" 
                  required
                  className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 focus:ring-4 focus:ring-rose-500/10 transition-all" 
                />
              </div>

              <button 
                type="submit" 
                className="w-full bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-rose-600/25 active:scale-[0.99] transition-all text-sm mt-2"
              >
                Próximo Passo: Dados da Loja →
              </button>
            </form>
          )}

          {/* Etapa 2: Dados do Estabelecimento */}
          {step === 2 && (
            <form onSubmit={handleRegisterFinal} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">Nome Fantasia do Estabelecimento *</label>
                <input 
                  type="text" 
                  value={storeName} 
                  onChange={e => setStoreName(e.target.value)} 
                  placeholder="Ex: Hamburgueria Gourmet" 
                  required
                  className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 transition-all" 
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">WhatsApp para Atendimento *</label>
                <input 
                  type="text" 
                  value={storePhone} 
                  onChange={e => setStorePhone(e.target.value)} 
                  placeholder="(91) 98000-0000" 
                  required
                  className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 transition-all" 
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">CEP *</label>
                  <input 
                    type="text" 
                    value={storeCep} 
                    onChange={e => setStoreCep(e.target.value)} 
                    onBlur={e => handleCepBlur(e.target.value)} 
                    placeholder="68740-000" 
                    maxLength={8}
                    required
                    className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 transition-all" 
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">Rua / Avenida *</label>
                  <input 
                    type="text" 
                    value={storeStreet} 
                    onChange={e => setStoreStreet(e.target.value)} 
                    placeholder="Rua Exemplo" 
                    required
                    className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 transition-all" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">Número</label>
                  <input 
                    type="text" 
                    value={storeNumber} 
                    onChange={e => setStoreNumber(e.target.value)} 
                    placeholder="123" 
                    className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 transition-all" 
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">Cidade</label>
                  <input 
                    type="text" 
                    value={storeCity} 
                    onChange={e => setStoreCity(e.target.value)} 
                    placeholder="Castanhal" 
                    className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 transition-all" 
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">UF</label>
                  <input 
                    type="text" 
                    value={storeState} 
                    onChange={e => setStoreState(e.target.value)} 
                    placeholder="PA" 
                    className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-sm font-medium text-slate-100 placeholder-slate-500 outline-none focus:border-rose-500/80 transition-all" 
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setStep(1)} 
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-3.5 px-5 rounded-xl text-xs transition-colors"
                >
                  ← Voltar
                </button>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-rose-600/25 active:scale-[0.99] transition-all text-sm disabled:opacity-50"
                >
                  {loading ? "Cadastrando..." : "Concluir Cadastro da Loja 🚀"}
                </button>
              </div>
            </form>
          )}

        </div>
      </main>

      {/* Rodapé */}
      <footer className="relative z-10 text-center py-6 border-t border-slate-900 text-xs text-slate-500">
        <p>© {new Date().getFullYear()} Égua da Fome. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
}