-- Briefing de clientes (rotas /briefing e /admin-briefing). Pode rodar mais de uma vez.
-- Depende de public.is_espian_admin() (phase2.sql): só o e-mail de admin enxerga as respostas.
-- Gravação: somente pela função /api/briefing (service_role). O público não lê nem grava nada direto.

-- ───────── Respostas ─────────
create table if not exists public.briefings (
  id         uuid primary key,                       -- gerado pela API no início do envio
  created_at timestamptz not null default now(),
  nome       text not null,
  email      text not null,
  empresa    text,
  status     text not null default 'novo' check (status in ('novo', 'em_analise', 'proposta', 'fechado', 'arquivado')),
  dados      jsonb not null,                          -- todas as respostas do formulário
  arquivos   jsonb not null default '[]'::jsonb       -- [{ path, nome, tipo, tamanho, logo }]
);
create index if not exists briefings_created_at_idx on public.briefings (created_at desc);

alter table public.briefings enable row level security;
revoke all on public.briefings from anon;
grant select, update, delete on public.briefings to authenticated;
grant all on public.briefings to service_role;

drop policy if exists "admin_read_briefings" on public.briefings;
create policy "admin_read_briefings" on public.briefings for select to authenticated using (public.is_espian_admin());
drop policy if exists "admin_update_briefings" on public.briefings;
create policy "admin_update_briefings" on public.briefings for update to authenticated
  using (public.is_espian_admin()) with check (public.is_espian_admin());
drop policy if exists "admin_delete_briefings" on public.briefings;
create policy "admin_delete_briefings" on public.briefings for delete to authenticated using (public.is_espian_admin());

-- ───────── Arquivos (logomarca e anexos) ─────────
-- Bucket privado, até 10 MB por arquivo. O cliente envia por URL assinada gerada pela API.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('briefings', 'briefings', false, 10485760, array[
  'image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/gif',
  'application/pdf', 'application/zip', 'application/x-zip-compressed',
  'application/postscript', 'application/illustrator', 'image/vnd.adobe.photoshop',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain'
])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin_read_briefing_files" on storage.objects;
create policy "admin_read_briefing_files" on storage.objects for select to authenticated
  using (bucket_id = 'briefings' and public.is_espian_admin());
drop policy if exists "admin_delete_briefing_files" on storage.objects;
create policy "admin_delete_briefing_files" on storage.objects for delete to authenticated
  using (bucket_id = 'briefings' and public.is_espian_admin());
