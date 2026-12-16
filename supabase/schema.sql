-- =====================================================================
-- Finanzas en pareja — esquema completo
-- Pega todo este archivo en Supabase → SQL Editor → Run.
-- Se puede volver a ejecutar sin perder datos (usa IF NOT EXISTS / OR REPLACE).
-- Requiere Postgres 15+ (el estándar en Supabase).
-- =====================================================================

-- En Supabase pgcrypto ya viene instalada en el esquema "extensions".
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------

create table if not exists public.households (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(trim(name)) between 1 and 60),
  invite_code text not null unique,
  created_at  timestamptz not null default now()
);

create table if not exists public.members (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 40),
  created_at   timestamptz not null default now(),
  -- Permite que otras tablas exijan que la persona pertenezca al MISMO hogar.
  unique (household_id, user_id)
);

-- Color de cada persona (elegible en Ajustes). Para bases ya creadas: se
-- agrega la columna y se rellena con el color que tenían (morado para quien
-- creó el hogar y naranja para quien se unió).
alter table public.members add column if not exists color text;

update public.members m
set color = case when r.rn = 1 then 'morado' else 'naranja' end
from (
  select user_id, row_number() over (partition by household_id order by created_at, user_id) as rn
  from public.members
) r
where r.user_id = m.user_id and m.color is null;

alter table public.members alter column color set not null;
alter table public.members drop constraint if exists members_color_check;
alter table public.members add constraint members_color_check
  check (color in ('morado', 'naranja', 'azul', 'turquesa', 'rosa', 'ambar'));
-- Las dos personas de un hogar no pueden tener el mismo color.
create unique index if not exists members_household_color_idx on public.members (household_id, color);

-- Hogar de la persona autenticada. SECURITY DEFINER para que las políticas
-- de RLS puedan usarla sin recursión sobre la tabla members.
create or replace function public.my_household()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.household_id from public.members m where m.user_id = auth.uid()
$$;

create table if not exists public.cards (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.my_household()
               references public.households (id) on delete cascade,
  name         text not null check (char_length(trim(name)) between 1 and 40),
  holder       uuid not null,
  cut_day      smallint not null check (cut_day between 1 and 31),
  pay_day      smallint not null check (pay_day between 1 and 31),
  credit_limit bigint check (credit_limit is null or credit_limit > 0),
  paid_cuts    date[] not null default '{}',
  created_at   timestamptz not null default now(),
  unique (household_id, id),
  foreign key (household_id, holder) references public.members (household_id, user_id)
);

create table if not exists public.transactions (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.my_household()
               references public.households (id) on delete cascade,
  kind         text not null check (kind in ('gasto', 'ingreso')),
  amount       bigint not null check (amount > 0),
  date         date not null,
  category     text check (category is null or char_length(category) <= 40),
  note         text check (note is null or char_length(note) <= 120),
  made_by      uuid not null,
  card_id      uuid,
  created_at   timestamptz not null default now(),
  foreign key (household_id, made_by) references public.members (household_id, user_id),
  -- Si se borra la tarjeta, el movimiento se conserva como efectivo/débito.
  foreign key (household_id, card_id) references public.cards (household_id, id)
    on delete set null (card_id)
);

create table if not exists public.goals (
  id           uuid primary key default gen_random_uuid(),
  household_id uuid not null default public.my_household()
               references public.households (id) on delete cascade,
  name         text not null check (char_length(trim(name)) between 1 and 60),
  emoji        text not null default '🎯' check (char_length(emoji) <= 16),
  target       bigint not null check (target > 0),
  target_date  date,
  created_at   timestamptz not null default now(),
  unique (household_id, id)
);

create table if not exists public.goal_contributions (
  id           uuid primary key default gen_random_uuid(),
  goal_id      uuid not null references public.goals (id) on delete cascade,
  household_id uuid not null default public.my_household()
               references public.households (id) on delete cascade,
  made_by      uuid not null,
  amount       bigint not null check (amount > 0),
  date         date not null,
  created_at   timestamptz not null default now(),
  foreign key (household_id, goal_id) references public.goals (household_id, id) on delete cascade,
  foreign key (household_id, made_by) references public.members (household_id, user_id)
);

create index if not exists transactions_household_date_idx on public.transactions (household_id, date desc);
create index if not exists transactions_card_idx on public.transactions (card_id) where card_id is not null;
create index if not exists cards_household_idx on public.cards (household_id);
create index if not exists goals_household_idx on public.goals (household_id);
create index if not exists goal_contributions_goal_idx on public.goal_contributions (goal_id, date desc);

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.households         enable row level security;
alter table public.members            enable row level security;
alter table public.cards              enable row level security;
alter table public.transactions       enable row level security;
alter table public.goals              enable row level security;
alter table public.goal_contributions enable row level security;

-- Nada para usuarios anónimos.
revoke all on public.households, public.members, public.cards, public.transactions,
  public.goals, public.goal_contributions from anon;

