"use client";
import React, { useState, useEffect } from 'react';
import { supabase, sanitizeInput, isValidUrl } from '@/lib/supabase';
import { UtensilsCrossed, Plus, Trash2, Edit3, Eye, EyeOff, Timer } from 'lucide-react';

interface ComplementItem { name: string; price: number; }
interface ComplementGroup { id: string; name: string; isRequired: boolean; min: number; max: number; items: ComplementItem[]; }

export default function ProductsTab({ user, isDarkMode, addToast }: any) {
  const [products, setProducts] = useState<any[]>([]);
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState('Destaque');
  const [prodImage, setProdImage] = useState('');
  const [prodComplements, setProdComplements] = useState<ComplementGroup[]>([]);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);

  useEffect(() => { loadProducts(); }, []);

  const loadProducts = async () => {
    const { data } = await supabase.from('store_products').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (data) setProducts(data);
  };

  const clearForm = () => {
    setEditingProdId(null);
    setProdName('');
    setProdDesc('');
    setProdPrice('');
    setProdCategory('Destaque');
    setProdImage('');
    setProdComplements([]);
  };

  // --- Lógica de Adicionais (Nova Função Integrada) ---
  const addComplementGroup = () => setProdComplements([...prodComplements, { id: Date.now().toString(), name: '', isRequired: false, min: 0, max: 1, items: [] }]);
  const updateComplementGroup = (idx: number, field: keyof ComplementGroup, val: any) => {
    const upd = [...prodComplements]; upd[idx] = { ...upd[idx], [field]: val }; setProdComplements(upd);
  };
  const removeComplementGroup = (idx: number) => setProdComplements(prodComplements.filter((_, i) => i !== idx));
  const addComplementItem = (gIdx: number) => {
    const upd = [...prodComplements]; upd[gIdx].items.push({ name: '', price: 0 }); setProdComplements(upd);
  };
  const updateComplementItem = (gIdx: number, iIdx: number, field: keyof ComplementItem, val: any) => {
    const upd = [...prodComplements]; upd[gIdx].items[iIdx] = { ...upd[gIdx].items[iIdx], [field]: val }; setProdComplements(upd);
  };
  const removeComplementItem = (gIdx: number, iIdx: number) => {
    const upd = [...prodComplements]; upd[gIdx].items = upd[gIdx].items.filter((_, i) => i !== iIdx); setProdComplements(upd);
  };

  // --- Funções Originais de CRUD (Preservadas) ---
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName || !prodPrice || !prodCategory) { addToast("Preencha Nome, Preço e Categoria!", "info"); return; }
    if (prodImage && !isValidUrl(prodImage)) { addToast("Link de imagem inválido.", "error"); return; }

    const payload = {
      user_id: user.id,
      name: sanitizeInput(prodName),
      description: sanitizeInput(prodDesc),
      price: parseFloat(prodPrice.replace(',', '.')),
      category: sanitizeInput(prodCategory),
      image: sanitizeInput(prodImage),
      is_visible: true,
      complements: prodComplements // Integrado
    };

    if (editingProdId) {
      await supabase.from('store_products').update(payload).eq('id', editingProdId).eq('user_id', user.id);
      addToast("Produto atualizado!", "success");
    } else {
      await supabase.from('store_products').insert([payload]);
      addToast("Produto cadastrado!", "success");
    }
    clearForm();
    loadProducts();
  };

  const handleEditProduct = (p: any) => {
    setEditingProdId(p.id); setProdName(p.name); setProdDesc(p.description || ''); setProdPrice(String(p.price)); setProdCategory(p.category); setProdImage(p.image || '');
    setProdComplements(p.complements || []);
  };

  const toggleVisibility = async (id: string, current: boolean) => {
    await supabase.from('store_products').update({ is_visible: !current, paused_until: null }).eq('id', id).eq('user_id', user.id);
    loadProducts(); addToast("Status atualizado.", "info");
  };

  const pauseProductToday = async (id: string) => {
    const tomorrow = new Date(); tomorrow.setHours(24, 0, 0, 0);
    await supabase.from('store_products').update({ paused_until: tomorrow.toISOString(), is_visible: false }).eq('id', id).eq('user_id', user.id);
    loadProducts(); addToast("Esgotado hoje!", "success");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir produto?")) return;
    await supabase.from('store_products').delete().eq('id', id).eq('user_id', user.id);
    loadProducts(); addToast("Produto excluído.", "success");
  };

  return (
    <div className="space-y-6">
      {/* Formulário */}
      <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'} border p-6 rounded-3xl shadow-xl space-y-4`}>
        <h3 className="font-extrabold text-base flex items-center gap-2"><UtensilsCrossed className="text-rose-500" /> {editingProdId ? 'Editar' : 'Novo'} Produto</h3>
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input value={prodName} onChange={e => setProdName(e.target.value)} placeholder="Nome" className="w-full p-3 border rounded-xl text-xs font-semibold" />
            <input value={prodPrice} onChange={e => setProdPrice(e.target.value)} placeholder="Preço (Ex: 25.00)" className="w-full p-3 border rounded-xl text-xs font-semibold" />
          </div>
          <select value={prodCategory} onChange={e => setProdCategory(e.target.value)} className="w-full p-3 border rounded-xl text-xs font-bold">
            <option>Destaque</option><option>Pizza</option><option>Hambúrguer</option><option>Bebidas</option>
          </select>
          <input value={prodImage} onChange={e => setProdImage(e.target.value)} placeholder="Link da Imagem" className="w-full p-3 border rounded-xl text-xs" />
          
          {/* Construtor de Grupos de Adicionais */}
          <div className="p-4 border border-dashed rounded-xl space-y-3">
             <div className="flex justify-between items-center"><span className="text-xs font-bold">Adicionais</span><button type="button" onClick={addComplementGroup} className="bg-rose-600 text-white px-2 py-1 rounded text-[10px]">+ Novo Grupo</button></div>
             {prodComplements.map((g, gIdx) => (
                <div key={g.id} className="bg-slate-50 p-2 rounded-lg border text-xs">
                   <input value={g.name} onChange={e => updateComplementGroup(gIdx, 'name', e.target.value)} placeholder="Nome do grupo (ex: Molho)" className="w-full p-1 border rounded" />
                   <div className="flex gap-2 items-center mt-2">
                     <label className="text-[9px]"><input type="checkbox" checked={g.isRequired} onChange={e => updateComplementGroup(gIdx, 'isRequired', e.target.checked)} /> Obrigatório</label>
                     {g.items.map((it, iIdx) => (
                       <div key={iIdx} className="flex gap-1 bg-white p-1 rounded border"><input value={it.name} onChange={e => updateComplementItem(gIdx, iIdx, 'name', e.target.value)} className="w-16 text-[10px]" /> <input value={it.price} onChange={e => updateComplementItem(gIdx, iIdx, 'price', Number(e.target.value))} className="w-8 text-[10px]" /></div>
                     ))}
                     <button type="button" onClick={() => addComplementItem(gIdx)} className="bg-emerald-500 text-white px-2 py-1 rounded text-[10px]">+</button>
                   </div>
                </div>
             ))}
          </div>

          <button type="submit" className="w-full bg-rose-600 text-white py-3 rounded-xl text-xs font-bold">{editingProdId ? 'Atualizar' : 'Cadastrar'}</button>
          {editingProdId && <button type="button" onClick={clearForm} className="w-full bg-slate-200 py-3 rounded-xl text-xs font-bold">Cancelar</button>}
        </form>
      </div>

      {/* Lista */}
      <div className={`${isDarkMode ? 'bg-slate-900/60' : 'bg-white'} rounded-3xl p-6 border`}>
        {products.map(p => {
          const isPaused = p.paused_until && new Date(p.paused_until) > new Date();
          return (
             <div key={p.id} className={`flex justify-between py-3 border-b ${isPaused ? 'opacity-50' : ''}`}>
               <div><h4 className="font-bold text-sm">{p.name}</h4><p className="text-xs text-rose-500 font-bold">R$ {p.price.toFixed(2)}</p></div>
               <div className="flex gap-1">
                 <button onClick={() => pauseProductToday(p.id)} className="p-2 bg-amber-100 rounded-lg" title="Esgotado Hoje"><Timer size={14} /></button>
                 <button onClick={() => toggleVisibility(p.id, p.is_visible)} className="p-2 bg-slate-100 rounded-lg">{p.is_visible ? <Eye size={14}/> : <EyeOff size={14}/>}</button>
                 <button onClick={() => handleEditProduct(p)} className="p-2 bg-blue-100 text-blue-600 rounded-lg"><Edit3 size={14}/></button>
                 <button onClick={() => handleDelete(p.id)} className="p-2 bg-rose-100 text-rose-600 rounded-lg"><Trash2 size={14}/></button>
               </div>
             </div>
          );
        })}
      </div>
    </div>
  );
}