// O Google devolve a pessoa para cá com um "code" na URL.
// Trocamos esse código por uma sessão (cookies de login) e seguimos.
// O proxy decide depois se ela vai para o calendário ou para a espera.
import { NextResponse, type NextRequest } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const codigo = searchParams.get("code");

  if (codigo) {
    const supabase = await criarClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) {
      return NextResponse.redirect(`${origin}/calendario`);
    }
  }

  return NextResponse.redirect(`${origin}/login?erro=callback`);
}
