# CLAUDE.md — Calendário Liga Empreendedora (Unicamp)

## ⭐ Regra principal
**Sempre explique o que fez e por quê, em português simples.**
O responsável pelo projeto é iniciante em programação, em Claude Code e em banco de dados.
- Depois de cada mudança, diga: quais arquivos mudou, o que cada mudança faz e por que foi feita assim.
- Explique termos técnicos na primeira vez que aparecerem (ex.: "RLS = regras no banco que decidem quem pode ler/escrever cada linha").
- Quando houver uma escolha importante, apresente a recomendação e o motivo antes de executar.
- Não faça commit, push ou mudança no banco de produção sem o usuário pedir.

---

## 1. Visão do projeto
Calendário interno da Liga Empreendedora da Unicamp. **Só membros aprovados veem** os eventos; **só editores e admins alteram**. Deve durar várias gestões da Liga.

- **GitHub:** `ayrtongabrielsoaresdavid-glitch/calendario-liga` (branch `main`)
- **Supabase:** projeto `calendario_liga_empreendedora` (ref `yceoebruxopsjiugilqq`, região sa-east-1)
- **Vercel:** conectada ao GitHub — push em `main` = deploy de produção; outras branches = preview.

## 2. Stack
| Peça | Papel |
|---|---|
| Next.js 16 (App Router, TypeScript) | Páginas e código de servidor (Server Components + Server Actions) |
| Tailwind CSS | Estilo |
| FullCalendar 7 (`@fullcalendar/react`, tema "forma") | Desenho do calendário (mês / semana / lista) |
| Supabase Auth (Google) | Login sem senha própria |
| Supabase Postgres + RLS | Dados e segurança por linha |
| Vercel | Hospedagem |

## 3. Papéis e permissões
| Papel | Ver eventos | Criar/editar/apagar eventos | Aprovar usuários / mudar papéis |
|---|---|---|---|
| `pendente` (padrão ao logar) | ❌ | ❌ | ❌ |
| `membro` | ✅ | ❌ | ❌ |
| `editor` | ✅ | ✅ | ❌ |
| `admin` | ✅ | ✅ | ✅ |

- Qualquer conta Google pode fazer login, mas entra como `pendente`.
- Visitantes sem login não veem nada além da tela de login.
- Deve haver sempre **pelo menos 2 admins**; o banco impede remover o último.
- **Aprovar pessoas e mudar papéis:** pelo site, em `/admin/usuarios` (só admins). Pendentes aparecem no topo, e o link "Usuários" mostra quantos aguardam.
- **Primeiro admin** (só se o banco for recriado do zero): depois do primeiro login, rodar uma vez no SQL Editor do Supabase:
  `update perfis set papel = 'admin' where email = '<email>';`
- Para tirar o acesso de alguém, mude o papel para `pendente`.

## 4. Arquitetura
```
Navegador ──► Vercel (Next.js) ──► Supabase
                                     ├─ Auth (Google)
                                     └─ Postgres (tabelas + RLS)
```
**Três camadas de proteção (defesa em profundidade):**
1. **Middleware/proxy do Next.js** — sem login → `/login`; `pendente` → `/aguardando-aprovacao`.
2. **Server Actions** — conferem o papel antes de gravar (`exigirPapel('editor')`).
3. **RLS no banco** — a garantia real. Mesmo se alguém burlar o site, o banco recusa.

Esconder botões na tela é só conforto; **nunca** confiar só na interface para segurança.

**Fluxo de novo usuário:** login Google → trigger cria perfil `pendente` → tela "aguardando aprovação" → admin muda o papel em `/admin/usuarios`.

