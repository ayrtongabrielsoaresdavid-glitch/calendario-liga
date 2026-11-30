# Calendário Liga Empreendedora

Calendário interno da Liga Empreendedora da Unicamp.

**Endereço:** https://calendario-liga.vercel.app

Só membros aprovados veem os eventos. Só editores e admins criam, editam ou apagam eventos.

Este README é para **quem vai cuidar do calendário nas próximas gestões**. As primeiras seções não exigem saber programar.

---

## 1. Como funciona o acesso

| Papel | O que pode fazer |
|---|---|
| **Pendente** | Nada. É o papel de quem acabou de entrar e aguarda aprovação. |
| **Membro** | Ver o calendário. |
| **Editor** | Ver, criar, editar e apagar eventos. |
| **Admin** | Tudo isso, e também aprovar pessoas e mudar papéis. |

**Como alguém novo entra:**
1. A pessoa abre o site e clica em **Entrar com Google**. Qualquer conta Google funciona.
2. Ela cai na tela **"Aguardando aprovação"**.
3. Um admin abre **Usuários** no menu do topo. A bolinha laranja mostra quantas pessoas estão esperando.
4. O admin escolhe o papel da pessoa e clica em **Salvar**.
5. A pessoa recarrega a página e já entra no calendário.

**Para tirar o acesso de alguém:** em **Usuários**, mude o papel da pessoa para **Pendente**.

> O sistema **não deixa** remover o último admin. Mantenha sempre **pelo menos 2 admins**, para a Liga nunca ficar sem ninguém que consiga aprovar pessoas.

---

## 2. Onde fica cada coisa

O calendário depende de 4 serviços, todos no plano gratuito:

| Serviço | Para que serve | Onde acessar | Conta dona hoje |
|---|---|---|---|
| **Vercel** | Hospeda o site | vercel.com, projeto `calendario-liga` | Conta pessoal do Ayrton (time "AG") ⚠️ |
| **Supabase** | Banco de dados e login | supabase.com, projeto `calendario_liga_empreendedora` | Organização "CD Laser CRM" ⚠️ |
| **GitHub** | Guarda o código e o histórico | github.com/ayrtongabrielsoaresdavid-glitch/calendario-liga | Conta pessoal do Ayrton ⚠️ |
| **Google Cloud** | Faz o "Entrar com Google" funcionar | console.cloud.google.com, projeto "calendario liga" | `ligaempreendedora@gmail.com` ✅ |

⚠️ = ainda está numa conta pessoal. Veja a seção 3.

