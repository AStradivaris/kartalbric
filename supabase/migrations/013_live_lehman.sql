-- Lehman turnuvaları da canlı yayınlanır (Kartal Skor'un "Canlı yayınla" düğmesi).
-- p_data.kind = 'lehman' ise her çiftin masadaki IMP'leri (imp, impFor, impAgainst) saklanır ve turnuva
-- sitede Lehman olarak (masalar ve IMP) görünür. 012'deki grup harfi de bu sürümde var.
-- Canlı yayın durdurulunca geçici sonuç siteden kaldırılır (stop_live); resmî sonuç her zamanki gibi yüklenir.
-- Supabase SQL Editor'de çalıştırın (012 çalıştırılmamış olsa da bu yeterli). Tekrar çalıştırmak zararsızdır.

create or replace function publish_live(p_live_key text, p_title text, p_played_on date, p_data jsonb)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  tid uuid;
  is_live boolean;
  v_pairs jsonb;
  v_data jsonb;
begin
  if auth.role() is distinct from 'authenticated' then
    raise exception 'Yetkisiz';
  end if;
  if coalesce(length(p_live_key), 0) not between 1 and 100
     or coalesce(length(trim(p_title)), 0) not between 1 and 80
     or p_played_on is null
     or jsonb_typeof(p_data -> 'pairs') is distinct from 'array'
     or pg_column_size(p_data) > 200000 then
    raise exception 'Geçersiz veri';
  end if;

  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'id', (p ->> 'id')::int,
               'rank', (p ->> 'rank')::int,
               'dir', case when p ->> 'dir' = 'EW' then 'EW' else 'NS' end,
               'section', nullif(left(regexp_replace(coalesce(p ->> 'section', ''), '[^A-Za-z]', '', 'g'), 3), ''),
               'table', (p ->> 'table')::int,
               'mp', (p ->> 'mp')::numeric,
               'pct', (p ->> 'pct')::numeric,
               'boards', (p ->> 'boards')::int,
               -- Lehman: masadaki IMP'ler (çiftin kendi açısından; eşli turnuvada yok)
               'imp', (p ->> 'imp')::numeric,
               'impFor', (p ->> 'impFor')::numeric,
               'impAgainst', (p ->> 'impAgainst')::numeric,
               'names', coalesce(
                          (select jsonb_agg(live_player_name(n))
                             from jsonb_array_elements_text(p -> 'numbers') n
                            where n ~ '^[0-9]{1,16}$'),
                          '[]'::jsonb)
             ) - (case when p_data ->> 'kind' = 'lehman' then '{}'::text[] else array['imp', 'impFor', 'impAgainst'] end)
             order by (p ->> 'id')::int
           ),
           '[]'::jsonb)
    into v_pairs
    from jsonb_array_elements(p_data -> 'pairs') p;

  v_data := jsonb_build_object(
    'version', 1,
    'kind', case when p_data ->> 'kind' = 'lehman' then 'lehman' else 'pairs' end,
    'pairs', v_pairs,
    'boards', '[]'::jsonb,
    'singleWinner', coalesce((p_data ->> 'singleWinner')::boolean, false),
    'live', jsonb_strip_nulls(jsonb_build_object(
      'updatedAt', now(),
      'finished', coalesce((p_data ->> 'finished')::boolean, false),
      'results', coalesce((p_data ->> 'results')::int, 0),
      -- İlerleme (0-999 dışındaki değerler yok sayılır)
      'round', (select v from (select (p_data ->> 'round')::int v) x where v between 0 and 999),
      'rounds', (select v from (select (p_data ->> 'rounds')::int v) x where v between 0 and 999),
      'boardsScored', (select v from (select (p_data ->> 'boardsScored')::int v) x where v between 0 and 999),
      'boardsComplete', (select v from (select (p_data ->> 'boardsComplete')::int v) x where v between 0 and 999),
      'boardsTotal', (select v from (select (p_data ->> 'boardsTotal')::int v) x where v between 0 and 999))));

  select id, live into tid, is_live from tournaments where live_key = p_live_key;
  if tid is null then
    insert into tournaments (title, played_on, data, live, live_key, live_updated_at)
    values (trim(p_title), p_played_on, v_data, true, p_live_key, now())
    returning id into tid;
  elsif is_live then
    update tournaments
       set title = trim(p_title), played_on = p_played_on, data = v_data, live_updated_at = now()
     where id = tid;
  end if; -- resmî sonuç yüklenmişse dokunma
  return tid;
end $$;
revoke all on function publish_live(text, text, date, jsonb) from public, anon;
grant execute on function publish_live(text, text, date, jsonb) to authenticated;

-- Yayın durdurulunca canlı (geçici) sonuç silinir. Resmî sonuç yüklenmiş (live = false) kayda dokunmaz.
create or replace function stop_live(p_live_key text)
returns int
language plpgsql security definer set search_path = public as $$
declare
  n int;
begin
  if auth.role() is distinct from 'authenticated' then
    raise exception 'Yetkisiz';
  end if;
  delete from tournaments where live_key = p_live_key and live = true;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function stop_live(text) from public, anon;
grant execute on function stop_live(text) to authenticated;

notify pgrst, 'reload schema';
