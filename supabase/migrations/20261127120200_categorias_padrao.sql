-- =====================================================================
-- Migration 3 — Categorias padrão
-- =====================================================================
-- Ficam numa migration (e não no seed.sql) porque o seed.sql só roda no
-- banco local de testes; migrations rodam também no banco de produção.
-- "on conflict do nothing" = se a categoria já existir, não faz nada.
-- Admins podem renomear, mudar a cor ou desativar depois.
-- =====================================================================

insert into public.categorias (nome, cor) values
  ('Reunião geral',      '#2563eb'),  -- azul
  ('Diretoria',          '#7c3aed'),  -- roxo
  ('Evento aberto',      '#16a34a'),  -- verde
  ('Processo seletivo',  '#ea580c'),  -- laranja
  ('Prazo / entrega',    '#dc2626'),  -- vermelho
  ('Outro',              '#64748b')   -- cinza
on conflict (nome) do nothing;
