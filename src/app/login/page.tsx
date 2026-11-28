import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CartaoCentral } from "@/components/ui/Cartao";
import { BotaoGoogle } from "./BotaoGoogle";

export const metadata: Metadata = { title: "Entrar · Calendário Liga Empreendedora" };

export default function PaginaLogin() {
  return (
    <CartaoCentral>
      <h1 className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Calendário</h1>
      <p className="mt-4 text-zinc-600 dark:text-zinc-400">
        Entre com sua conta Google. No primeiro acesso, um admin da Liga precisa aprovar sua
        entrada.
      </p>
      {/* O botão lê a URL (?erro=), que só existe na hora do pedido: por isso o Suspense. */}
      <Suspense fallback={<div className="mt-6 h-11" />}>
        <BotaoGoogle />
      </Suspense>
      <Link
        href="/privacidade"
        className="mt-6 inline-block text-xs text-zinc-500 underline hover:text-zinc-700 dark:hover:text-zinc-300"
      >
        Política de Privacidade
      </Link>
    </CartaoCentral>
  );
}
