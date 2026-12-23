import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { VotoEscolhas, VotoRecord } from '../types/voting';

// Substitua pelas credenciais reais do seu projeto Supabase ou configure
// VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nas variáveis de ambiente (.env).
const DEFAULT_SUPABASE_URL = '[COLE_SUA_PROJECT_URL_AQUI]';
const DEFAULT_SUPABASE_ANON_KEY = '[COLE_SUA_ANON_KEY_AQUI]';

export const SUPABASE_URL: string =
  import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;

export const SUPABASE_ANON_KEY: string =
  import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY;

function isValidHttpUrl(value: string): boolean {
  if (!value || value.includes('[COLE_SUA_')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured: boolean =
  isValidHttpUrl(SUPABASE_URL) &&
  Boolean(SUPABASE_ANON_KEY) &&
  !SUPABASE_ANON_KEY.includes('[COLE_SUA_');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export const SUPABASE_SETUP_SQL = `create table if not exists public.votos (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now() not null,
  usuario_nome text,
  escolhas jsonb not null
);

alter table public.votos enable row level security;

create policy "Permitir envio publico de votos"
  on public.votos for insert
  to anon, authenticated
  with check (true);

create policy "Permitir leitura para painel admin"
  on public.votos for select
  to anon, authenticated
  using (true);`;

export async function submitVoteToSupabase(
  usuarioNome: string | null,
  escolhas: VotoEscolhas
): Promise<{ ok: true; record: VotoRecord } | { ok: false; error: string; notConfigured?: boolean }> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      notConfigured: true,
      error:
        'As credenciais do Supabase ainda não foram configuradas. Preencha SUPABASE_URL e SUPABASE_ANON_KEY em src/lib/supabase.ts ou no arquivo .env.',
    };
  }

  const cleanName = usuarioNome && usuarioNome.trim().length > 0 ? usuarioNome.trim().slice(0, 120) : null;

  try {
    const { data, error } = await supabase
      .from('votos')
      .insert([
        {
          usuario_nome: cleanName,
          escolhas,
        },
      ])
      .select()
      .single();

    if (error) {
      return {
        ok: false,
        error: `Não foi possível salvar no Supabase: ${error.message}`,
      };
    }

    return {
      ok: true,
      record: data as VotoRecord,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido de rede.';
    return {
      ok: false,
      error: `Erro de conexão com o banco de dados: ${message}`,
    };
  }
}

export async function fetchAllVotesFromSupabase(): Promise<
  { ok: true; records: VotoRecord[] } | { ok: false; error: string; notConfigured?: boolean }
> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      notConfigured: true,
      error:
        'Supabase não configurado. Insira VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (ou edite src/lib/supabase.ts) para carregar os votos online.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('votos')
      .select('id, created_at, usuario_nome, escolhas')
      .order('created_at', { ascending: false });

    if (error) {
      return {
        ok: false,
        error: `Erro ao buscar votos: ${error.message}`,
      };
    }

    return {
      ok: true,
      records: (data ?? []) as VotoRecord[],
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Falha de rede.';
    return {
      ok: false,
      error: `Erro de conexão ao consultar o Supabase: ${message}`,
    };
  }
}
