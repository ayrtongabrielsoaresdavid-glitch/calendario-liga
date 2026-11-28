"use client";
// Botão "Entrar com Google". Roda no navegador porque o login com Google
// funciona levando a pessoa para a página do Google e trazendo de volta.
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { criarClienteNavegador } from "@/lib/supabase/client";

export function BotaoGoogle() {
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  // Se o callback falhar, ele volta para /login?erro=...
  const erroDoCallback = useSearchParams().get("erro");

  async function entrar() {
    setCarregando(true);
    setErro(null);
    const supabase = criarClienteNavegador();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        // Depois do Google, a pessoa volta para esta rota do nosso site.
        redirectTo: `${window.location.origin}/auth/callback`,
        // Sempre deixa escolher a conta (útil para quem tem várias).
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      setErro("Não foi possível iniciar o login. Tente novamente.");
      setCarregando(false);
    }
  }

  const mensagem = erro ?? (erroDoCallback ? "O login não foi concluído. Tente novamente." : null);

  return (
    <div className="mt-6 flex flex-col gap-3">
      <button
        type="button"
        onClick={entrar}
        disabled={carregando}
        className="flex h-11 items-center justify-center gap-3 rounded-lg border border-zinc-300 bg-white px-4 font-medium text-zinc-800 transition-colors hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
          <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12s4.3 9.7 9.6 9.7c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
        </svg>
        {carregando ? "Abrindo o Google…" : "Entrar com Google"}
      </button>
      {mensagem && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {mensagem}
        </p>
      )}
    </div>
  );
}
