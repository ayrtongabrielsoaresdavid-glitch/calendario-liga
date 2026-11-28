// Cliente Supabase para o NAVEGADOR (componentes com "use client").
// Usa só a chave pública (anon): o que cada pessoa pode ver é decidido
// pelo RLS no banco, não por este código.
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/tipos/database";

export function criarClienteNavegador() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
