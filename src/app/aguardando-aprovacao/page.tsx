import type { Metadata } from "next";
import { Suspense } from "react";
import { CartaoCentral } from "@/components/ui/Cartao";
import { BotaoSair } from "@/components/ui/BotaoSair";
import { obterPerfil } from "@/lib/auth/papeis";

export const metadata: Metadata = { title: "Aguardando aprovação · Calendário Liga Empreendedora" };

export default function PaginaAguardando() {
  return (
    <CartaoCentral>
      <h1 className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
        Aguardando aprovação
      </h1>
      <p className="mt-4 text-zinc-600 dark:text-zinc-400">
        Seu acesso foi registrado. Um admin da Liga precisa aprovar sua entrada antes de você ver o
        calendário. Volte mais tarde ou avise alguém da diretoria.
      </p>
      {/* Quem está logado só se sabe na hora do pedido: por isso o Suspense. */}
      <Suspense fallback={<div className="mt-6 h-16" />}>
        <QuemEstaLogado />
      </Suspense>
    </CartaoCentral>
  );
}

async function QuemEstaLogado() {
  const perfil = await obterPerfil();
  return (
    <div className="mt-6 flex flex-col items-center gap-3">
      {perfil && <p className="text-sm text-zinc-500">Conectado como {perfil.email}</p>}
      <BotaoSair />
    </div>
  );
}
