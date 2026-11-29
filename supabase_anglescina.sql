-- Brihta-ANG: napredek učencev (prijava z Brihta računom) in pregled za učitelja
--
-- Računi so isti kot na Šoli in v Brihta-MAT (tabela students, prijava z 4 živalmi).
-- Učenec brez prijave vadi kot gost (vse ostane samo na napravi).
-- Prijavljenemu se stanje (točke, niz dni, dosežki, statistika besed) shrani sem.
-- Učitelj (veljavna seja Šole, _sola_ucitelj) vidi pregled razreda.
--
-- V tabelah ni imen: imena pridejo iz students samo v funkcijah za učitelja.
-- Zaženi v Supabase → SQL Editor (celo datoteko naenkrat). Varno za ponoven zagon.

-- ── 1. Tabeli ─────────────────────────────────────────────────────────────
create table if not exists public.ang_stanje (
  student_id uuid primary key references public.students(id) on delete cascade,
  stanje     jsonb not null default '{}'::jsonb,
  odgovorov  int not null default 0,
  pravilnih  int not null default 0,
  zadnjic    timestamptz,
  ustvarjeno timestamptz not null default now()
);

-- Koliko odgovorov je učenec dal na posamezen dan (za »ta teden«).
create table if not exists public.ang_dnevi (
  student_id uuid not null references public.students(id) on delete cascade,
  dan        date not null,
  odgovorov  int not null default 0,
  pravilnih  int not null default 0,
  primary key (student_id, dan)
);

-- Dostop samo prek funkcij spodaj.
alter table public.ang_stanje enable row level security;
alter table public.ang_dnevi  enable row level security;
revoke all on public.ang_stanje, public.ang_dnevi from anon, authenticated;

-- ── 2. Pomožne funkcije ───────────────────────────────────────────────────
create or replace function public._ang_st(j jsonb)
returns int language sql immutable as $$
  select case when jsonb_typeof(j) = 'number' then least(greatest((j::text)::numeric, 0), 1000000000)::int else 0 end;
$$;

-- Kot _ang_st, a za velika števila (čas v ms).
create or replace function public._ang_st8(j jsonb)
returns bigint language sql immutable as $$
  select case when jsonb_typeof(j) = 'number' then least(greatest((j::text)::numeric, 0), 9e15)::bigint else 0 end;
$$;

-- Združi dva števca {ključ: {attempts, correct, unitId?, box?, seen?}}: večja vrednost zmaga.
-- Tako se nič ne izgubi, ko učenec vadi na dveh napravah. Škatla (box 0..5, »znam« od 3 naprej)
-- se vzame iz novejšega zapisa (seen = čas zadnjega odgovora v ms).
create or replace function public._ang_stevci(a jsonb, b jsonb)
returns jsonb language sql immutable as $$
  with x as (
    select case when jsonb_typeof(a) = 'object' then a else '{}'::jsonb end a,
           case when jsonb_typeof(b) = 'object' then b else '{}'::jsonb end b
  )
  select coalesce(jsonb_object_agg(k,
           jsonb_build_object(
             'attempts', greatest(public._ang_st(x.a->k->'attempts'), public._ang_st(x.b->k->'attempts')),
             'correct',  greatest(public._ang_st(x.a->k->'correct'),  public._ang_st(x.b->k->'correct')))
           || case when jsonb_typeof(x.b->k->'unitId') = 'string' then jsonb_build_object('unitId', x.b->k->'unitId')
                   when jsonb_typeof(x.a->k->'unitId') = 'string' then jsonb_build_object('unitId', x.a->k->'unitId')
                   else '{}'::jsonb end
           || case when jsonb_typeof(x.b->k->'box') = 'number'
                        and (jsonb_typeof(x.a->k->'box') <> 'number' or public._ang_st8(x.b->k->'seen') >= public._ang_st8(x.a->k->'seen'))
                     then jsonb_build_object('box', least(public._ang_st(x.b->k->'box'), 5))
                   when jsonb_typeof(x.a->k->'box') = 'number' then jsonb_build_object('box', least(public._ang_st(x.a->k->'box'), 5))
                   else '{}'::jsonb end
           || case when greatest(public._ang_st8(x.a->k->'seen'), public._ang_st8(x.b->k->'seen')) > 0
                     then jsonb_build_object('seen', greatest(public._ang_st8(x.a->k->'seen'), public._ang_st8(x.b->k->'seen')))
                   else '{}'::jsonb end), '{}'::jsonb)
    from x, (select jsonb_object_keys(x.a) k from x union select jsonb_object_keys(x.b) from x) kk
   where length(k) <= 300;
