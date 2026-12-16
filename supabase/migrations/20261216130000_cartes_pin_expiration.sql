-- Infos lues sur les e-cartes cadeaux importées depuis un PDF
alter table cartes_cadeaux
  add column pin text,
  add column numero text,
  add column date_expiration date;
