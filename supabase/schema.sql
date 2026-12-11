-- Catalógate · esquema completo. Se puede correr varias veces sin romper nada.
-- Pégalo en Supabase > SQL Editor > New query > Run.

-- ========== TABLAS ==========
create table if not exists public.catalogos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null,
  whatsapp text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.productos (
  id uuid primary key default gen_random_uuid(),
  catalogo_id uuid not null references public.catalogos (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null,
  descripcion text,
  categoria text,
  precio numeric(10,2),
  foto_url text,
  created_at timestamptz not null default now()
);

create index if not exists catalogos_owner_idx on public.catalogos (owner_id);
create index if not exists productos_catalogo_idx on public.productos (catalogo_id);

-- ========== PERMISOS ==========
grant select on public.catalogos, public.productos to anon, authenticated;
grant insert, update, delete on public.catalogos, public.productos to authenticated;

-- ========== SEGURIDAD POR FILA (RLS) ==========
alter table public.catalogos enable row level security;
alter table public.productos enable row level security;

-- catalogos: cualquiera lee, solo el dueño crea / edita / borra
drop policy if exists "catalogos_lectura_publica" on public.catalogos;
create policy "catalogos_lectura_publica" on public.catalogos
  for select using (true);

drop policy if exists "catalogos_crear_propio" on public.catalogos;
create policy "catalogos_crear_propio" on public.catalogos
  for insert to authenticated with check (auth.uid() = owner_id);

drop policy if exists "catalogos_editar_propio" on public.catalogos;
create policy "catalogos_editar_propio" on public.catalogos
  for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "catalogos_borrar_propio" on public.catalogos;
create policy "catalogos_borrar_propio" on public.catalogos
  for delete to authenticated using (auth.uid() = owner_id);

-- productos: cualquiera lee, solo el dueño crea (en su propio catálogo) / edita / borra
drop policy if exists "productos_lectura_publica" on public.productos;
create policy "productos_lectura_publica" on public.productos
  for select using (true);

drop policy if exists "productos_crear_propio" on public.productos;
create policy "productos_crear_propio" on public.productos
  for insert to authenticated with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.catalogos c
      where c.id = catalogo_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "productos_editar_propio" on public.productos;
create policy "productos_editar_propio" on public.productos
  for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "productos_borrar_propio" on public.productos;
create policy "productos_borrar_propio" on public.productos
  for delete to authenticated using (auth.uid() = owner_id);

-- ========== REALTIME ==========
-- "replica identity full" permite avisar en vivo también cuando se borra un producto.
alter table public.productos replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'productos'
  ) then
    alter publication supabase_realtime add table public.productos;
  end if;
end $$;

-- ========== STORAGE: bucket público "fotos" ==========
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;

drop policy if exists "fotos_lectura_publica" on storage.objects;
create policy "fotos_lectura_publica" on storage.objects
  for select using (bucket_id = 'fotos');

-- Cada usuario solo sube a su propia carpeta: {user.id}/{timestamp}.jpg
drop policy if exists "fotos_subir_en_carpeta_propia" on storage.objects;
create policy "fotos_subir_en_carpeta_propia" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "fotos_borrar_propias" on storage.objects;
create policy "fotos_borrar_propias" on storage.objects
  for delete to authenticated using (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
