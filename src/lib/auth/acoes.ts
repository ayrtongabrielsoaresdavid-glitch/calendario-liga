"use server";
// Server Actions de autenticação. "use server" = estas funções rodam só
// no servidor, mesmo quando chamadas por um botão na tela.
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Encerra a sessão e volta para a tela de login. */
export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}
