-- Libellé court affiché sous le code (ex : « −20% dès 60€ »)
alter table codes_promo add column if not exists label text;
