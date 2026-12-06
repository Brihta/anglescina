-- Brihta-ANG: tekmovanje »Napiši v 2 minutah« (7. 12. 2026), ENKRATNA sprememba po supabase_glagoli.sql
-- Prej 1 minuta in točka za cel glagol (največ 60), zdaj 2 minuti in točka za vsako pravilno obliko (največ 300).
-- Stari rezultati niso primerljivi, zato se lestvica izprazni. Zaženi samo enkrat (ponoven zagon spet izbriše lestvico).

alter table public.ang_glagoli_tekme drop constraint if exists ang_glagoli_tekme_tocke_check;
alter table public.ang_glagoli_tekme add constraint ang_glagoli_tekme_tocke_check check (tocke between 0 and 300);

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

delete from public.ang_glagoli_tekme;
