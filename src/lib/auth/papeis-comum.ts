// Partes dos papéis que servem tanto no servidor quanto no navegador
// (nomes, ordem, comparação). Fica separado de papeis.ts porque aquele
// arquivo usa código que só pode rodar no servidor (cookies, sessão).
import type { Database } from "@/lib/tipos/database";

export type Papel = Database["public"]["Enums"]["papel_usuario"];

// Mesma ordem do enum no banco: pendente < membro < editor < admin.
const ORDEM: Papel[] = ["pendente", "membro", "editor", "admin"];

export const NOME_DO_PAPEL: Record<Papel, string> = {
  pendente: "Pendente",
  membro: "Membro",
  editor: "Editor",
  admin: "Admin",
};

/** true se `atual` é igual ou superior a `minimo` (ex.: admin ≥ editor). */
export function temPapel(atual: Papel, minimo: Papel) {
  return ORDEM.indexOf(atual) >= ORDEM.indexOf(minimo);
}
