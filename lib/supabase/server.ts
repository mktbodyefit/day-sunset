import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente Supabase com service role — SOMENTE em rotas/server actions.
 * Bypass RLS; nunca importe este módulo em componentes "use client".
 */
export function createServiceClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase não configurado. Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export type LeadInsert = {
  name: string;
  email: string;
  phone: string;
  cpf: string;
  birthdate?: string | null;
  instagram?: string | null;
  event: string;
  source?: string;
};