$$;

-- Združi celotno stanje.
-- {score, streak:{last,count,max}, achievements:[…], units:{…}, words:{…}}
create or replace function public._ang_zdruzi(a jsonb, b jsonb)
returns jsonb language plpgsql immutable as $$
declare
  sa jsonb := coalesce(a->'streak', '{}'::jsonb);
  sb jsonb := coalesce(b->'streak', '{}'::jsonb);
  la text := coalesce(sa->>'last', ''); lb text := coalesce(sb->>'last', '');
  s jsonb;
begin
  if lb > la or (lb = la and public._ang_st(sb->'count') >= public._ang_st(sa->'count')) then s := sb; else s := sa; end if;
  return jsonb_build_object(
    'score', greatest(public._ang_st(a->'score'), public._ang_st(b->'score')),
    'streak', jsonb_build_object(
       'last',  case when (s->>'last') ~ '^\d{4}-\d{2}-\d{2}$' then s->>'last' end,
       'count', public._ang_st(s->'count'),
       'max',   greatest(public._ang_st(sa->'max'), public._ang_st(sb->'max'), public._ang_st(s->'count'))),
    'achievements', coalesce((
       select jsonb_agg(distinct v) from (
         select jsonb_array_elements_text(case when jsonb_typeof(a->'achievements') = 'array' then a->'achievements' else '[]' end) v
         union
         select jsonb_array_elements_text(case when jsonb_typeof(b->'achievements') = 'array' then b->'achievements' else '[]' end)
       ) t where length(v) <= 40), '[]'::jsonb),
    'units', public._ang_stevci(a->'units', b->'units'),
    'words', public._ang_stevci(a->'words', b->'words'));
end; $$;

