// Cliente Supabase para o SERVIDOR (Server Components, Server Actions e
// Route Handlers). Ele lê a sessão do usuário a partir dos cookies, então
// o banco sabe QUEM está pedindo e aplica as regras de RLS certas.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "@/lib/tipos/database";

export async function criarClienteServidor() {
  // Avisa o Next que daqui em diante tudo roda só na hora do pedido.
  // Necessário porque o Supabase consulta o relógio (Date.now()) para
  // saber se o login expirou, e o Next 16 não aceita isso no pré-render.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesParaSalvar) {
          try {
            cookiesParaSalvar.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Components não podem gravar cookies. Tudo bem:
            // o proxy (src/proxy.ts) já renova a sessão a cada navegação.
          }
        },
      },
    },
  );
}
