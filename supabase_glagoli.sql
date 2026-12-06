-- Brihta-ANG: Nepravilni glagoli (glagoli/) – napredek v računu, tekmovanje »Napiši v 1 minuti« in lestvica
--
-- Računi so isti kot na Šoli in v Brihta-MAT (tabela students). Gost igra brez računa: vse ostane na napravi,
-- na lestvico ne pride.
--   ang_glagoli        zvezdice na zemljevidu (5 sklopov × 4 stopnje) in rekordi »Vaja dela mojstra!«
--   ang_glagoli_tekme  vsak krog tekmovanja (slovenska beseda → tri oblike, 2 minuti, točka za vsako pravilno obliko)
-- Lestvica: vsak učenec samo enkrat (njegov najboljši rezultat), »ta teden« (od ponedeljka) in »vseh časov«.
-- Ime je display_name (ime, pri enakih še začetnica priimka), zraven razred. Lestvico vidi samo prijavljen
-- učenec ali učitelj (veljavna seja Šole), ne vsak z interneta.
--
-- Zaženi v Supabase → SQL Editor (celo datoteko naenkrat). Varno za ponoven zagon.

-- ── 1. Tabeli ─────────────────────────────────────────────────────────────
create table if not exists public.ang_glagoli (
  student_id   uuid primary key references public.students(id) on delete cascade,
  napredek     jsonb not null default '{}'::jsonb,   -- {"1":[3,2,0,0], …}: zvezdice po sklopu in stopnji
  rekordi      jsonb not null default '{}'::jsonb,   -- {"glagoli_minuta_namig_vsi": 7, …}
  posodobljeno timestamptz not null default now()
);

create table if not exists public.ang_glagoli_tekme (
  id         bigserial primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  tocke      int not null check (tocke between 0 and 300),
  napak      int not null default 0 check (napak between 0 and 500),
  ustvarjeno timestamptz not null default now()
);
create index if not exists ang_glagoli_tekme_cas    on public.ang_glagoli_tekme (ustvarjeno);
create index if not exists ang_glagoli_tekme_ucenec on public.ang_glagoli_tekme (student_id, ustvarjeno desc);

-- Dostop samo prek funkcij spodaj.
alter table public.ang_glagoli       enable row level security;
alter table public.ang_glagoli_tekme enable row level security;
revoke all on public.ang_glagoli, public.ang_glagoli_tekme from anon, authenticated;

-- ── 2. Združevanje (učenec igra na več napravah: večja vrednost zmaga) ────
-- _ang_st je iz supabase_anglescina.sql (število iz jsonb, sicer 0).
create or replace function public._ang_glagoli_napredek(a jsonb, b jsonb)
returns jsonb language sql immutable as $$
  with x as (
    select case when jsonb_typeof(a) = 'object' then a else '{}'::jsonb end a,
           case when jsonb_typeof(b) = 'object' then b else '{}'::jsonb end b
  )
  select coalesce(jsonb_object_agg(kk.k, z.zv), '{}'::jsonb)
    from x
    cross join (select jsonb_object_keys(x.a) k from x union select jsonb_object_keys(x.b) from x) kk
    cross join lateral (
      select jsonb_agg(least(greatest(public._ang_st((x.a->kk.k)->i), public._ang_st((x.b->kk.k)->i)), 3) order by i) zv
        from generate_series(0, 3) i) z
   where kk.k ~ '^[0-9a-z]{1,10}$';
$$;

create or replace function public._ang_glagoli_rekordi(a jsonb, b jsonb)
returns jsonb language sql immutable as $$
  with x as (
    select case when jsonb_typeof(a) = 'object' then a else '{}'::jsonb end a,
           case when jsonb_typeof(b) = 'object' then b else '{}'::jsonb end b
  )
  select coalesce(jsonb_object_agg(k, least(greatest(public._ang_st(x.a->k), public._ang_st(x.b->k)), 1000)), '{}'::jsonb)
    from x, (select jsonb_object_keys(x.a) k from x union select jsonb_object_keys(x.b) from x) kk
   where k ~ '^[a-z0-9_]{1,40}$';
$$;

