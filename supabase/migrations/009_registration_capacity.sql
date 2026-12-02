-- Turnuva kayıtlarına kontenjan (çift sayısı sınırı).
-- capacity boşsa sınır yok. Açık turnuvalar 160 çifte sınırlanır.

alter table registration_events
  add column if not exists capacity integer check (capacity is null or capacity > 0);

update registration_events set capacity = 160 where is_open and capacity is null;

-- Sınır veritabanında uygulanır: aynı anda gelen kayıtlar bile kontenjanı aşamaz.
create or replace function enforce_registration_capacity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cap integer;
  used integer;
begin
  -- Turnuva satırını kilitle; eşzamanlı kayıtlar sırayla sayılır.
  select capacity into cap from registration_events where id = new.event_id for update;
  if cap is not null then
    select count(*) into used from registrations where event_id = new.event_id;
    if used >= cap then
      raise exception 'kontenjan_dolu' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists registrations_capacity on registrations;
create trigger registrations_capacity
  before insert on registrations
  for each row execute function enforce_registration_capacity();

notify pgrst, 'reload schema';
