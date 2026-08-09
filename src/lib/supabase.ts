import { createClient } from '@supabase/supabase-js';

// ⚠️ AVISO DA EQUIPE DE ARQUITETURA:
// Este cliente só deve ser importado em componentes marcados com "use client".
// NUNCA o utilize dentro de Server Actions ou Server Components (isso causará falhas de sessão).
// Nas próximas fases, criaremos um "createClient" específico para o servidor.

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn("⚠️ AVISO DE SEGURANÇA: Chaves do Supabase não encontradas no ambiente.");
}

// Inicialização segura para o Client-Side
export const supabase = createClient(supabaseUrl || '', supabaseKey || '');

/**
 * Utilitários Globais Refatorados
 */

export const sanitizeCep = (cep: string): string => {
  if (!cep) return '';
  return cep.replace(/\D/g, '').slice(0, 8); // Mantém apenas números, max 8
};

export const isValidEmail = (email: string): boolean => {
  if (!email) return false;
  // Regex moderna e recomendada pela OWASP para validação superficial
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
  return emailRegex.test(email);
};

export const isValidUrl = (url: string): boolean => {
  if (!url || url.trim() === '') return true; // Mantendo seu comportamento original
  try {
    const parsedUrl = new URL(url);
    // wa.me não é um protocolo, e sim um domínio acessado via HTTPS.
    const validProtocols = ['http:', 'https:'];
    return validProtocols.includes(parsedUrl.protocol);
  } catch (e) {
    return false;
  }
};

// Removido: sanitizeInput. Motivo: Deixe o React escapar valores nativamente na interface.
// Mutações nos dados antes de salvar (como trocar '<' por '&lt;') prejudicam a integridade do banco.