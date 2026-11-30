-- Lista "A pagar": a partir de quando um lançamento entra na lista, as vezes já pagas (pela data original)
-- e, no cartão, as faturas já pagas (pela data de fechamento).

alter table public.lancamentos
  add column lembrar_desde date,
  add column pagos jsonb not null default '[]'::jsonb check (jsonb_typeof(pagos) = 'array');

alter table public.caixas
  add column faturas_pagas jsonb not null default '[]'::jsonb check (jsonb_typeof(faturas_pagas) = 'array');
