// Cartão centralizado usado nas telas simples (login, aguardando aprovação).
import type { ReactNode } from "react";

export function CartaoCentral({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-black">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Liga Empreendedora · Unicamp
        </p>
        {children}
      </div>
    </main>
  );
}
