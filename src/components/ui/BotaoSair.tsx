// Botão "Sair". É um formulário que chama a Server Action `sair`,
// então funciona até com JavaScript desligado.
import { sair } from "@/lib/auth/acoes";

export function BotaoSair() {
  return (
    <form action={sair}>
      <button
        type="submit"
        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
      >
        Sair
      </button>
    </form>
  );
}
