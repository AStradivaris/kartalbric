-- Canlı sonuç: kulüpteki tbm-server oyun sırasında geçici sıralamayı buraya yazar.
-- Oyuncu listesi: federasyon numarası -> ad soyad (canlı sıralamada isimler için).
-- Supabase SQL Editor'de bir kez çalıştırın.

-- ---- Turnuvalar: canlı kayıt alanları ----
alter table tournaments add column if not exists live boolean not null default false;
alter table tournaments add column if not exists live_key text;            -- .bws oturum kimliği + bölüm
alter table tournaments add column if not exists live_updated_at timestamptz;
create unique index if not exists tournaments_live_key_idx on tournaments (live_key) where live_key is not null;

-- ---- Oyuncu listesi (yalnızca yönetici okur ve yazar) ----
create table if not exists players (
  number text primary key,                       -- "063085" (6 hane, plaka kodu ile); kursiyer "1" vb.
  name text not null,                            -- "Murat GÜNGÖR"
  source text not null default 'manuel',         -- 'federasyon' | 'manuel'
  updated_at timestamptz not null default now()
);
alter table players enable row level security;
drop policy if exists "yonetici okur yazar" on players;
create policy "yonetici okur yazar" on players for all to authenticated using (true) with check (true);

-- ---- Canlı yayın anahtarı (yalnızca özeti saklanır; tabloya kimse doğrudan erişemez) ----
create table if not exists live_keys (
  id uuid primary key default gen_random_uuid(),
  key_hash text not null,
  created_at timestamptz not null default now()
);
alter table live_keys enable row level security;

-- Yönetici panelinden yeni anahtar üretir; eskisi geçersiz olur. Anahtar yalnızca bir kez gösterilir.
create or replace function create_live_key() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare k text;
begin
  if auth.role() is distinct from 'authenticated' then
    raise exception 'Yetkisiz';
  end if;
  k := encode(extensions.gen_random_bytes(24), 'hex');
  delete from live_keys where true;
  insert into live_keys (key_hash) values (encode(extensions.digest(k, 'sha256'), 'hex'));
  return k;
end $$;
revoke all on function create_live_key() from public, anon;
grant execute on function create_live_key() to authenticated;

-- Numara -> isim (bilinmiyorsa "Oyuncu 123456"). 5 haneli numaraya plaka kodunun sıfırı eklenerek de bakılır.
create or replace function live_player_name(n text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select name from players where number = n
       or (n ~ '^[0-9]{5}$' and number = lpad(n, 6, '0'))
     order by number = n desc limit 1),
    'Oyuncu ' || n);
$$;
revoke all on function live_player_name(text) from public, anon, authenticated;

-- tbm-server çağırır. Sadece sıralama yazılır (board sonuçları canlıyken yayınlanmaz).
-- Resmî sonuç yüklenmiş (live = false) bir turnuvanın üstüne yazmaz.
--   p_data = { "singleWinner": bool, "finished": bool, "results": int,
--              "pairs": [ { "id", "rank", "dir", "table", "mp", "pct", "boards", "numbers": ["063085", ...] } ] }
create or replace function push_live(p_key text, p_live_key text, p_title text, p_played_on date, p_data jsonb)
returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  tid uuid;
  is_live boolean;
  v_pairs jsonb;
  v_data jsonb;
begin
  if p_key is null or not exists (
       select 1 from live_keys where key_hash = encode(extensions.digest(p_key, 'sha256'), 'hex')) then
    raise exception 'Geçersiz canlı yayın anahtarı';
  end if;
  if coalesce(length(p_live_key), 0) not between 1 and 100
     or coalesce(length(trim(p_title)), 0) not between 1 and 80
     or p_played_on is null
     or jsonb_typeof(p_data -> 'pairs') is distinct from 'array'
     or pg_column_size(p_data) > 200000 then
    raise exception 'Geçersiz veri';
  end if;

  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', (p ->> 'id')::int,
             'rank', (p ->> 'rank')::int,
             'dir', case when p ->> 'dir' = 'EW' then 'EW' else 'NS' end,
             'table', (p ->> 'table')::int,
             'mp', (p ->> 'mp')::numeric,
             'pct', (p ->> 'pct')::numeric,
             'boards', (p ->> 'boards')::int,
             'names', coalesce((select jsonb_agg(live_player_name(n)) from jsonb_array_elements_text(p -> 'numbers') n
                                 where n ~ '^[0-9]{1,16}$'), '[]'::jsonb))
           ) order by (p ->> 'id')::int), '[]'::jsonb)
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
revoke all on function push_live(text, text, text, date, jsonb) from public;
grant execute on function push_live(text, text, text, date, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
