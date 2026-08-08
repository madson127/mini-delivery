import { createClient } from '@supabase/supabase-js';

// SEC-004: Garanta que as políticas RLS estejam ATIVAS no Supabase.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
  console.warn("⚠️ AVISO DE SEGURANÇA: Chaves do Supabase não encontradas no .env.local.");
}

export const supabase = createClient(supabaseUrl, supabaseKey);

// Funções Utilitárias Globais de Segurança compartilhadas
export const sanitizeInput = (str: string): string => {
  if (!str) return '';
  return str.replace(/[<>&"'`]/g, (char) => {
    const map: { [key: string]: string } = {
      '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#x27;', '`': '&#x60;'
    };
    return map[char] || char;
  }).trim();
};

export const isValidUrl = (url: string): boolean => {
  if (!url || url.trim() === '') return true; 
  try {
    const parsedUrl = new URL(url);
    const validProtocols = ['http:', 'https:', 'wa.me:'];
    return validProtocols.includes(parsedUrl.protocol);
  } catch (e) {
    return false;
  }
};

export const sanitizeCep = (cep: string): string => {
  return cep.replace(/\D/g, '').slice(0, 8);
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
};
