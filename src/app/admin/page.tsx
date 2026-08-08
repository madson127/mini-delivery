"use client";
import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

import AdminLogin from '@/components/admin/AdminLogin';
import MasterDashboard from '@/components/admin/MasterDashboard';
import OperationalDashboard from '@/components/admin/OperationalDashboard';

interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function AdminRootPage() {
  const [user, setUser] = useState<{ email: string; role: string; id?: string } | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isLoadingSession, setIsLoadingSession] = useState(true);

  const addToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => { setToasts(prev => prev.filter(t => t.id !== id)); }, 4000);
  };

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && session.user) {
        // A validação de master deve refletir as políticas do backend
        const isMaster = session.user.email === 'madsondamasceno90@gmail.com';
        setUser({ email: session.user.email || '', role: isMaster ? 'master' : 'employee', id: session.user.id });
      }
      setIsLoadingSession(false);
    };
    checkSession();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  // Toast Container Global
  const renderToasts = () => (
    <div className="fixed top-4 left-0 right-0 z-[9999] pointer-events-none flex flex-col items-center gap-2 px-4">
      {toasts.map(toast => (
        <div key={toast.id} className={`max-w-md w-full p-4 rounded-2xl shadow-2xl flex items-center justify-between text-xs font-bold animate-fadeIn pointer-events-auto transition-transform ${toast.type === 'error' ? 'bg-rose-600 text-white' : toast.type === 'success' ? 'bg-emerald-600 text-white' : isDarkMode ? 'bg-slate-800 text-white border border-slate-700' : 'bg-white text-slate-800 border border-slate-200'}`}>
          <span>{toast.message}</span>
          <button onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))} className="opacity-80 hover:opacity-100 p-1"><X className="w-4 h-4" /></button>
        </div>
      ))}
    </div>
  );

  if (isLoadingSession) {
    return <div className={`min-h-screen ${isDarkMode ? 'bg-[#090D16]' : 'bg-slate-50'}`} />;
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#090D16] text-slate-100' : 'bg-slate-50 text-slate-900'} font-sans transition-colors duration-300 selection:bg-rose-500/30 selection:text-rose-200`}>
      {renderToasts()}
      
      {!user && (
        <AdminLogin 
          isDarkMode={isDarkMode} 
          setIsDarkMode={setIsDarkMode} 
          setUser={setUser} 
          addToast={addToast} 
        />
      )}

      {user && user.role === 'master' && (
        <MasterDashboard 
          user={user} 
          isDarkMode={isDarkMode} 
          setIsDarkMode={setIsDarkMode} 
          handleLogout={handleLogout} 
          addToast={addToast} 
        />
      )}

      {user && user.role === 'employee' && (
        <OperationalDashboard 
          user={user} 
          isDarkMode={isDarkMode} 
          setIsDarkMode={setIsDarkMode} 
          handleLogout={handleLogout} 
          addToast={addToast} 
        />
      )}
    </div>
  );
}