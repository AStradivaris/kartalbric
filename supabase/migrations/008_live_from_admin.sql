-- Canlı sonuç artık yönetim panelinden yayınlanır (kulüp bilgisayarındaki tarayıcı .bws dosyasını okur).
-- Kulüp sunucusu için kurulan anahtar sistemi kaldırılır; yazma yetkisi giriş yapmış yöneticidedir.
-- Supabase SQL Editor'de bir kez çalıştırın (007'den sonra).

drop function if exists push_live(text, text, text, date, jsonb);
drop function if exists create_live_key();
drop table if exists live_keys;

-- Yönetim paneli çağırır. Sadece sıralama yazılır (board sonuçları canlıyken yayınlanmaz);
-- numaralar oyuncu listesinden isme çevrilir; resmî sonuç yüklenmiş (live = false) turnuvanın üstüne yazmaz.
--   p_data = { "singleWinner": bool, "finished": bool, "results": int,
--              "pairs": [ { "id", "rank", "dir", "table", "mp", "pct", "boards", "numbers": ["063085", ...] } ] }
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
               'table', (p ->> 'table')::int,
               'mp', (p ->> 'mp')::numeric,
               'pct', (p ->> 'pct')::numeric,
               'boards', (p ->> 'boards')::int,
               'names', coalesce(
                          (select jsonb_agg(live_player_name(n))
                             from jsonb_array_elements_text(p -> 'numbers') n
                            where n ~ '^[0-9]{1,16}$'),
                          '[]'::jsonb)
             )
             order by (p ->> 'id')::int
           ),
           '[]'::jsonb)
    into v_pairs
    from jsonb_array_elements(p_data -> 'pairs') p;

  v_data := jsonb_build_object(
    'version', 1,
    'pairs', v_pairs,
    'boards', '[]'::jsonb,
    'singleWinner', coalesce((p_data ->> 'singleWinner')::boolean, false),
    'live', jsonb_build_object(
      'updatedAt', now(),
      'finished', coalesce((p_data ->> 'finished')::boolean, false),
      'results', coalesce((p_data ->> 'results')::int, 0)));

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

notify pgrst, 'reload schema';