-- households: se ve y se renombra el propio hogar. Se crea solo vía RPC.
drop policy if exists households_select on public.households;
create policy households_select on public.households
  for select to authenticated using (id = (select public.my_household()));

drop policy if exists households_update on public.households;
create policy households_update on public.households
  for update to authenticated
  using (id = (select public.my_household()))
  with check (id = (select public.my_household()));

revoke insert, update, delete on public.households from authenticated;
grant update (name) on public.households to authenticated;

-- members: se ven las dos personas del hogar y se puede editar el nombre y el
-- color de cualquiera de ellas. Alta solo vía RPC.
drop policy if exists members_select on public.members;
create policy members_select on public.members
  for select to authenticated using (household_id = (select public.my_household()));

drop policy if exists members_update on public.members;
create policy members_update on public.members
  for update to authenticated
  using (household_id = (select public.my_household()))
  with check (household_id = (select public.my_household()));

revoke insert, update, delete on public.members from authenticated;
grant update (display_name, color) on public.members to authenticated;

-- Tablas de datos: lectura y escritura completa para los miembros del hogar.
do $$
declare
  t text;
begin
  foreach t in array array['cards', 'transactions', 'goals', 'goal_contributions'] loop
    execute format('drop policy if exists %1$s_household on public.%1$I', t);
    execute format(
      'create policy %1$s_household on public.%1$I for all to authenticated
         using (household_id = (select public.my_household()))
         with check (household_id = (select public.my_household()))',
      t
    );
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Alta del hogar (RPC seguras)
-- ---------------------------------------------------------------------

-- Código de 8 caracteres sin letras ni números ambiguos (sin 0/O, 1/I/L).
create or replace function public.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text := '';
  bytes bytea := extensions.gen_random_bytes(8);
begin
  for i in 0..7 loop
    code := code || substr(alphabet, (get_byte(bytes, i) % length(alphabet)) + 1, 1);
  end loop;
  return code;
end;
$$;

-- La primera persona crea el hogar. Devuelve el código de invitación.
create or replace function public.create_household(p_household_name text, p_display_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_household uuid;
  v_code text;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión' using errcode = '28000';
  end if;
  if exists (select 1 from public.members where user_id = v_uid) then
    raise exception 'Ya perteneces a un hogar' using errcode = 'P0001';
  end if;
  if char_length(trim(coalesce(p_display_name, ''))) not between 1 and 40 then
    raise exception 'Tu nombre debe tener entre 1 y 40 caracteres' using errcode = '22023';
  end if;

  loop
    v_code := public.generate_invite_code();
    begin
      insert into public.households (name, invite_code)
      values (coalesce(nullif(trim(p_household_name), ''), 'Nuestro hogar'), v_code)
      returning id into v_household;
      exit;
    exception when unique_violation then
      -- Código repetido (muy improbable): se genera otro.
    end;
  end loop;

  insert into public.members (user_id, household_id, display_name, color)
  values (v_uid, v_household, trim(p_display_name), 'morado');

  return v_code;
end;
$$;

-- La segunda persona se une con el código. Devuelve el id del hogar.
create or replace function public.join_household(p_code text, p_display_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_household uuid;
  v_other_color text;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión' using errcode = '28000';
  end if;
  if exists (select 1 from public.members where user_id = v_uid) then
    raise exception 'Ya perteneces a un hogar' using errcode = 'P0001';
  end if;
  if char_length(trim(coalesce(p_display_name, ''))) not between 1 and 40 then
    raise exception 'Tu nombre debe tener entre 1 y 40 caracteres' using errcode = '22023';
  end if;

  -- Bloquea el hogar para que dos uniones simultáneas no pasen de 2 personas.
  select id into v_household from public.households where invite_code = v_code for update;
  if v_household is null then
    raise exception 'Código de invitación no válido' using errcode = 'P0002';
  end if;
  if (select count(*) from public.members where household_id = v_household) >= 2 then
    raise exception 'Este hogar ya tiene dos personas' using errcode = 'P0001';
  end if;

  -- Naranja, salvo que la otra persona ya use naranja o ámbar (que se confunden).
  select color into v_other_color from public.members where household_id = v_household limit 1;

  insert into public.members (user_id, household_id, display_name, color)
  values (
    v_uid, v_household, trim(p_display_name),
    case when v_other_color in ('naranja', 'ambar') then 'morado' else 'naranja' end
  );

  return v_household;
end;
$$;

revoke execute on function public.generate_invite_code() from public, anon, authenticated;
revoke execute on function public.create_household(text, text) from public, anon;
revoke execute on function public.join_household(text, text) from public, anon;
revoke execute on function public.my_household() from public, anon;
grant execute on function public.create_household(text, text) to authenticated;
grant execute on function public.join_household(text, text) to authenticated;
grant execute on function public.my_household() to authenticated;

-- ---------------------------------------------------------------------
-- Realtime: lo que registra una persona aparece en el teléfono de la otra.
-- (Realtime respeta las políticas de RLS de arriba.)
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['members', 'cards', 'transactions', 'goals', 'goal_contributions'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
