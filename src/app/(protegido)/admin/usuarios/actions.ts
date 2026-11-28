"use server";
// Server Action do painel de admin: mudar o papel de um usuário.
// Confere de novo se quem pede é admin (segunda camada) e o banco confere
// mais uma vez pelo RLS (terceira camada). O banco também impede rebaixar
// o último admin e registra sozinho quem aprovou e quando.
import { refresh } from "next/cache";
import { exigirPapel, type Papel } from "@/lib/auth/papeis";
import { criarClienteServidor } from "@/lib/supabase/server";

const PAPEIS_VALIDOS: Papel[] = ["pendente", "membro", "editor", "admin"];

export type EstadoPapel = { erro?: string; salvoEm?: number };

export async function alterarPapel(
  _estadoAnterior: EstadoPapel,
  formData: FormData,
): Promise<EstadoPapel> {
  await exigirPapel("admin");

  const id = formData.get("id");
  const papel = formData.get("papel");
  if (typeof id !== "string" || !id) return { erro: "Usuário inválido." };
  if (typeof papel !== "string" || !PAPEIS_VALIDOS.includes(papel as Papel)) {
    return { erro: "Papel inválido." };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .update({ papel: papel as Papel })
    .eq("id", id)
    .select("id");

  if (error) {
    // P0001 = erro lançado pelo nosso trigger proteger_ultimo_admin().
    if (error.code === "P0001") {
      return { erro: "Não é possível remover o último admin. Promova outra pessoa antes." };
    }
    if (error.code === "42501") return { erro: "Você não tem permissão para mudar papéis." };
    return { erro: "Não foi possível salvar. Tente novamente." };
  }
  if (!data?.length) return { erro: "Usuário não encontrado." };

  // Recarrega a página com os dados novos (lista, contadores, menu).
  refresh();
  return { salvoEm: Date.now() };
}
