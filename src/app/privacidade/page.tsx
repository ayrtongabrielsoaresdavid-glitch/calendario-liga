// Política de Privacidade. Página PÚBLICA (sem login): o Google exige
// esse endereço para publicar o login com Google.
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Política de Privacidade · Calendário Liga Empreendedora",
};

export default function PaginaPrivacidade() {
  return (
    <main className="flex flex-1 justify-center bg-zinc-50 px-4 py-12 dark:bg-black">
      <article className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-8 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          Liga Empreendedora · Unicamp
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Política de Privacidade
        </h1>

        <div className="mt-6 space-y-6 leading-relaxed">
          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">O que é este site</h2>
            <p className="mt-2">
              O Calendário da Liga Empreendedora da Unicamp é uma ferramenta interna, sem fins
              lucrativos, usada pelos membros da Liga para consultar e organizar os eventos da
              entidade.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Quais dados coletamos</h2>
            <p className="mt-2">
              Ao entrar com sua conta Google, recebemos apenas: seu <strong>nome</strong>, seu{" "}
              <strong>e-mail</strong> e sua <strong>foto de perfil</strong>. Também guardamos o seu
              papel no calendário (pendente, membro, editor ou admin) e o registro de quais eventos
              você criou ou alterou.
            </p>
            <p className="mt-2">
              Não acessamos seus contatos, arquivos, agenda do Google ou qualquer outro dado da sua
              conta, e não guardamos a sua senha.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Para que usamos</h2>
            <p className="mt-2">
              Exclusivamente para identificar quem está acessando, permitir que os admins da Liga
              aprovem novos membros e mostrar quem criou ou editou cada evento.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Com quem compartilhamos</h2>
            <p className="mt-2">
              Com ninguém. Os dados não são vendidos nem cedidos a terceiros. Eles ficam guardados
              no Supabase (serviço de banco de dados) e o site é hospedado na Vercel, que atuam
              apenas como fornecedores de infraestrutura. Só os admins da Liga veem a lista de
              usuários.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Seus direitos</h2>
            <p className="mt-2">
              Em conformidade com a Lei Geral de Proteção de Dados (LGPD), você pode pedir a
              qualquer momento a correção ou a exclusão dos seus dados. Basta falar com a diretoria
              da Liga Empreendedora da Unicamp.
            </p>
          </section>

          <p className="text-sm text-zinc-500">Última atualização: novembro de 2026.</p>
        </div>

        <Link
          href="/login"
          className="mt-8 inline-block text-sm font-medium text-zinc-900 underline dark:text-zinc-100"
        >
          Voltar ao login
        </Link>
      </article>
    </main>
  );
}
