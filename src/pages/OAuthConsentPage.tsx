import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { OAuthAuthorizationDetails } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { BrandMark } from '../components/BrandMark'

function hostOf(url: string) {
  try { return new URL(url).host } catch { return url }
}

export function OAuthConsentPage() {
  const [params] = useSearchParams()
  const authorizationId = params.get('authorization_id')
  const [details, setDetails] = useState<OAuthAuthorizationDetails | null>(null)
  const [error, setError] = useState<string | null>(authorizationId ? null : 'Demande d’autorisation introuvable.')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!authorizationId) return
    supabase.auth.oauth.getAuthorizationDetails(authorizationId).then(({ data, error }) => {
      if (error || !data) return setError(error?.message ?? 'Demande d’autorisation introuvable.')
      if ('authorization_id' in data) setDetails(data)
      else window.location.assign(data.redirect_url)
    })
  }, [authorizationId])

  const decide = async (approve: boolean) => {
    if (!authorizationId) return
    setSubmitting(true)
    const { data, error } = approve
      ? await supabase.auth.oauth.approveAuthorization(authorizationId)
      : await supabase.auth.oauth.denyAuthorization(authorizationId)
    if (error || !data) {
      setSubmitting(false)
      return setError(error?.message ?? 'Échec de la demande.')
    }
    window.location.assign(data.redirect_url)
  }

  return (
    <div className="screen">
      <div className="scroll" style={{ paddingTop: 'calc(var(--statusbar) + 22px)' }}>
        <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 18, paddingBottom: 34 }}>
          <BrandMark size={46} />
          <div className="h1" style={{ fontSize: 28 }}>Autoriser l’accès</div>
          {error && <p style={{ color: 'var(--danger)', fontSize: 14.5, fontWeight: 600, margin: 0 }}>{error}</p>}
          {details && (
            <>
              <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontWeight: 700, fontSize: 17 }}>{details.client.name || 'Une application'}</div>
                <div className="muted" style={{ fontSize: 14.5, lineHeight: 1.45 }}>
                  veut accéder à ton compte MoinsPauvre ({details.user.email}) : lire et modifier tes cartes cadeaux,
                  codes promo et enseignes, comme toi dans l’app.
                </div>
                <div className="dim" style={{ fontSize: 13, fontWeight: 600 }}>
                  Retour vers : {hostOf(details.redirect_uri)}
                </div>
              </div>
              <button className="btn btn-primary" disabled={submitting} onClick={() => { void decide(true) }}>Autoriser</button>
              <button className="btn btn-ghost" disabled={submitting} onClick={() => { void decide(false) }}>Refuser</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
