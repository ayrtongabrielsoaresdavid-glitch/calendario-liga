# Calendário Liga Empreendedora

- **GitHub:** ayrtongabrielsoaresdavid-glitch/calendario-liga (branch `main`)
- **Banco:** Supabase — projeto `calendario_liga_empreendedora` (ref `yceoebruxopsjiugilqq`, região sa-east-1)
- **Deploy:** Vercel, conectado ao GitHub — todo push em `main` gera deploy de produção; outras branches geram preview.

## Como rodar localmente
Pré-requisito: [Node.js](https://nodejs.org) 20 ou mais novo.

1. Instale as dependências:
   ```
   npm install
   ```
2. Copie `.env.example` para `.env.local` e preencha com os valores do Supabase (Project Settings > API).
3. Rode o site:
   ```
   npm run dev
   ```
   e abra http://localhost:3000.

Antes de enviar mudanças (push), rode `npm run lint` e `npm run build` para garantir que não há erros.

Decisões de arquitetura, papéis de usuário e esquema do banco estão no [CLAUDE.md](CLAUDE.md).
