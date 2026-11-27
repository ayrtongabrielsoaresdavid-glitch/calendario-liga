// Página inicial provisória (fase 1).
// Na fase 3 ela vai redirecionar para /login ou /calendario, conforme o usuário.
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 dark:bg-black">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Liga Empreendedora · Unicamp
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Calendário
        </h1>
        <p className="mt-4 text-zinc-600 dark:text-zinc-400">
          Em construção. Em breve, membros poderão entrar com a conta Google
          para ver os eventos da Liga.
        </p>
      </div>
    </main>
  );
}
