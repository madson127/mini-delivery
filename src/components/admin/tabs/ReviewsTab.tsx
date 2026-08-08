"use client";
import React, { useState, useEffect } from 'react';
import { supabase, sanitizeInput } from '@/lib/supabase';
import { Star, MessageSquare } from 'lucide-react';

export default function ReviewsTab({ user, isDarkMode, addToast }: { user: any; isDarkMode: boolean; addToast: any }) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewFilter, setReviewFilter] = useState<'todas' | 'pendentes' | 'respondidas' | '5' | '4' | '3' | '2' | '1'>('todas');
  const [reviewSearch, setReviewSearch] = useState('');
  const [replyText, setReplyText] = useState<{ [id: number]: string }>({});
  const [replyingReviewId, setReplyingReviewId] = useState<number | null>(null);

  useEffect(() => {
    if (user?.id) loadReviews();
  }, [user]);

  const loadReviews = async () => {
    const { data } = await supabase.from('store_reviews').select('*').eq('store_user_id', user.id).order('created_at', { ascending: false });
    if (data) setReviews(data);
  };

  const handleSendReply = async (reviewId: number) => {
    const text = replyText[reviewId];
    if (!text || !text.trim()) { addToast("Digite a resposta.", "info"); return; }
    const { error } = await supabase.from('store_reviews').update({ store_reply: sanitizeInput(text) }).eq('id', reviewId);
    if (!error) { addToast("Resposta enviada!", "success"); setReplyingReviewId(null); loadReviews(); }
  };

  const handleDeleteReply = async (reviewId: number) => {
    if (!confirm("Remover resposta?")) return;
    const { error } = await supabase.from('store_reviews').update({ store_reply: null }).eq('id', reviewId);
    if (!error) { addToast("Resposta removida.", "success"); loadReviews(); }
  };

  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0 ? (reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews).toFixed(1) : '5.0';
  const pendingCount = reviews.filter(r => !r.store_reply).length;

  const filteredReviews = reviews.filter(rev => {
    if (reviewSearch && !rev.customer_name.toLowerCase().includes(reviewSearch.toLowerCase())) return false;
    if (reviewFilter === 'pendentes') return !rev.store_reply;
    if (reviewFilter === 'respondidas') return !!rev.store_reply;
    if (['5','4','3','2','1'].includes(reviewFilter)) return rev.rating === Number(reviewFilter);
    return true;
  });

  return (
    <div className="space-y-6">
      <div className={`${isDarkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'} border p-6 rounded-3xl shadow-xl space-y-6`}>
        <h3 className="font-extrabold text-base flex items-center gap-2"><Star className="text-amber-400" /> Avaliações dos Clientes</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="border p-4 rounded-2xl dark:border-slate-800"><span className="text-xs text-slate-400 font-bold">Média</span><p className="text-2xl font-black flex items-center gap-1"><Star className="fill-amber-400 text-amber-400 w-5 h-5"/> {avgRating}</p></div>
          <div className="border p-4 rounded-2xl dark:border-slate-800"><span className="text-xs text-slate-400 font-bold">Total</span><p className="text-2xl font-black">{totalReviews}</p></div>
          <div className="border p-4 rounded-2xl dark:border-slate-800"><span className="text-xs text-slate-400 font-bold">Pendentes</span><p className="text-2xl font-black text-rose-500">{pendingCount}</p></div>
        </div>

        <div className="space-y-3">
          <input type="text" placeholder="Pesquisar avaliações..." value={reviewSearch} onChange={e => setReviewSearch(e.target.value)} className="w-full p-3 border rounded-2xl text-xs dark:bg-slate-950 dark:border-slate-800" />
          {filteredReviews.map(rev => (
            <div key={rev.id} className="border p-4 rounded-2xl space-y-2 dark:border-slate-800 dark:bg-slate-950/40">
              <div className="flex justify-between items-center"><span className="font-bold text-sm">{rev.customer_name}</span><span className="text-amber-400">{'⭐'.repeat(rev.rating)}</span></div>
              {rev.comment && <p className="text-xs text-slate-600 dark:text-slate-300 italic">&ldquo;{rev.comment}&rdquo;</p>}
              {rev.store_reply ? (
                <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-xs"><b className="text-amber-500">Sua resposta:</b> {rev.store_reply} <button onClick={() => handleDeleteReply(rev.id)} className="text-rose-500 ml-2 font-bold">Excluir</button></div>
              ) : (
                <div>
                  {replyingReviewId === rev.id ? (
                    <div className="space-y-2"><textarea value={replyText[rev.id] || ''} onChange={e => setReplyText({...replyText, [rev.id]: e.target.value})} className="w-full p-2 text-xs border rounded-xl dark:bg-slate-900" /><div className="flex gap-2"><button onClick={() => setReplyingReviewId(null)} className="px-3 py-1 bg-slate-200 text-xs rounded-lg">Cancelar</button><button onClick={() => handleSendReply(rev.id)} className="px-3 py-1 bg-rose-600 text-white text-xs rounded-lg">Enviar</button></div></div>
                  ) : (
                    <button onClick={() => setReplyingReviewId(rev.id)} className="text-xs text-rose-500 font-bold flex items-center gap-1"><MessageSquare size={14}/> Responder</button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}