## 5. Estrutura de pastas
```
src/
  app/
    layout.tsx, page.tsx            # moldura comum; "/" redireciona
    login/page.tsx                  # botão "Entrar com Google"
    auth/callback/route.ts          # retorno do login Google
    aguardando-aprovacao/page.tsx
    (protegido)/                    # grupo de rotas que exige login + aprovação
      layout.tsx
      calendario/page.tsx, actions.ts
      admin/usuarios/page.tsx, actions.ts, SeletorPapel.tsx
  components/
    calendario/                     # Calendario.tsx, DetalhesEvento.tsx, FormularioEvento.tsx
    ui/                             # botões, modais
  lib/
    supabase/                       # client.ts (navegador), server.ts (servidor), proxy.ts (lógica do porteiro)
    auth/papeis.ts                  # obterPerfil(), exigirPapel() — só servidor
    auth/papeis-comum.ts            # Papel, NOME_DO_PAPEL, temPapel() — servidor e navegador
    auth/acoes.ts                   # Server Action sair()
    tipos/database.ts               # gerado por `supabase gen types`
  proxy.ts                          # "porteiro" das rotas (no Next 16 o antigo middleware.ts se chama proxy.ts)
supabase/
  migrations/                       # TODA mudança de banco = um arquivo .sql aqui
                                    # (inclui as categorias padrão: o seed.sql só roda no banco local)
  testes/testar-rls.mjs             # testes de segurança do banco (npm run test:banco)
```

## 6. Esquema do banco (resumo)
- **enum `papel_usuario`**: `pendente | membro | editor | admin`
- **`perfis`**: `id` (= auth.users.id, cascade), `email`, `nome`, `avatar_url`, `papel` (default `pendente`), `aprovado_por`, `aprovado_em`, `criado_em`, `atualizado_em`
- **`categorias`**: `id`, `nome` (único), `cor` (hex), `ativa`
- **`eventos`**: `id`, `titulo`, `descricao`, `local`, `inicio`, `fim` (`fim >= inicio`), `dia_inteiro`, `categoria_id`, `criado_por`, `atualizado_por`, `criado_em`, `atualizado_em`; índice em `inicio`

**Funções/triggers:** `criar_perfil_novo_usuario()` (após insert em auth.users), `papel_atual()` (security definer, usada nas políticas), `atualizar_timestamp()`, `registrar_aprovacao()` (preenche `aprovado_por/aprovado_em` quando o papel muda), `proteger_ultimo_admin()`, `preencher_autoria_evento()` (preenche `criado_por/atualizado_por` com o usuário real).

O enum é ordenado (`pendente < membro < editor < admin`), então as políticas usam comparações como `papel_atual() >= 'editor'`. Autoria e aprovação são preenchidas **pelo banco**, nunca confiando no que o site envia.

**RLS:**
| Tabela | Ler | Escrever |
|---|---|---|
| perfis | própria linha; admin vê todas | só admin muda `papel`; inserção só via trigger |
| categorias | membro+ | admin |
| eventos | membro+ | editor+ |

**Futuro (fora do MVP):** eventos recorrentes (RRULE), eventos públicos sem login, auditoria `historico_eventos`, exportar `.ics`.

## 7. Convenções
- Tabelas e colunas em **português, snake_case** (`eventos`, `criado_em`).
- Código em **TypeScript**; tipos do banco gerados com `supabase gen types`, nunca escritos à mão.
- **Banco só muda via migration** em `supabase/migrations/` — nunca editar tabelas direto no painel.
- **Toda tabela nova nasce com RLS ligado** e políticas explícitas.
- Datas como `timestamptz`; exibir em `America/Sao_Paulo` (funções em `src/lib/datas.ts`).
- **Eventos de dia inteiro** (`dia_inteiro = true`): `inicio` = 00:00 do primeiro dia e `fim` = 00:00 do **último** dia (inclusivo), ambos no horário de Brasília. O componente do calendário converte para o "fim exclusivo" que o FullCalendar espera (soma 1 dia).
- **FullCalendar 7**: plugins vêm de subcaminhos de `@fullcalendar/react` (`/daygrid`, `/timegrid`, `/list`). Não instalar os pacotes da v6 (`@fullcalendar/core`, `@fullcalendar/daygrid`…). Os eventos são buscados no navegador pelo período visível; o RLS filtra o acesso.
- **Gravar eventos** só via Server Actions em `src/app/(protegido)/calendario/actions.ts` (`salvarEvento`, `apagarEvento`): cada uma chama `exigirPapel('editor')`, valida os campos no servidor e converte as datas do formulário (horário de Brasília) para instantes com `src/lib/datas.ts`. Erros do banco viram mensagens em português.
- Variáveis de ambiente: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. A chave anon é pública por design (quem protege é o RLS). A chave **`service_role` nunca** vai para o navegador nem para o git.
- Nunca commitar `.env*` (exceto `.env.example`).
- Commits pequenos, mensagem em português descrevendo o porquê.