-- ── 3. Učenec: preberi in shrani ──────────────────────────────────────────
create or replace function public.ang_moje(p_student uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when exists (select 1 from students where id = p_student)
              then coalesce((select stanje from ang_stanje where student_id = p_student), '{}'::jsonb) end;
$$;

-- Pošlje celotno stanje z naprave, vrne združeno (to naprava shrani).
create or replace function public.ang_shrani(p_student uuid, p_stanje jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  staro jsonb; novo jsonb;
  st_odg int := 0; st_pr int := 0; n_odg int; n_pr int;
begin
  if p_student is null or not exists (select 1 from students where id = p_student) then return null; end if;
  if jsonb_typeof(p_stanje) <> 'object' or length(p_stanje::text) > 300000 then return null; end if;

  select stanje, odgovorov, pravilnih into staro, st_odg, st_pr
    from ang_stanje where student_id = p_student for update;
  novo := public._ang_zdruzi(coalesce(staro, '{}'::jsonb), p_stanje);
  select coalesce(sum(public._ang_st(v->'attempts')), 0), coalesce(sum(public._ang_st(v->'correct')), 0)
    into n_odg, n_pr from jsonb_each(novo->'words') w(k, v);

  insert into ang_stanje as s (student_id, stanje, odgovorov, pravilnih, zadnjic)
  values (p_student, novo, n_odg, n_pr, case when n_odg > 0 then now() end)
  on conflict (student_id) do update
     set stanje = excluded.stanje, odgovorov = excluded.odgovorov, pravilnih = excluded.pravilnih,
         zadnjic = case when excluded.odgovorov > s.odgovorov then now() else s.zadnjic end;

  if n_odg > coalesce(st_odg, 0) then
    insert into ang_dnevi as d (student_id, dan, odgovorov, pravilnih)
    values (p_student, (now() at time zone 'Europe/Ljubljana')::date,
            n_odg - coalesce(st_odg, 0), greatest(n_pr - coalesce(st_pr, 0), 0))
    on conflict (student_id, dan) do update
       set odgovorov = d.odgovorov + excluded.odgovorov, pravilnih = d.pravilnih + excluded.pravilnih;
  end if;
  return novo;
end; $$;

-- ── 4. Učitelj ────────────────────────────────────────────────────────────
-- Razredi z učenci (in koliko jih je že vadilo).
create or replace function public.ang_razredi(p_seja uuid)
returns table(razred text, ucencev int, vadilo int)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if public._sola_ucitelj(p_seja) is null then return; end if;
  return query
    select r.razred, count(*)::int, count(a.student_id)::int
      from (select s.id, public.razred_ali_obisk(s.obiskovalec, s.letnik, s.oddelek, current_date) razred
              from students s) r
      left join ang_stanje a on a.student_id = r.id and a.odgovorov > 0
     where r.razred is not null
     group by r.razred order by r.razred;
end; $$;

-- Pregled razreda: učenci in najtežje besede.
create or replace function public.ang_razred(p_seja uuid, p_razred text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if public._sola_ucitelj(p_seja) is null then return null; end if;
  with u as (
    select s.id, s.username, s.display_name, s.emoji
      from students s
     where public.razred_ali_obisk(s.obiskovalec, s.letnik, s.oddelek, current_date) = p_razred
  ), b as (
    select w.k beseda, w.v->>'unitId' enota,
           sum(public._ang_st(w.v->'attempts'))::int odg, sum(public._ang_st(w.v->'correct'))::int pr,
           count(*)::int ucencev
      from u join ang_stanje a on a.student_id = u.id, jsonb_each(a.stanje->'words') w(k, v)
     group by 1, 2
  )
  select jsonb_build_object(
    'ucenci', coalesce((
      select jsonb_agg(jsonb_build_object(
               'username', u.username, 'ime', coalesce(nullif(u.display_name, ''), u.username), 'emoji', u.emoji,
               'odgovorov', coalesce(a.odgovorov, 0), 'pravilnih', coalesce(a.pravilnih, 0),
               'zadnjic', a.zadnjic,
               'teden', coalesce((select sum(d.odgovorov) from ang_dnevi d
                                   where d.student_id = u.id and d.dan > current_date - 7), 0),
               'dni', coalesce((select count(*) from ang_dnevi d where d.student_id = u.id), 0),
               'tocke', public._ang_st(a.stanje->'score'),
               'niz', public._ang_st(a.stanje->'streak'->'count'),
               'znanih', coalesce((select count(*) from jsonb_each(case when jsonb_typeof(a.stanje->'words') = 'object' then a.stanje->'words' end) w(k, v)
                                    where public._ang_st(v->'box') >= 3), 0),
               'dosezkov', coalesce(jsonb_array_length(case when jsonb_typeof(a.stanje->'achievements') = 'array'
                                                         then a.stanje->'achievements' end), 0),
               'enote', coalesce(a.stanje->'units', '{}'::jsonb))
             order by coalesce(nullif(u.display_name, ''), u.username))
        from u left join ang_stanje a on a.student_id = u.id), '[]'::jsonb),
    'tezke', coalesce((
      select jsonb_agg(jsonb_build_object('beseda', beseda, 'enota', enota, 'odgovorov', odg,
                                          'pravilnih', pr, 'ucencev', ucencev) order by pr::float / odg, odg desc)
        from (select * from b where odg >= 3 and pr < odg order by pr::float / odg, odg desc limit 20) t), '[]'::jsonb))
  into r;
  return r;
end; $$;

grant execute on function public.ang_moje(uuid)           to anon, authenticated;
grant execute on function public.ang_shrani(uuid, jsonb)  to anon, authenticated;
grant execute on function public.ang_razredi(uuid)        to anon, authenticated;
grant execute on function public.ang_razred(uuid, text)   to anon, authenticated;
revoke execute on function public._ang_zdruzi(jsonb, jsonb)  from public, anon;
revoke execute on function public._ang_stevci(jsonb, jsonb)  from public, anon;
