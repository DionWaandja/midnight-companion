import { useMemo, useState } from 'react'
import { useApp } from '../lib/app'
import { findCity, searchCities, type City } from '../lib/cities'
import { formatLocalDateTime, zonedNewYearUtc } from '../lib/time'
import { digitsOnly, wishHref } from '../lib/links'
import type { Channel, WishContact } from '../types'
import { Icon } from '../components/Icon'
import { EmptyState, SectionHead } from '../components/ui'

interface Draft {
  id: string | null
  name: string
  phone: string
  channel: Channel
  message: string
  cityId: string
}

const EMPTY_DRAFT: Draft = { id: null, name: '', phone: '', channel: 'whatsapp', message: '', cityId: '' }

/** {name} becomes the first name, {year} the new year, {lastYear} the year that ends. */
function fillMessage(message: string, name: string, year: number): string {
  const first = name.trim().split(/\s+/)[0] || 'friend'
  return message.replaceAll('{name}', first).replaceAll('{year}', String(year)).replaceAll('{lastYear}', String(year - 1))
}

function CityMidnight({ city, year, now }: { city: City; year: number; now: number }) {
  const at = zonedNewYearUtc(year, city.timeZone)
  const diff = at - now
  const hours = Math.floor(diff / 3_600_000)
  const minutes = Math.floor((diff % 3_600_000) / 60_000)
  const when =
    diff <= 0
      ? 'midnight has already arrived there'
      : hours >= 24
        ? `in ${Math.floor(hours / 24)} d ${hours % 24} h`
        : `in ${hours} h ${minutes} min`
  return (
    <div className="city-row">
      <div className="item-main">
        <p className="item-title">
          {city.name} <span className="item-country">{city.country}</span>
        </p>
        <p className="item-sub">
          00:00 there = {formatLocalDateTime(at)} your time · {when}
        </p>
      </div>
    </div>
  )
}

