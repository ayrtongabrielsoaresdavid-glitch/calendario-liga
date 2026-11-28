// Lógica do "porteiro" (proxy). Roda ANTES de qualquer página e:
//   1. renova a sessão do Supabase (o login expira e precisa ser renovado);
//   2. decide para onde mandar a pessoa conforme o login e o papel.
//
// Isto é conforto e boa experiência. A proteção REAL dos dados é o RLS
// no banco: mesmo que alguém pule este porteiro, o banco não entrega nada.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/tipos/database";

// Rotas que qualquer pessoa pode abrir, mesmo sem login.
// /privacidade precisa ser pública porque o Google exige esse link.
const ROTAS_PUBLICAS = ["/login", "/auth", "/privacidade"];

function ehRotaPublica(caminho: string) {
  return ROTAS_PUBLICAS.some((r) => caminho === r || caminho.startsWith(`${r}/`));
}

export async function atualizarSessao(request: NextRequest) {
  let resposta = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesParaSalvar, cabecalhos) {
          // Grava os cookies renovados no pedido (para a página ler agora)
          // e na resposta (para o navegador guardar).
          cookiesParaSalvar.forEach(({ name, value }) => request.cookies.set(name, value));
          resposta = NextResponse.next({ request });
          cookiesParaSalvar.forEach(({ name, value, options }) =>
            resposta.cookies.set(name, value, options),
          );
          // Impede que uma resposta com a sessão de alguém fique em cache
          // e seja entregue a outra pessoa.
          Object.entries(cabecalhos ?? {}).forEach(([chave, valor]) =>
            resposta.headers.set(chave, valor),
          );
        },
      },
    },
  );

  // getClaims() confere a assinatura do login. Não troque por
  // getSession(), que confia no cookie sem verificar.
  const { data } = await supabase.auth.getClaims();
  const usuarioId = data?.claims?.sub;
  const caminho = request.nextUrl.pathname;

  // Redireciona mantendo os cookies renovados.
  const redirecionar = (destino: string) => {
    const url = request.nextUrl.clone();
    url.pathname = destino;
    url.search = "";
    const r = NextResponse.redirect(url);
    resposta.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  // Sem login: só pode ver as rotas públicas.
  if (!usuarioId) {
    return ehRotaPublica(caminho) ? resposta : redirecionar("/login");
  }

  // O callback do login e a política de privacidade passam sem desvios.
  if (caminho.startsWith("/auth") || caminho === "/privacidade") return resposta;

  // Com login: descobre o papel (o RLS deixa cada um ler o próprio perfil).
  const { data: perfil } = await supabase
    .from("perfis")
    .select("papel")
    .eq("id", usuarioId)
    .maybeSingle();
  const papel = perfil?.papel ?? "pendente";

  if (papel === "pendente") {
    return caminho === "/aguardando-aprovacao" ? resposta : redirecionar("/aguardando-aprovacao");
  }

  // Já aprovado: não faz sentido ficar no login nem na tela de espera.
  if (caminho === "/login" || caminho === "/aguardando-aprovacao") {
    return redirecionar("/calendario");
  }

  // Área de admin: só admins.
  if (caminho.startsWith("/admin") && papel !== "admin") {
    return redirecionar("/calendario");
  }

  return resposta;
}
