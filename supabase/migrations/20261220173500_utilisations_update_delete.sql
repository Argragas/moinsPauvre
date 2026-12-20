-- Le solde suit aussi la modification et la suppression d'une utilisation
create or replace function update_montant_restant()
returns trigger language plpgsql as $$
begin
  if TG_OP in ('UPDATE', 'DELETE') then
    update cartes_cadeaux
    set montant_restant = montant_restant + OLD.montant
    where id = OLD.carte_id;
  end if;
  if TG_OP in ('INSERT', 'UPDATE') then
    update cartes_cadeaux
    set montant_restant = montant_restant - NEW.montant
    where id = NEW.carte_id;
    return NEW;
  end if;
  return OLD;
end;
$$;

drop trigger if exists trg_update_montant_restant on utilisations;
create trigger trg_update_montant_restant
after insert or update of montant, carte_id or delete on utilisations
for each row execute function update_montant_restant();
