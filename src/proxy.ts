// "Porteiro" do site: o Next.js roda isto antes de cada página.
// No Next 16 este arquivo se chama proxy.ts (antes era middleware.ts).
import type { NextRequest } from "next/server";
import { atualizarSessao } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return atualizarSessao(request);
}

export const config = {
  matcher: [
    // Roda em tudo, MENOS arquivos estáticos (CSS, JS, imagens, ícone).
    // Sem esta exceção, o porteiro bloquearia até o estilo da tela de login.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
