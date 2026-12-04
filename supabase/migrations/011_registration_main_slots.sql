-- Asil kontenjan: bu sayıdan sonraki kayıtlar yedektir (boş = yedek yok).
alter table registration_events
  add column if not exists main_slots integer check (main_slots is null or main_slots > 0);

update registration_events set main_slots = 160 where id = 'ca55e988-755f-4be1-b456-f22a657c958f';

notify pgrst, 'reload schema';