export function Wishes() {
  const { state, update, clock, toast } = useApp()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [cityQuery, setCityQuery] = useState('')
  const [draftCityQuery, setDraftCityQuery] = useState('')
  const year = clock.targetYear
  const contacts = state.contacts
  const templates = state.templates

  const pinned = useMemo<City[]>(() => {
    const seen = new Set<string>()
    const list: City[] = []
    for (const contact of contacts) {
      if (!contact.cityId || seen.has(contact.cityId)) continue
      const city = findCity(contact.cityId)
      if (city) {
        seen.add(contact.cityId)
        list.push(city)
      }
    }
    return list
  }, [contacts])

  const cityResults = useMemo(() => (cityQuery.trim() ? searchCities(cityQuery, 6) : []), [cityQuery])
  const draftCityResults = useMemo(() => (draftCityQuery.trim() ? searchCities(draftCityQuery, 6) : []), [draftCityQuery])

  const openNew = () => {
    setDraft({ ...EMPTY_DRAFT, message: templates[0]?.text ?? '' })
    setDraftCityQuery('')
  }
  const openEdit = (contact: WishContact) => {
    setDraft({ id: contact.id, name: contact.name, phone: contact.phone, channel: contact.channel, message: contact.message, cityId: contact.cityId })
    setDraftCityQuery('')
  }

  const saveDraft = () => {
    if (!draft) return
    const name = draft.name.trim()
    const phone = draft.phone.trim()
    if (!name) {
      toast('Add a name first.')
      return
    }
    if (digitsOnly(phone).length < 6) {
      toast('Add a phone number with its country code, for example +509 5550 1010.')
      return
    }
    const contact: WishContact = {
      id: draft.id ?? `c-${Date.now().toString(36)}`,
      name,
      phone,
      channel: draft.channel,
      message: draft.message.trim(),
      cityId: draft.cityId,
    }
    update((prev) => ({
      ...prev,
      contacts: prev.contacts.some((item) => item.id === contact.id)
        ? prev.contacts.map((item) => (item.id === contact.id ? contact : item))
        : [...prev.contacts, contact],
    }))
    setDraft(null)
    toast(draft.id ? 'Contact updated' : 'Contact added')
  }

  const removeContact = (id: string) => {
    update((prev) => ({ ...prev, contacts: prev.contacts.filter((item) => item.id !== id) }))
  }

  const setTemplate = (id: string, text: string) => {
    update((prev) => ({ ...prev, templates: prev.templates.map((item) => (item.id === id ? { ...item, text } : item)) }))
  }
  const addTemplate = () => {
    update((prev) => ({
      ...prev,
      templates: [...prev.templates, { id: `tpl-${Date.now().toString(36)}`, text: 'Happy New Year, {name}! Wishing you a wonderful {year}. 🥂' }],
    }))
  }
  const removeTemplate = (id: string) => {
    update((prev) => ({ ...prev, templates: prev.templates.length > 1 ? prev.templates.filter((item) => item.id !== id) : prev.templates }))
  }

  const draftCity = draft?.cityId ? findCity(draft.cityId) : undefined

  return (
    <div className="tab wishes-tab">
      <header className="tab-head">
        <p className="eyebrow">Wishes</p>
        <h1 className="tab-title">Words for the people you love</h1>
        <p className="tab-lede">Write each message now. At midnight, one tap opens WhatsApp or SMS with it filled in. You press send.</p>
      </header>

      <section className="block">
        <SectionHead kicker="Your people" title="Midnight messages" />

        {draft && (
          <form
            className="panel form"
            onSubmit={(event) => {
              event.preventDefault()
              saveDraft()
            }}
          >
            <h3 className="form-title">{draft.id ? 'Edit contact' : 'New contact'}</h3>
            <div className="form-grid">
              <label className="field">
                <span>Name</span>
                <input className="input" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="e.g. Marie" autoComplete="off" />
              </label>
              <label className="field">
                <span>Phone (with country code)</span>
                <input
                  className="input"
                  value={draft.phone}
                  onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
                  placeholder="+509 5550 1010"
                  inputMode="tel"
                  autoComplete="off"
                />
              </label>
            </div>
            <div className="form-grid">
              <label className="field">
                <span>Send with</span>
                <select className="input" value={draft.channel} onChange={(event) => setDraft({ ...draft, channel: event.target.value === 'sms' ? 'sms' : 'whatsapp' })}>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="sms">SMS</option>
                </select>
              </label>
              <div className="field">
                <span>Their city (optional)</span>
                {draftCity ? (
                  <div className="city-picked">
                    <span>
                      {draftCity.name}, {draftCity.country}
                    </span>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => setDraft({ ...draft, cityId: '' })}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <input
                      className="input"
                      value={draftCityQuery}
                      onChange={(event) => setDraftCityQuery(event.target.value)}
                      placeholder="Search a city, e.g. Tokyo"
                      autoComplete="off"
                    />
                    {draftCityResults.length > 0 && (
                      <div className="city-options">
                        {draftCityResults.map((city) => (
                          <button
                            type="button"
                            key={city.id}
                            className="city-option"
                            onClick={() => {
                              setDraft({ ...draft, cityId: city.id })
                              setDraftCityQuery('')
                            }}
                          >
                            {city.name} <span>{city.country}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
            <label className="field">
              <span>Message</span>
              <textarea
                className="input textarea"
                rows={4}
                value={draft.message}
                onChange={(event) => setDraft({ ...draft, message: event.target.value })}
                placeholder="Write your message…"
              />
            </label>
            <div className="template-chips">
              <span className="templates-label">Start from a template:</span>
              {templates.map((template) => (
                <button type="button" key={template.id} className="chip" onClick={() => setDraft({ ...draft, message: template.text })}>
                  {template.text.length > 36 ? `${template.text.slice(0, 36)}…` : template.text}
                </button>
              ))}
            </div>
            <p className="field-hint">
              {'{name}'} becomes the first name, {'{year}'} the new year and {'{lastYear}'} the year that ends.
            </p>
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

        {contacts.length === 0 && !draft ? (
          <EmptyState icon={<Icon name="wishes" size={26} />} title="No contacts yet" text="Add someone and write them a message for midnight. It stays on this device.">
            <button type="button" className="btn" onClick={openNew}>
              <Icon name="plus" size={18} /> Add contact
            </button>
          </EmptyState>
        ) : (
          <>
            {!draft && (
              <button type="button" className="btn btn-ghost add-btn" onClick={openNew}>
                <Icon name="plus" size={18} /> Add contact
              </button>
            )}
            <ul className="list">
              {contacts.map((contact) => {
                const ready = contact.message.trim().length > 0 && digitsOnly(contact.phone).length >= 6
                const href = ready ? wishHref(contact.channel, contact.phone, fillMessage(contact.message, contact.name, year)) : undefined
                const city = contact.cityId ? findCity(contact.cityId) : undefined
                return (
                  <li className="list-item" key={contact.id}>
                    <div className="item-main">
                      <p className="item-title">{contact.name}</p>
                      <p className="item-sub">
                        {contact.phone} · {contact.channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
                      </p>
                      <p className="item-message">
                        {contact.message.trim() ? fillMessage(contact.message, contact.name, year) : 'No message yet. Edit this contact to write one.'}
                      </p>
                      {city && (
                        <p className="item-city">
                          <Icon name="location" size={14} /> {city.name}: their midnight is {formatLocalDateTime(zonedNewYearUtc(year, city.timeZone))} your time
                        </p>
                      )}
                    </div>
                    <div className="item-actions">
                      {href ? (
                        <a className="btn btn-send" href={href} target="_blank" rel="noopener noreferrer">
                          <Icon name="send" size={18} /> Open {contact.channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
                        </a>
                      ) : (
                        <span className="item-hint">Add a message and a valid number to send.</span>
                      )}
                      <button type="button" className="btn btn-sm btn-ghost" onClick={() => openEdit(contact)}>
                        Edit
                      </button>
                      <button type="button" className="btn-icon btn-icon-quiet" onClick={() => removeContact(contact.id)} aria-label={`Delete ${contact.name}`}>
                        <Icon name="trash" size={18} />
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>

      <section className="block">
        <SectionHead kicker="Around the world" title="When their midnight happens" text="Midnight in each city is calculated for the target year and shown in your local time." />
        {pinned.length > 0 && (
          <div className="city-list">
            {pinned.map((city) => (
              <CityMidnight key={city.id} city={city} year={year} now={clock.now} />
            ))}
          </div>
        )}
        <label className="field">
          <span>Find a city</span>
          <input className="input" value={cityQuery} onChange={(event) => setCityQuery(event.target.value)} placeholder="Type a city or country, e.g. Port-au-Prince" autoComplete="off" />
        </label>
        {cityQuery.trim() ? (
          cityResults.length > 0 ? (
            <div className="city-list">
              {cityResults.map((city) => (
                <CityMidnight key={city.id} city={city} year={year} now={clock.now} />
              ))}
            </div>
          ) : (
            <p className="field-hint">No city matches “{cityQuery.trim()}”. Try the nearest capital or a larger city.</p>
          )
        ) : (
          pinned.length === 0 && <p className="field-hint">Add a city to a contact above and it appears here automatically.</p>
        )}
      </section>

      <section className="block">
        <details className="panel details">
          <summary>
            <span>
              <Icon name="send" size={18} /> Edit message templates
            </span>
            <span className="details-count">{templates.length}</span>
          </summary>
          <div className="details-body">
            <p className="field-hint">These are the starters offered in the contact form. Keep {'{name}'}, {'{year}'} or {'{lastYear}'} where you want them filled in.</p>
            {templates.map((template) => (
              <div className="template-edit" key={template.id}>
                <textarea
                  className="input textarea"
                  rows={3}
                  value={template.text}
                  onChange={(event) => setTemplate(template.id, event.target.value)}
                  aria-label="Template text"
                />
                <button
                  type="button"
                  className="btn-icon btn-icon-quiet"
                  onClick={() => removeTemplate(template.id)}
                  aria-label="Delete template"
                  disabled={templates.length <= 1}
                >
                  <Icon name="trash" size={18} />
                </button>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm" onClick={addTemplate}>
              <Icon name="plus" size={16} /> Add template
            </button>
          </div>
        </details>
      </section>
    </div>
  )
}