-- ── 3. Učenec: preberi in shrani napredek ─────────────────────────────────
-- Pošlje napredek z naprave, vrne združenega (to naprava shrani). Brez p_napredek samo prebere.
create or replace function public.ang_glagoli_shrani(p_student uuid, p_napredek jsonb default null, p_rekordi jsonb default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare n jsonb; r jsonb;
begin
  if p_student is null or not exists (select 1 from students where id = p_student) then return null; end if;
  if length(coalesce(p_napredek, '{}')::text) > 5000 or length(coalesce(p_rekordi, '{}')::text) > 5000 then return null; end if;
  select public._ang_glagoli_napredek(g.napredek, p_napredek), public._ang_glagoli_rekordi(g.rekordi, p_rekordi)
    into n, r from ang_glagoli g where g.student_id = p_student for update;
  if not found then
    n := public._ang_glagoli_napredek('{}', p_napredek); r := public._ang_glagoli_rekordi('{}', p_rekordi);
  end if;
  if p_napredek is not null or p_rekordi is not null then
    insert into ang_glagoli as g (student_id, napredek, rekordi) values (p_student, n, r)
    on conflict (student_id) do update set napredek = excluded.napredek, rekordi = excluded.rekordi, posodobljeno = now();
  end if;
  return jsonb_build_object('napredek', n, 'rekordi', r);
end; $$;

-- ── 4. Lestvica ───────────────────────────────────────────────────────────
-- Najboljši rezultat vsakega učenca od trenutka p_od; pri enakem je višje, kdor ga je dosegel prej.
create or replace function public._ang_glagoli_top(p_student uuid, p_od timestamptz)
returns jsonb language sql stable security definer set search_path = public as $$
  with b as (
    select distinct on (t.student_id) t.student_id, t.tocke, t.ustvarjeno
      from ang_glagoli_tekme t
     where t.ustvarjeno >= p_od and t.tocke > 0
     order by t.student_id, t.tocke desc, t.ustvarjeno asc
  ), r as (
    select b.*, rank() over (order by b.tocke desc) mesto,
           row_number() over (order by b.tocke desc, b.ustvarjeno asc) vrsta
      from b
  )
  select jsonb_build_object(
    'top', coalesce((
      select jsonb_agg(jsonb_build_object(
               'mesto', r.mesto, 'ime', coalesce(nullif(s.display_name, ''), s.username), 'emoji', s.emoji,
               'razred', nullif(public.razred_ali_obisk(s.obiskovalec, s.letnik, s.oddelek, current_date), 'OBISK'),
               'tocke', r.tocke, 'jaz', r.student_id = p_student) order by r.vrsta)
        from r join students s on s.id = r.student_id
       where r.vrsta <= 10), '[]'::jsonb),
    'jaz', (select jsonb_build_object('mesto', r.mesto, 'tocke', r.tocke) from r where r.student_id = p_student),
    'igralcev', (select count(*) from r));
$$;

-- Lestvica za prijavljenega učenca (p_student) ali učitelja (p_seja).
create or replace function public.ang_glagoli_lestvica(p_student uuid, p_seja uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare zac timestamptz := date_trunc('week', now() at time zone 'Europe/Ljubljana') at time zone 'Europe/Ljubljana';
begin
  if not ((p_student is not null and exists (select 1 from students where id = p_student))
          or (p_seja is not null and public._sola_ucitelj(p_seja) is not null)) then return null; end if;
  return jsonb_build_object('teden', public._ang_glagoli_top(p_student, zac),
                            'vse',   public._ang_glagoli_top(p_student, '-infinity'::timestamptz));
end; $$;

-- Shrani krog tekmovanja in vrne lestvico. Krog traja 2 minuti, zato največ en vpis na 110 s.
create or replace function public.ang_glagoli_tekma(p_student uuid, p_tocke int, p_napak int)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if p_student is null or not exists (select 1 from students where id = p_student) then return null; end if;
  if p_tocke is null or p_tocke < 0 or p_tocke > 300 then return null; end if;
  if not exists (select 1 from ang_glagoli_tekme where student_id = p_student and ustvarjeno > now() - interval '110 seconds') then
    insert into ang_glagoli_tekme (student_id, tocke, napak)
    values (p_student, p_tocke, least(greatest(coalesce(p_napak, 0), 0), 500));
  end if;
  return public.ang_glagoli_lestvica(p_student, null);
end; $$;

grant execute on function public.ang_glagoli_shrani(uuid, jsonb, jsonb) to anon, authenticated;
grant execute on function public.ang_glagoli_lestvica(uuid, uuid)       to anon, authenticated;
grant execute on function public.ang_glagoli_tekma(uuid, int, int)      to anon, authenticated;
revoke execute on function public._ang_glagoli_top(uuid, timestamptz)    from public, anon, authenticated;
revoke execute on function public._ang_glagoli_napredek(jsonb, jsonb)    from public, anon;
revoke execute on function public._ang_glagoli_rekordi(jsonb, jsonb)     from public, anon;
