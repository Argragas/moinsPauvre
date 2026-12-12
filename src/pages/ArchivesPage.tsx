import { Icon } from '../components/Icon'
import { LogoTile } from '../components/LogoTile'
import { useToast } from '../hooks/useToast'
import { useAuth } from '../hooks/useAuth'
import { useArchives, type ArchivedRow } from '../hooks/useArchives'
import { euro } from '../lib/mockData'
import { toEnseigneDisplay } from '../lib/display'
import type { CarteCadeau, CodePromo } from '../lib/types'

function describe(a: ArchivedRow) {
  if (a.kind === 'carte') {
    const c = a.row as CarteCadeau
    return { label: c.label || 'Carte cadeau', sub: Number(c.montant_restant) > 0 ? `Solde ${euro(Number(c.montant_restant))}` : 'Solde épuisé' }
  }
  const c = a.row as CodePromo
  return { label: c.label || c.code, sub: 'Code promo' }
}

export function ArchivesPage() {
  const flash = useToast()
  const { session } = useAuth()
  const { items, loading, restore } = useArchives()

  const handleRestore = async (a: ArchivedRow) => {
    const { error } = await restore(a)
    flash(error ? error.message : 'Restauré')
  }

  return (
    <div className="screen scr-enter">
      <div className="scroll" style={{ paddingBottom: 'calc(var(--tabbar) + 14px)' }}>
        <div className="head" style={{ paddingTop: 'calc(var(--statusbar) - 30px)' }}>
          <div>
            <div className="h1" style={{ fontSize: 30 }}>Archives</div>
            <div className="dim" style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>Rien ne se perd, tout se restaure</div>
          </div>
        </div>

        <div className="pad" style={{ marginTop: 8 }}>
          {items.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {items.map(a => {
                const e = a.row.enseignes ? toEnseigneDisplay(a.row.enseignes) : null
                const { label, sub } = describe(a)
                const date = new Date(a.row.archived_at ?? '').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
                const by = a.row.archived_by === session?.user.id ? 'toi' : 'un membre'
                return (
                  <div key={a.row.id} className="card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14, opacity: 0.92 }}>
                    <div style={{ filter: 'grayscale(0.5)', opacity: 0.8 }}>{e && <LogoTile enseigne={e} size={46} />}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{label}</div>
                      <div className="dim" style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>
                        {[e?.nom, sub, date, `par ${by}`].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <button className="chip on" onClick={() => handleRestore(a)}>
                      <Icon name="restore" size={15} color="var(--accent-2)" /> Restaurer
                    </button>
                  </div>
                )
              })}
            </div>
          ) : loading ? null : (
            <div className="card" style={{ padding: '46px 24px', textAlign: 'center', marginTop: 12 }}>
              <div style={{ width: 56, height: 56, borderRadius: 17, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <Icon name="archive" size={26} color="var(--dim)" />
              </div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>Aucune archive</div>
              <div className="muted" style={{ fontSize: 14, fontWeight: 600, marginTop: 6 }}>Les cartes et codes archivés apparaîtront ici.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
