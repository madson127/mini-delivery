"use client";
import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { BarChart3, DollarSign, TrendingUp, AlertCircle } from 'lucide-react';

export default function ReportsTab({ user, isDarkMode }: { user: any; isDarkMode: boolean }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [reportPeriod, setReportPeriod] = useState<'diario' | 'semanal' | 'mensal' | 'anual'>('mensal');
  const [reportProductFilter, setReportProductFilter] = useState<string>('todos');

  useEffect(() => {
    if (user?.id) loadData();
  }, [user]);

  const loadData = async () => {
    const { data: ords } = await supabase.from('orders').select('*').eq('user_id', user.id);
    const { data: prods } = await supabase.from('store_products').select('*').eq('user_id', user.id);
    if (ords) setOrders(ords);
    if (prods) setProducts(prods);
  };

  const deliveredOrders = orders.filter(o => o.status === 'Entregue' || o.status === 'Recusado');
  const now = new Date();
  const timeFilteredOrders = deliveredOrders.filter(o => {
    const orderDate = new Date(o.created_at);
    if (reportPeriod === 'diario') return orderDate.toDateString() === now.toDateString();
    if (reportPeriod === 'semanal') return Math.abs(now.getTime() - orderDate.getTime()) / (1000 * 3600 * 24) <= 7;
    if (reportPeriod === 'mensal') return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
    if (reportPeriod === 'anual') return orderDate.getFullYear() === now.getFullYear();
    return true;
  });

  const productSalesMap: { [key: string]: { name: string; qty: number; revenue: number } } = {};
  products.forEach(p => { productSalesMap[p.name] = { name: p.name, qty: 0, revenue: 0 }; });

  timeFilteredOrders.forEach(order => {
    if (Array.isArray(order.items)) {
      order.items.forEach(item => {
        const pName = item.name;
        if (productSalesMap[pName]) {
          productSalesMap[pName].qty += Number(item.quantity || 1);
          productSalesMap[pName].revenue += Number(item.price || 0) * Number(item.quantity || 1);
        }
      });
    }
  });

  const productSalesList = Object.values(productSalesMap).sort((a, b) => b.qty - a.qty);
  const grandTotalRevenue = timeFilteredOrders.filter(o => o.status === 'Entregue').reduce((acc, curr) => acc + (curr.total || 0), 0);
  const grandTotalQty = productSalesList.reduce((acc, curr) => acc + curr.qty, 0);

  const activeSoldProducts = productSalesList.filter(p => p.qty > 0);
  const bestSeller = activeSoldProducts.length > 0 ? activeSoldProducts[0] : null;
  const worstSeller = activeSoldProducts.length > 1 ? activeSoldProducts[activeSoldProducts.length - 1] : null;

  const displayedProductSales = reportProductFilter === 'todos' 
    ? productSalesList 
    : productSalesList.filter(p => p.name === reportProductFilter);

  return (
    <div className="space-y-6">
      <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'} border p-6 rounded-3xl shadow-xl space-y-6`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4 dark:border-slate-800">
          <div>
            <h3 className="font-extrabold text-base flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-rose-500" /> Relatório de Vendas
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Análise exclusiva de itens do catálogo cadastrado</p>
          </div>
          <div className={`flex ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'} p-1 rounded-2xl border`}>
            {(['diario', 'semanal', 'mensal', 'anual'] as const).map(p => (
              <button key={p} onClick={() => setReportPeriod(p)} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold capitalize transition-all ${reportPeriod === p ? 'bg-rose-600 text-white' : 'text-slate-400'}`}>{p}</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="border p-5 rounded-2xl space-y-1 dark:border-slate-800 dark:bg-slate-950/60">
            <span className="text-[10px] font-extrabold text-rose-500 uppercase flex items-center gap-1"><DollarSign size={14} /> Faturamento</span>
            <p className="text-2xl font-extrabold">R$ {grandTotalRevenue.toFixed(2).replace('.', ',')}</p>
            <p className="text-xs font-bold text-rose-500/80">{grandTotalQty} itens vendidos</p>
          </div>
          <div className="border p-5 rounded-2xl space-y-1 dark:border-slate-800 dark:bg-slate-950/60">
            <span className="text-[10px] font-extrabold text-emerald-500 uppercase flex items-center gap-1"><TrendingUp size={14} /> Mais Vendido</span>
            <p className="text-base font-extrabold truncate">{bestSeller ? bestSeller.name : 'Nenhum'}</p>
            <p className="text-xs font-bold text-emerald-500">{bestSeller ? `${bestSeller.qty} un` : '0 un'}</p>
          </div>
          <div className="border p-5 rounded-2xl space-y-1 dark:border-slate-800 dark:bg-slate-950/60">
            <span className="text-[10px] font-extrabold text-amber-500 uppercase flex items-center gap-1"><AlertCircle size={14} /> Menos Vendido</span>
            <p className="text-base font-extrabold truncate">{worstSeller ? worstSeller.name : 'Indisponível'}</p>
            <p className="text-xs font-bold text-amber-500">{worstSeller ? `${worstSeller.qty} un` : '0 un'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}