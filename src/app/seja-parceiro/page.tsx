"use client";
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SejaParceiroPage() {
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  const router = useRouter();

  // Ação de redirecionamento seguro para o novo fluxo de cadastro
  const handleGoToRegister = () => {
    router.push("/cadastro");
  };

  const benefits = [
    {
      icon: "⚡",
      title: "Vendas sem Comissões Abusivas",
      description: "Fique com 100% do lucro das suas vendas. Cobramos apenas uma assinatura fixa transparente que cabe no seu bolso."
    },
    {
      icon: "🛵",
      title: "Cardápio Digital & Gestão Realtime",
      description: "Painel completo de pedidos com monitoramento de tempo de preparo, controle de entregas e impressão rápida."
    },
    {
      icon: "🎯",
      title: "Link Próprio & Divulgação Direta",
      description: "Tenha seu link exclusivo para divulgar no Instagram e WhatsApp sem depender de algoritmos de marketplaces."
    },
    {
      icon: "📊",
      title: "Relatórios & Métricas de Vendas",
      description: "Entenda quais produtos mais vendem, horários de pico e acompanhe seu faturamento diário, semanal e mensal."
    },
    {
      icon: "💳",
      title: "Pagamento Direto na sua Conta",
      description: "Receba via PIX ou Mercado Pago diretamente na sua conta, sem intermediários segurando seu dinheiro por semanas."
    },
    {
      icon: "⭐",
      title: "Gestão de Reputação & Avaliações",
      description: "Receba o feedback dos seus clientes e responda diretamente pelo painel para construir um relacionamento forte."
    }
  ];

  const steps = [
    {
      step: "01",
      title: "Faça seu cadastro",
      desc: "Crie sua conta em menos de 2 minutos preenchendo os dados da sua loja."
    },
    {
      step: "02",
      title: "Monte seu Cardápio",
      desc: "Cadastre seus produtos, fotos, categorias e defina o tempo médio de entrega."
    },
    {
      step: "03",
      title: "Receba Pedidos",
      desc: "Compartilhe seu link e comece a vender no mesmo dia com gestão completa."
    }
  ];

  const faqs = [
    {
      q: "Preciso pagar comissão por cada pedido vendido?",
      a: "Não! Ao contrário dos marketplaces tradicionais que cobram até 27% por pedido, na Égua da Fome você mantém 100% das suas margens de lucro."
    },
    {
      q: "Como os clientes fazem o pagamento?",
      a: "O dinheiro vai direto para você. Você pode configurar sua Chave PIX direta ou integrar sua conta do Mercado Pago para recebimento automático."
    },
    {
      q: "Preciso de um computador para gerenciar a loja?",
      a: "Não. Nosso painel é 100% responsivo e funciona perfeitamente em qualquer smartphone, tablet, notebook ou desktop."
    },
    {
      q: "Existe fidelidade ou multa de cancelamento?",
      a: "Nenhuma. Você tem total liberdade para usar o sistema pelo tempo que desejar, sem contratos engessados."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-rose-500/30 selection:text-rose-200">
      {/* Glow de Fundo Radial */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-900/20 via-slate-950 to-slate-950 pointer-events-none" />

      {/* Header Fixo / Navbar */}
      <header className="bg-slate-900/70 backdrop-blur-xl border-b border-slate-800/80 sticky top-0 z-50 shadow-xl shadow-slate-950/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20 text-xl font-black">
              🍔
            </div>
            <div className="flex flex-col">
              <span className="text-base font-extrabold text-white tracking-tight">Égua da Fome</span>
              <span className="text-[10px] font-bold text-rose-400 tracking-wider uppercase">Para Lojistas & Restaurantes</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => router.push("/admin")}
              className="text-xs font-semibold text-slate-300 hover:text-white px-3.5 py-2 transition-colors hidden sm:inline-block"
            >
              Já sou parceiro
            </button>
            <button 
              onClick={handleGoToRegister}
              className="bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg shadow-rose-600/25 active:scale-[0.98] transition-all duration-200"
            >
              Quero ser parceiro 🚀
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-16 pb-20 sm:pt-24 sm:pb-28 max-w-6xl mx-auto px-4 sm:px-6 text-center space-y-8">
        <div className="inline-flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 px-4 py-1.5 rounded-full text-xs font-bold text-rose-300 shadow-sm">
          <span>🚀 Sistema de Delivery sem Intermediários</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-[1.1] max-w-4xl mx-auto">
          Venda mais no seu Delivery <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-rose-400 via-rose-500 to-amber-400 bg-clip-text text-transparent">
            sem pagar comissões por pedido.
          </span>
        </h1>

        <p className="text-slate-400 text-base sm:text-xl font-normal max-w-2xl mx-auto leading-relaxed">
          Tenha seu próprio Cardápio Digital profissional, controle de pedidos em tempo real e receba o dinheiro das suas vendas direto na sua conta.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <button 
            onClick={handleGoToRegister}
            className="w-full sm:w-auto bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-black text-base px-8 py-4 rounded-2xl shadow-xl shadow-rose-600/30 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-3"
          >
            <span>Quero ser parceiro agora</span>
            <span className="text-xl">→</span>
          </button>
        </div>

        {/* Prova Social Rápida */}
        <div className="pt-8 flex flex-wrap justify-center items-center gap-6 text-slate-400 text-xs font-medium">
          <span className="flex items-center gap-2">✅ Sem taxas ocultas</span>
          <span className="flex items-center gap-2">✅ Recebimento via PIX Direto</span>
          <span className="flex items-center gap-2">✅ Configuração em minutos</span>
        </div>
      </section>

      {/* Grid de Benefícios */}
      <section className="py-16 bg-slate-900/40 border-y border-slate-800/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="text-center space-y-3">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Tudo o que seu estabelecimento precisa para crescer
            </h2>
            <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
              Uma plataforma desenvolvida sob medida para a realidade do pequeno e médio restaurante.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((b, idx) => (
              <div 
                key={idx} 
                className="bg-slate-900/80 border border-slate-800/80 p-6 rounded-3xl shadow-xl backdrop-blur-md hover:border-slate-700 transition-all duration-200 space-y-3 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform duration-200">
                  {b.icon}
                </div>
                <h3 className="text-lg font-bold text-white tracking-tight">{b.title}</h3>
                <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Passo a Passo para Começar */}
      <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="text-center space-y-3">
          <span className="text-xs font-extrabold text-rose-400 tracking-wider uppercase">Simples & Rápido</span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Como funciona para começar a vender?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {steps.map((s, idx) => (
            <div key={idx} className="bg-slate-900/60 border border-slate-800/80 p-8 rounded-3xl relative space-y-4">
              <span className="text-4xl font-black text-rose-500/20 font-mono block">{s.step}</span>
              <h3 className="text-xl font-bold text-white">{s.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* CTA Intermediário */}
        <div className="text-center pt-6">
          <button 
            onClick={handleGoToRegister}
            className="bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-extrabold text-sm px-8 py-4 rounded-2xl shadow-lg shadow-rose-600/25 active:scale-[0.98] transition-all duration-200"
          >
            Quero cadastrar minha loja agora 🚀
          </button>
        </div>
      </section>

      {/* FAQ / Dúvidas Frequentes */}
      <section className="py-16 bg-slate-900/40 border-t border-slate-800/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Perguntas Frequentes</h2>
            <p className="text-slate-400 text-xs sm:text-sm">Tire suas dúvidas antes de se cadastrar</p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div 
                key={idx} 
                className="bg-slate-900/80 border border-slate-800/80 rounded-2xl overflow-hidden transition-all duration-200"
              >
                <button 
                  onClick={() => setFaqOpen(faqOpen === idx ? null : idx)}
                  className="w-full text-left p-5 text-sm font-bold text-white flex justify-between items-center gap-4"
                >
                  <span>{faq.q}</span>
                  <span className="text-rose-400 text-lg">{faqOpen === idx ? '−' : '+'}</span>
                </button>
                {faqOpen === idx && (
                  <div className="px-5 pb-5 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-slate-800/60 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Banner de Fechamento / Call To Action Final */}
      <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-gradient-to-tr from-rose-950/80 via-slate-900 to-slate-900 border border-rose-500/30 p-8 sm:p-14 rounded-3xl text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight max-w-2xl mx-auto leading-tight">
            Pronto para transformar a gestão do seu delivery?
          </h2>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto">
            Junte-se aos estabelecimentos que escolheram ter independência financeira e tecnológica.
          </p>
          <div className="pt-2">
            <button 
              onClick={handleGoToRegister}
              className="bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-black text-base px-10 py-4 rounded-2xl shadow-2xl shadow-rose-600/40 active:scale-[0.98] transition-all duration-200"
            >
              Quero ser parceiro agora 🚀
            </button>
          </div>
        </div>
      </section>

      {/* Footer Simples */}
      <footer className="border-t border-slate-900 py-8 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} Égua da Fome. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
}