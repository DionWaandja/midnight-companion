import { useState } from 'react'
import { useApp } from '../lib/app'
import { digitsOnly, mapsCoordsHref, mapsPlaceHref, smsHref, telHref } from '../lib/links'
import type { EmergencyContact, SafetyState } from '../types'
import { Icon } from '../components/Icon'
import { EmptyState, SectionHead } from '../components/ui'

interface ContactDraft {
  label: string
  name: string
  phone: string
}

const EMPTY_CONTACT: ContactDraft = { label: '', name: '', phone: '' }

export function Safety() {
  const { state, update, toast } = useApp()
  const safety = state.safety
  const [draft, setDraft] = useState<ContactDraft | null>(null)
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [place, setPlace] = useState('')
  const [geo, setGeo] = useState<'idle' | 'locating' | 'ok' | 'error'>('idle')

  const setSafety = (patch: Partial<SafetyState>) => update((prev) => ({ ...prev, safety: { ...prev.safety, ...patch } }))

  const saveContact = () => {
    if (!draft) return
    const name = draft.name.trim()
    const phone = draft.phone.trim()
    if (!name) {
      toast('Add a name for this contact.')
      return
    }
    if (digitsOnly(phone).length < 6) {
      toast('Add a phone number with its country code, for example +509 5550 1010.')
      return
    }
    const contact: EmergencyContact = { id: `e-${Date.now().toString(36)}`, label: draft.label.trim() || 'Contact', name, phone }
    setSafety({ contacts: [...safety.contacts, contact] })
    setDraft(null)
    toast('Emergency contact added')
  }

  const removeContact = (id: string) => setSafety({ contacts: safety.contacts.filter((item) => item.id !== id) })

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeo('error')
      return
    }
    setGeo('locating')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ lat: position.coords.latitude, lon: position.coords.longitude })
        setGeo('ok')
      },
      () => setGeo('error'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    )
  }

  const placeText = coords
    ? `${coords.lat.toFixed(5)}, ${coords.lon.toFixed(5)} (${mapsCoordsHref(coords.lat, coords.lon)})`
    : place.trim()
      ? `${place.trim()} (${mapsPlaceHref(place.trim())})`
      : ''

  const rideLabel = [safety.rideName.trim(), safety.ridePhone.trim()].filter(Boolean).join(' ')
  const planParts = [
    safety.driver.trim() ? `${safety.driver.trim()} is my designated driver` : '',
    safety.meetingPoint.trim() ? `meeting point: ${safety.meetingPoint.trim()}` : '',
    rideLabel ? `ride home: ${rideLabel}` : '',
  ].filter(Boolean)
  const planText = planParts.length ? planParts.join('; ') : 'going home with people I trust'
  const composed = safety.shareMessage.replaceAll('{place}', placeText || 'a friend\'s place').replaceAll('{plan}', planText)
  const shareReady = placeText.length > 0

  const primary = safety.contacts[0]
  const rideReady = digitsOnly(safety.ridePhone).length >= 6
  const canNativeShare = typeof navigator.share === 'function'

  const shareMessage = async () => {
    try {
      await navigator.share({ text: composed })
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast('Sharing is not available here. Copy the message or send it by SMS instead.')
    }
  }

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(composed)
      toast('Message copied')
    } catch {
      toast('Copy is blocked here. Tap the message and copy it yourself.')
    }
  }

  return (
    <div className="tab safety-tab">
      <header className="tab-head">
        <p className="eyebrow">Safety</p>
        <h1 className="tab-title">Get there. Get home safe.</h1>
        <p className="tab-lede">Your people, your ride and your plan, ready in one tap. One-tap buttons open your phone app; you decide what to send.</p>
      </header>

      <section className="block">
        <SectionHead kicker="Emergency contacts" title="Who to reach" />

        {draft && (
          <form
            className="panel form"
            onSubmit={(event) => {
              event.preventDefault()
              saveContact()
            }}
          >
            <h3 className="form-title">New emergency contact</h3>
            <div className="form-grid">
              <label className="field">
                <span>Label</span>
                <input className="input" value={draft.label} onChange={(event) => setDraft({ ...draft, label: event.target.value })} placeholder="e.g. Mum, Best friend" autoComplete="off" />
              </label>
              <label className="field">
                <span>Name</span>
                <input className="input" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="e.g. Marie" autoComplete="off" />
              </label>
            </div>
            <label className="field">
              <span>Phone (with country code)</span>
              <input className="input" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} placeholder="+509 5550 1010" inputMode="tel" autoComplete="off" />
            </label>
            <div className="form-actions">
              <button type="submit" className="btn">
                <Icon name="check" size={18} /> Save contact
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
                Cancel
              </button>
            </div>
          </form>
        )}

        {safety.contacts.length === 0 && !draft ? (
          <EmptyState icon={<Icon name="phone" size={26} />} title="No emergency contacts yet" text="Add one or two people you would call if the night goes sideways. Their numbers stay on this device.">
            <button type="button" className="btn" onClick={() => setDraft({ ...EMPTY_CONTACT })}>
              <Icon name="plus" size={18} /> Add contact
            </button>
          </EmptyState>
        ) : (
          <>
            {!draft && (
              <button type="button" className="btn btn-ghost add-btn" onClick={() => setDraft({ ...EMPTY_CONTACT })}>
                <Icon name="plus" size={18} /> Add contact
              </button>
            )}
            <ul className="list">
              {safety.contacts.map((contact) => (
                <li className="list-item" key={contact.id}>
                  <div className="item-main">
                    <p className="item-title">{contact.name}</p>
                    <p className="item-sub">
                      {contact.label} · {contact.phone}
                    </p>
                  </div>
                  <div className="item-actions">
                    <a className="btn btn-call" href={telHref(contact.phone)}>
                      <Icon name="phone" size={18} /> Call {contact.name}
                    </a>
                    <button type="button" className="btn-icon btn-icon-quiet" onClick={() => removeContact(contact.id)} aria-label={`Delete ${contact.name}`}>
                      <Icon name="trash" size={18} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="block">
        <SectionHead kicker="Your way home" title="Ride and plan" />
        <div className="panel">
          <div className="form-grid">
            <label className="field">
              <span>Designated driver</span>
              <input className="input" value={safety.driver} onChange={(event) => setSafety({ driver: event.target.value })} placeholder="Who is not drinking tonight" autoComplete="off" />
            </label>
            <label className="field">
              <span>Meeting point</span>
              <input className="input" value={safety.meetingPoint} onChange={(event) => setSafety({ meetingPoint: event.target.value })} placeholder="Where the group meets if you split up" autoComplete="off" />
            </label>
          </div>
          <div className="form-grid">
            <label className="field">
              <span>Ride name</span>
              <input className="input" value={safety.rideName} onChange={(event) => setSafety({ rideName: event.target.value })} placeholder="e.g. Jean, taxi, night bus" autoComplete="off" />
            </label>
            <label className="field">
              <span>Ride phone</span>
              <input className="input" value={safety.ridePhone} onChange={(event) => setSafety({ ridePhone: event.target.value })} placeholder="+509 5550 0199" inputMode="tel" autoComplete="off" />
            </label>
          </div>
          <div className="action-grid">
            {rideReady ? (
              <a className="btn btn-call" href={telHref(safety.ridePhone)}>
                <Icon name="phone" size={20} /> Call my ride{safety.rideName.trim() ? ` (${safety.rideName.trim()})` : ''}
              </a>
            ) : (
              <button type="button" className="btn" disabled>
                <Icon name="phone" size={20} /> Call my ride
              </button>
            )}
            {primary ? (
              <a className="btn btn-home" href={smsHref(primary.phone, safety.homeMessage || 'I\'m home safe.')}>
                <Icon name="send" size={20} /> I&rsquo;m home safe &rarr; {primary.name}
              </a>
            ) : (
              <button type="button" className="btn" disabled>
                <Icon name="send" size={20} /> I&rsquo;m home safe
              </button>
            )}
          </div>
          {!rideReady && <p className="field-hint">Add your ride&rsquo;s number above to unlock the call button.</p>}
          {!primary && <p className="field-hint">Add an emergency contact above to unlock the &ldquo;I&rsquo;m home safe&rdquo; message.</p>}
          <label className="field">
            <span>Home-safe message</span>
            <input className="input" value={safety.homeMessage} onChange={(event) => setSafety({ homeMessage: event.target.value })} placeholder="I'm home safe. Happy New Year!" autoComplete="off" />
          </label>
        </div>
      </section>

      <section className="block">
        <SectionHead kicker="Share my location" title="Tell someone where you are" text="Find your position or type the place, check the message, then share it however you like." />
        <div className="panel">
          <div className="form-grid">
            <div className="field">
              <span>My position</span>
              <button type="button" className="btn btn-ghost" onClick={locate} disabled={geo === 'locating'}>
                <Icon name="location" size={18} /> {geo === 'locating' ? 'Finding you…' : coords ? 'Update my position' : 'Use my location'}
              </button>
              {geo === 'ok' && coords && (
                <p className="field-hint">
                  Position found: {coords.lat.toFixed(5)}, {coords.lon.toFixed(5)} ·{' '}
                  <a href={mapsCoordsHref(coords.lat, coords.lon)} target="_blank" rel="noopener noreferrer">
                    open in Maps
                  </a>
                </p>
              )}
              {geo === 'error' && <p className="field-hint">Location is not available (permission or signal). Type the place instead.</p>}
              {coords && (
                <button type="button" className="btn-link" onClick={() => { setCoords(null); setGeo('idle') }}>
                  Remove my position
                </button>
              )}
            </div>
            <label className="field">
              <span>Or type where you are</span>
              <input className="input" value={place} onChange={(event) => setPlace(event.target.value)} placeholder="e.g. 12 Rue Capois, Port-au-Prince" autoComplete="off" />
            </label>
          </div>
          <label className="field">
            <span>Message to share</span>
            <textarea className="input textarea" rows={4} readOnly value={composed} aria-label="Message to share" onFocus={(event) => event.currentTarget.select()} />
          </label>
          <div className="action-grid">
            <button type="button" className="btn" onClick={() => void shareMessage()} disabled={!shareReady || !canNativeShare}>
              <Icon name="share" size={20} /> Share with my plan
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => void copyMessage()}>
              <Icon name="download" size={20} /> Copy message
            </button>
            {primary && shareReady && (
              <a className="btn btn-ghost" href={smsHref(primary.phone, composed)}>
                <Icon name="send" size={20} /> SMS to {primary.name}
              </a>
            )}
          </div>
          {!shareReady && <p className="field-hint">Use your location or type where you are, and the message fills in above.</p>}
          {shareReady && !canNativeShare && <p className="field-hint">This browser has no share sheet: copy the message or send it by SMS.</p>}
          <label className="field">
            <span>Safety-plan message</span>
            <textarea className="input textarea" rows={3} value={safety.shareMessage} onChange={(event) => setSafety({ shareMessage: event.target.value })} />
            <span className="field-hint">
              Placeholders: {'{place}'} becomes your position or typed place with a map link, {'{plan}'} becomes your driver, meeting point and ride.
            </span>
          </label>
        </div>
      </section>
    </div>
  )
}