**Como os serviços se conectam:**
- Todo envio de código para o GitHub (branch `main`) faz a Vercel publicar o site sozinha.
- A Vercel guarda o endereço do banco (variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- O Supabase guarda o ID e a chave secreta do login do Google.

---

## 3. Transferência inicial (fazer uma vez)

Hoje três dos quatro serviços estão em contas pessoais. Se essa pessoa perder o acesso ou se desligar da Liga, ninguém mais consegue mexer no site. Por isso, o ideal é transferir tudo para a conta da Liga (`ligaempreendedora@gmail.com`):

- [ ] **Supabase:** criar uma organização "Liga Empreendedora" com a conta da Liga e transferir o projeto para ela. O caminho é **Project Settings → General → Transfer project**. O banco e os usuários continuam iguais.
- [ ] **Vercel:** criar uma conta Vercel com o e-mail da Liga e transferir o projeto para ela. O caminho é **Settings → General → Transfer**. Depois, confira se as duas variáveis de ambiente continuam em **Settings → Environment Variables**.
- [ ] **GitHub:** criar uma conta ou organização da Liga e transferir o repositório. O caminho é **Settings → General → Danger Zone → Transfer**. Depois, confira na Vercel (**Settings → Git**) se o site continua ligado ao repositório.
- [ ] Guardar a senha e os códigos de recuperação da conta `ligaempreendedora@gmail.com` num lugar que passe de gestão em gestão, como um gerenciador de senhas compartilhado da diretoria.

---

## 4. Checklist de passagem de gestão

Faça ao final de cada gestão, com quem sai e quem entra juntos.

**Contas**
- [ ] A nova diretoria recebeu o acesso à conta `ligaempreendedora@gmail.com`, com a senha e a verificação em duas etapas.
- [ ] A senha da conta da Liga foi trocada, se alguém que saiu a conhecia.
- [ ] Na **Vercel**, no **Supabase**, no **GitHub** e no **Google Cloud**:
  - quem entrou foi adicionado como membro;
  - quem saiu foi removido.

**Dentro do calendário** (menu **Usuários**)
- [ ] Pelo menos **2 pessoas da nova diretoria** viraram **Admin**.
- [ ] Os novos responsáveis por eventos viraram **Editor**.
- [ ] Quem saiu da Liga foi mudado para **Pendente**. Quem continua como membro, mas saiu da diretoria, foi mudado para **Membro**.
- [ ] Os admins que saíram foram rebaixados **por último**, depois que os novos já eram admin.

**Conferências**
- [ ] O site abre e o login com Google funciona.
- [ ] No Google Cloud (**Google Auth Platform → Público-alvo**), o status continua **"Em produção"**.
- [ ] Se for preciso, as categorias de evento foram ajustadas por alguém que programa (seção 6).

---

## 5. Se algo der errado

| O que acontece | Causa provável | O que fazer |
|---|---|---|
| O site mostra erro ou não carrega os eventos | No plano gratuito, o Supabase pode **pausar** projetos que ficam muito tempo sem uso (por exemplo, nas férias) | Entrar no Supabase, abrir o projeto e clicar em **Restore project**. Volta em alguns minutos. |
| "Acesso bloqueado" na tela do Google | O app do Google voltou para o modo de teste | Google Cloud → **Google Auth Platform → Público-alvo** → **Publicar app** |
| A pessoa continua em "Aguardando aprovação" | Ainda não foi aprovada, ou não recarregou a página | Um admin aprova em **Usuários**, e a pessoa recarrega a página |
| Não sobrou nenhum admin | Todos saíram sem passar o acesso | Alguém com acesso ao Supabase abre o **SQL Editor** e roda: `update perfis set papel = 'admin' where email = 'email@da.pessoa';` |
| O login com Google parou de funcionar | A chave secreta do Google foi trocada ou expirou | Gerar uma nova chave em Google Cloud → **Clientes** e colar no Supabase → **Authentication → Sign In / Providers → Google** |

---

## 6. Para quem vai programar

Todas as decisões técnicas estão no **[CLAUDE.md](CLAUDE.md)**: arquitetura, banco de dados, regras de segurança e convenções. Leia esse arquivo antes de mexer no código. Ele também é lido automaticamente pelo Claude Code.

**Tecnologias:** Next.js 16, TypeScript, Tailwind, FullCalendar 7, Supabase (Postgres, login e RLS) e Vercel.

### Rodar no seu computador
Pré-requisito: [Node.js](https://nodejs.org) 20 ou mais novo.

1. Instale as dependências:
   ```
   npm install
   ```
2. Copie `.env.example` para `.env.local` e preencha com os valores do Supabase. Eles ficam em **Project Settings → API**.
3. Rode o site:
   ```
   npm run dev
   ```
4. Abra http://localhost:3000.

Antes de enviar mudanças, rode `npm run lint` e `npm run build`. Se os dois passarem, a Vercel também vai conseguir publicar.

### Regras importantes
- **Banco de dados:** toda mudança de estrutura vira um arquivo novo em `supabase/migrations/`. Nunca altere tabelas direto pelo painel.
  - Antes de aplicar, rode `npm run test:banco`. Ele testa, num banco temporário, se cada papel continua podendo só o que deve: membro não edita, último admin protegido, e assim por diante. Se algum teste falhar, **não aplique**.
  - Para aplicar no banco: `npx supabase db push --remote`.
  - Depois, regenere os tipos: `npx supabase gen types --lang typescript --remote --schema public > src/lib/tipos/database.ts`.
- **Segurança:** quem protege os dados é o **RLS**, um conjunto de regras dentro do banco que decide quem lê ou altera cada linha. Toda tabela nova precisa nascer com RLS ligado.
- **Segredos:** nunca envie para o GitHub o arquivo `.env.local` nem a chave `service_role` do Supabase. O repositório é **público**: qualquer pessoa pode ler o código, e por isso não pode haver segredo nele.