## 8. Continuidade entre gestões
- Contas donas de Supabase, Vercel, Google Cloud (OAuth) e GitHub devem ficar numa **conta Google institucional da Liga**, não em e-mail pessoal.
- Sempre ≥ 2 admins no sistema.
- O README traz o checklist de **passagem de gestão**, a tabela de onde fica cada conta e a solução de problemas comuns. Ao mudar algo nas contas ou no fluxo de acesso, **atualize o README também**: ele é o manual de quem não programa.
- Situação atual (nov/2026): Google Cloud já na conta da Liga; Vercel (time pessoal "AG"), Supabase (org "CD Laser CRM") e GitHub (conta pessoal, repositório público) ainda precisam ser transferidos.

## 9. Comandos
- `npm install` — instala as dependências (depois de clonar o repositório)
- `npm run dev` — roda o site em http://localhost:3000 enquanto você programa
- `npm run lint` — procura erros comuns no código
- `npm run build` — gera a versão de produção (o mesmo que a Vercel faz); rode antes de dar push

- `npm run test:banco` — testa as regras de segurança do banco (RLS, triggers, permissões) num Postgres temporário em memória, aplicando todas as migrations. **Rode sempre antes de `db push`.** Ao criar uma regra nova no banco, adicione testes em `supabase/testes/testar-rls.mjs`.
- `npx supabase db push --remote` — aplica migrations novas no banco de produção (pedir autorização antes)
- `npx supabase gen types --lang typescript --remote --schema public > src/lib/tipos/database.ts` — regenera os tipos do banco depois de cada migration

O Next.js 16 mudou várias APIs. Antes de escrever código de Next, consulte `AGENTS.md` e os guias em `node_modules/next/dist/docs/`. O `AGENTS.md` é mantido pelo próprio `next dev`: não apague.

**Cache Components está ligado** (`cacheComponents: true`). Na prática: todo componente que lê a sessão/cookies ou dados do usuário precisa ficar dentro de um `<Suspense>`, e **nunca** usar `"use cache"` em consultas ao Supabase que dependem de quem está logado (o resultado de uma pessoa poderia vazar para outra). Na sessão, use `supabase.auth.getClaims()` (verifica a assinatura), nunca `getSession()`.

Componentes com `"use client"` **não podem importar** `src/lib/auth/papeis.ts` nem `src/lib/supabase/server.ts` (usam cookies do servidor). Para nomes e comparação de papéis no navegador, use `papeis-comum.ts`. Depois de uma Server Action que muda dados exibidos pelo servidor, chame `refresh()` de `next/cache`.

## 10. Roadmap
1. ✅ Instalar Next.js 16 + Tailwind v4 (feito: `index.html` removido, `.env.example` com prefixo `NEXT_PUBLIC_`)
2. ✅ Migrations do banco + RLS + categorias padrão (aplicadas no Supabase com `npx supabase db push --remote`)
3. ✅ Login com Google + proxy + tela "aguardando aprovação" + página pública /privacidade (app OAuth do Google publicado "Em produção", tipo Externo, contato ligaempreendedora@gmail.com; marca não verificada de propósito: exigiria domínio próprio)
4. ✅ Calendário somente leitura (FullCalendar 7: mês, semana, lista; janela de detalhes; legenda de categorias)
5. ✅ Criar/editar/apagar eventos (editores): botão "Novo evento", arrastar no calendário, Editar/Apagar nos detalhes (testado gravando no banco)
6. ✅ Painel admin de usuários (`/admin/usuarios`: lista, pendentes em destaque, mudar papel; aviso se houver menos de 2 admins)
7. ✅ Deploy final na Vercel + README com checklist de passagem de gestão (pendente, fora do código: transferir Vercel, Supabase e GitHub para contas da Liga, ver README seção 3)
