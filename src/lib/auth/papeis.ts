// Funções para saber quem está logado e o que essa pessoa pode fazer.
// Ficam num lugar só para que todas as páginas e ações usem a mesma regra.
import { cache } from "react";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Database } from "@/lib/tipos/database";

import { temPapel, type Papel } from "./papeis-comum";

// Reexporta para quem já importava daqui (páginas do servidor).
export { NOME_DO_PAPEL, temPapel, type Papel } from "./papeis-comum";

export type Perfil = Pick<
  Database["public"]["Tables"]["perfis"]["Row"],
  "id" | "email" | "nome" | "avatar_url" | "papel"
>;

/**
 * Perfil de quem está logado, ou null se ninguém estiver.
 * `cache` faz a consulta rodar uma vez só por carregamento de página,
 * mesmo que vários componentes chamem esta função.
 */
export const obterPerfil = cache(async (): Promise<Perfil | null> => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const usuarioId = data?.claims?.sub;
  if (!usuarioId) return null;

  const { data: perfil } = await supabase
    .from("perfis")
    .select("id, email, nome, avatar_url, papel")
    .eq("id", usuarioId)
    .maybeSingle();
  return perfil;
});

/**
 * Garante que a pessoa tem pelo menos o papel `minimo`; senão, redireciona.
 * Use no começo de páginas e Server Actions protegidas.
 */
export async function exigirPapel(minimo: Papel): Promise<Perfil> {
  const perfil = await obterPerfil();
  if (!perfil) redirect("/login");
  if (perfil.papel === "pendente") redirect("/aguardando-aprovacao");
  if (!temPapel(perfil.papel, minimo)) redirect("/calendario");
  return perfil;
}
