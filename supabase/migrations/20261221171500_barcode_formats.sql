-- Garder le format exact du code-barres des cartes importées ou scannées.
alter table cartes_cadeaux drop constraint if exists cartes_cadeaux_format_barcode_check;
alter table cartes_cadeaux add constraint cartes_cadeaux_format_barcode_check check (format_barcode in (
  'EAN13', 'EAN8', 'UPCA', 'CODE128', 'CODE39', 'CODE93', 'ITF', 'CODABAR', 'QR', 'AZTEC', 'DATAMATRIX', 'PDF417'
));

alter table codes_promo drop constraint if exists codes_promo_format_barcode_check;
alter table codes_promo add constraint codes_promo_format_barcode_check check (format_barcode in (
  'EAN13', 'EAN8', 'UPCA', 'CODE128', 'CODE39', 'CODE93', 'ITF', 'CODABAR', 'QR', 'AZTEC', 'DATAMATRIX', 'PDF417'
));

-- Retrouver vite le format habituel d'une enseigne.
create index if not exists cartes_cadeaux_enseigne_created_idx on cartes_cadeaux (enseigne_id, created_at desc);
create index if not exists codes_promo_enseigne_created_idx on codes_promo (enseigne_id, created_at desc);
