import { useMemo, useState } from 'react'
import { useApp } from '../lib/app'
import { buildIcs, downloadIcs, type IcsEvent } from '../lib/ics'
import { computeShopping } from '../lib/shopping'
import type { ChecklistItem, Guest, PartyState, ShoppingPrefs, TimelineItem } from '../types'
import { Icon } from '../components/Icon'
import { EmptyState, SectionHead } from '../components/ui'

const CHARADES = [
  'Fireworks',
  'Champagne pop',
  'Ball drop',
  'Confetti storm',
  'Auld Lang Syne',
  'Countdown from ten',
  'Midnight kiss',
  'Dance floor',
  'Sparkler',
  'Party hat',
  'Clock strikes twelve',
  'Toast speech',
  'Singing badly',
  'Karaoke',
  'Group hug',
  'Selfie at midnight',
  'Waking the neighbours',
  'Twelve grapes in one go',
  'Silly dance move',
  'The morning after',
  'Sparkling wine cork',
  'Resolutions',
]

const QUESTIONS = [
  'What was the best surprise of the year?',
  'Who made you laugh the most this year?',
  'What are you ready to leave behind?',
  'Which small habit made your year better?',
  'What do you want to remember from this year in ten years?',
  'What is one thing you want to try before next New Year’s Eve?',
  'Who would you love to call more often next year?',
  'What was the bravest thing you did this year?',
  'What do you hope stays exactly the same next year?',
  'What title would you give this year?',
  'What are you proud of that nobody noticed?',
  'What is your wish for the person on your left?',
]

const STATUS_LABEL: Record<Guest['status'], string> = { yes: 'Coming', maybe: 'Maybe', no: 'Cannot come' }
const NEXT_STATUS: Record<Guest['status'], Guest['status']> = { yes: 'maybe', maybe: 'no', no: 'yes' }

let counter = 0
function newId(prefix: string): string {
  counter += 1
  return `${prefix}-${Date.now().toString(36)}-${counter}`
}

type Game = 'charades' | 'questions' | 'toast'

export function Party({ onOpenSparkler }: { onOpenSparkler: () => void }) {
  const { state, update, clock, toast } = useApp()
  const party = state.party
  const [guestName, setGuestName] = useState('')
  const [checkText, setCheckText] = useState('')
  const [game, setGame] = useState<Game>('charades')
  const [charade, setCharade] = useState(0)
  const [question, setQuestion] = useState(0)
  const [toastFor, setToastFor] = useState('')
  const [toastAbout, setToastAbout] = useState('')
  const [toastWish, setToastWish] = useState('')

  const setParty = (patch: Partial<PartyState>) => update((prev) => ({ ...prev, party: { ...prev.party, ...patch } }))
  const setShopping = (patch: Partial<ShoppingPrefs>) => setParty({ shopping: { ...party.shopping, ...patch } })

  const plan = useMemo(
    () => computeShopping(party.shopping.guests, party.shopping.drinksPerGuest, party.shopping.nonAlcPercent),
    [party.shopping],
  )

  const nextYear = clock.targetYear
  const currentYear = nextYear - 1

  /* ---------- timeline ---------- */
  const updateTime = (id: string, field: 'time' | 'title', value: string) => {
    setParty({ timeline: party.timeline.map((item) => (item.id === id ? { ...item, [field]: value } : item)) })
  }
  const addMoment = () => setParty({ timeline: [...party.timeline, { id: newId('tl'), time: '22:00', title: '' }] })
  const removeMoment = (id: string) => setParty({ timeline: party.timeline.filter((item) => item.id !== id) })

  const addPlanToCalendar = () => {
    const events: IcsEvent[] = party.timeline
      .filter((item) => item.title.trim())
      .map((item) => {
        const [rawHour, rawMinute] = item.time.split(':').map(Number)
        const hour = Number.isFinite(rawHour) ? rawHour : 20
        const minute = Number.isFinite(rawMinute) ? rawMinute : 0
        // Times before noon are after midnight (1 January); the rest are on 31 December.
        const start = hour < 12 ? new Date(nextYear, 0, 1, hour, minute) : new Date(currentYear, 11, 31, hour, minute)
        return {
          uid: `plan-${item.id}-${nextYear}`,
          title: item.title.trim(),
          description: 'Planned with Midnight Companion.',
          start,
          durationMinutes: 30,
          alarmMinutesBefore: 10,
        }
      })
    if (events.length === 0) {
      toast('Give at least one moment a title first.')
      return
    }
    downloadIcs(`new-years-eve-plan-${nextYear}.ics`, buildIcs(events))
    toast(`Calendar file ready with ${events.length} moment${events.length === 1 ? '' : 's'}`)
  }

  /* ---------- guests ---------- */
  const addGuest = () => {
    const name = guestName.trim()
    if (!name) return
    setParty({ guests: [...party.guests, { id: newId('g'), name, status: 'yes' }] })
    setGuestName('')
  }
  const cycleGuest = (id: string) => setParty({ guests: party.guests.map((g) => (g.id === id ? { ...g, status: NEXT_STATUS[g.status] } : g)) })
  const removeGuest = (id: string) => setParty({ guests: party.guests.filter((g) => g.id !== id) })
  const coming = party.guests.filter((g) => g.status === 'yes').length
  const maybe = party.guests.filter((g) => g.status === 'maybe').length

  /* ---------- checklist ---------- */
  const addCheck = () => {
    const text = checkText.trim()
    if (!text) return
    setParty({ checklist: [...party.checklist, { id: newId('cl'), text, done: false }] })
    setCheckText('')
  }
  const toggleCheck = (id: string) => setParty({ checklist: party.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)) })
  const removeCheck = (id: string) => setParty({ checklist: party.checklist.filter((c) => c.id !== id) })
  const doneCount = party.checklist.filter((c) => c.done).length

  /* ---------- toast ---------- */
  const toastText = `To ${toastFor.trim() || 'everyone here'}: ${toastAbout.trim() || 'thank you for being part of my year'}${toastWish.trim() ? `. ${toastWish.trim().replace(/[.!]+$/, '')}` : ''}. Here's to ${nextYear}!`
  const copyToast = async () => {
    try {
      await navigator.clipboard.writeText(toastText)
      toast('Toast copied')
    } catch {
      toast('Copy is blocked here. Read it out loud instead.')
    }
  }

  return (
    <div className="tab party-tab">
      <header className="tab-head">
        <p className="eyebrow">Party</p>
        <h1 className="tab-title">Run the night, not the other way round</h1>
        <p className="tab-lede">A plan, the people, the shopping and a few games. Everything works offline, even if the Wi-Fi does not.</p>
      </header>

      <section className="block">
        <SectionHead kicker="Timeline" title="The shape of the night">
          <button type="button" className="btn btn-ghost btn-sm" onClick={addPlanToCalendar}>
            <Icon name="calendar" size={16} /> Add to calendar (.ics)
          </button>
        </SectionHead>
        <ul className="timeline">
          {party.timeline.map((item: TimelineItem) => (
            <li className="timeline-row" key={item.id}>
              <input className="input time-input" type="time" value={item.time} onChange={(event) => updateTime(item.id, 'time', event.target.value)} aria-label="Time" />
              <input className="input title-input" value={item.title} onChange={(event) => updateTime(item.id, 'title', event.target.value)} placeholder="What happens at this time?" aria-label="Moment" />
              <button type="button" className="btn-icon btn-icon-quiet" onClick={() => removeMoment(item.id)} aria-label="Delete moment">
                <Icon name="trash" size={18} />
              </button>
            </li>
          ))}
        </ul>
        {party.timeline.length === 0 && <p className="field-hint">No moments yet. Add the first one, like dinner or the toast.</p>}
        <button type="button" className="btn btn-ghost add-btn" onClick={addMoment}>
          <Icon name="plus" size={18} /> Add a moment
        </button>
        <p className="field-hint">Times before noon are read as 1 January, after midnight. The calendar file reminds you 10 minutes before each moment.</p>
      </section>

      <section className="block">
        <SectionHead kicker="Guest list" title={party.guests.length ? `${coming} coming${maybe ? ` · ${maybe} maybe` : ''}` : 'Who is coming'} />
        <form
          className="inline-form"
          onSubmit={(event) => {
            event.preventDefault()
            addGuest()
          }}
        >
          <input className="input" value={guestName} onChange={(event) => setGuestName(event.target.value)} placeholder="Guest name" aria-label="Guest name" autoComplete="off" />
          <button type="submit" className="btn btn-ghost" disabled={!guestName.trim()}>
            <Icon name="plus" size={18} /> Add guest
          </button>
        </form>
        {party.guests.length === 0 ? (
          <EmptyState title="No guests yet" text="Add the people you invited and tap their name to mark them as coming, maybe or cannot come." />
        ) : (
          <ul className="chip-list">
            {party.guests.map((guest) => (
              <li key={guest.id} className={`guest-chip guest-chip--${guest.status}`}>
                <button type="button" className="guest-toggle" onClick={() => cycleGuest(guest.id)} aria-label={`${guest.name}: ${STATUS_LABEL[guest.status]}. Tap to change.`}>
                  <span className="guest-name">{guest.name}</span>
                  <span className="guest-status">{STATUS_LABEL[guest.status]}</span>
                </button>
                <button type="button" className="guest-remove" onClick={() => removeGuest(guest.id)} aria-label={`Remove ${guest.name}`}>
                  <Icon name="close" size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="field-hint">Tap a guest to change their answer. The shopping calculator below follows the guest count you type in.</p>
      </section>

      <section className="block">
        <SectionHead kicker="Checklist" title={party.checklist.length ? `${doneCount} of ${party.checklist.length} done` : 'Things to do'} />
        {party.checklist.length > 0 && (
          <ul className="checklist">
            {party.checklist.map((item: ChecklistItem) => (
              <li key={item.id} className={`check-row ${item.done ? 'is-done' : ''}`}>
                <label className="check-label">
                  <input type="checkbox" className="check-box" checked={item.done} onChange={() => toggleCheck(item.id)} />
                  <span>{item.text}</span>
                </label>
                <button type="button" className="btn-icon btn-icon-quiet" onClick={() => removeCheck(item.id)} aria-label={`Delete ${item.text}`}>
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="inline-form"
          onSubmit={(event) => {
            event.preventDefault()
            addCheck()
          }}
        >
          <input className="input" value={checkText} onChange={(event) => setCheckText(event.target.value)} placeholder="Add a to-do, e.g. buy ice" aria-label="New checklist item" autoComplete="off" />
          <button type="submit" className="btn btn-ghost" disabled={!checkText.trim()}>
            <Icon name="plus" size={18} /> Add
          </button>
        </form>
      </section>

      <section className="block">
        <SectionHead kicker="Shopping" title="Drinks and ice" text="Real numbers from your guest count. Change any field and the list updates." />
        <div className="panel">
          <div className="calc-inputs">
            <label className="field">
              <span>Guests</span>
              <input className="input" type="number" min={0} max={500} inputMode="numeric" value={party.shopping.guests} onChange={(event) => setShopping({ guests: Math.max(0, Math.min(500, Math.round(Number(event.target.value) || 0))) })} />
            </label>
            <label className="field">
              <span>Drinks per guest</span>
              <input className="input" type="number" min={0} max={20} step={0.5} inputMode="decimal" value={party.shopping.drinksPerGuest} onChange={(event) => setShopping({ drinksPerGuest: Math.max(0, Math.min(20, Number(event.target.value) || 0)) })} />
            </label>
            <label className="field">
              <span>Non-alcoholic share: {party.shopping.nonAlcPercent}%</span>
              <input className="range" type="range" min={0} max={100} step={5} value={party.shopping.nonAlcPercent} onChange={(event) => setShopping({ nonAlcPercent: Number(event.target.value) })} />
            </label>
          </div>
          <div className="calc-figures" aria-live="polite">
            <div className="stat">
              <span className="stat-num">{plan.totalDrinks}</span>
              <span className="stat-label">drinks in total</span>
            </div>
            <div className="stat">
              <span className="stat-num">{plan.alcoholic}</span>
              <span className="stat-label">with alcohol</span>
            </div>
            <div className="stat">
              <span className="stat-num">{plan.nonAlcoholic}</span>
              <span className="stat-label">without alcohol</span>
            </div>
          </div>
          {plan.lines.length === 0 ? (
            <p className="field-hint">Add guests and drinks per guest to see your shopping list.</p>
          ) : (
            <ul className="calc-list">
              {plan.lines.map((line) => (
                <li key={line.id} className="calc-line">
                  <span className="calc-qty">
                    {line.qty} <small>{line.unit}</small>
                  </span>
                  <span className="calc-info">
                    <span className="calc-label">{line.label}</span>
                    <span className="calc-note">{line.note}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="block">
        <SectionHead kicker="Games" title="Offline party games" />
        <div className="game-tabs" role="tablist" aria-label="Party games">
          {(
            [
              ['charades', 'Charades'],
              ['questions', 'Questions'],
              ['toast', 'Toast builder'],
            ] as [Game, string][]
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={game === id} className={`game-tab ${game === id ? 'is-active' : ''}`} onClick={() => setGame(id)}>
              {label}
            </button>
          ))}
        </div>

        {game === 'charades' && (
          <div className="game-panel">
            <p className="game-hint">One person acts it out without words. Everyone else guesses. Phone up, timer on your watch.</p>
            <p className="game-word" aria-live="polite">
              {CHARADES[charade % CHARADES.length]}
            </p>
            <div className="game-actions">
              <button type="button" className="btn" onClick={() => setCharade((value) => value + 1)}>
                <Icon name="play" size={18} /> Next word
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setCharade(Math.floor(Math.random() * CHARADES.length))}>
                <Icon name="refresh" size={18} /> Surprise me
              </button>
            </div>
            <p className="field-hint">
              Word {(charade % CHARADES.length) + 1} of {CHARADES.length}
            </p>
          </div>
        )}

        {game === 'questions' && (
          <div className="game-panel">
            <p className="game-hint">Go round the circle. Answer honestly, or pass and let the next person go first.</p>
            <p className="game-question" aria-live="polite">
              {QUESTIONS[question % QUESTIONS.length]}
            </p>
            <div className="game-actions">
              <button type="button" className="btn" onClick={() => setQuestion((value) => value + 1)}>
                <Icon name="play" size={18} /> Next question
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setQuestion(Math.floor(Math.random() * QUESTIONS.length))}>
                <Icon name="refresh" size={18} /> Surprise me
              </button>
            </div>
            <p className="field-hint">
              Question {(question % QUESTIONS.length) + 1} of {QUESTIONS.length}
            </p>
          </div>
        )}

        {game === 'toast' && (
          <div className="game-panel">
            <p className="game-hint">Fill three blanks and get a toast you can raise at midnight.</p>
            <div className="form-grid">
              <label className="field">
                <span>Who is the toast for?</span>
                <input className="input" value={toastFor} onChange={(event) => setToastFor(event.target.value)} placeholder="e.g. everyone in this room" autoComplete="off" />
              </label>
              <label className="field">
                <span>One thing you love about them</span>
                <input className="input" value={toastAbout} onChange={(event) => setToastAbout(event.target.value)} placeholder="e.g. you always show up" autoComplete="off" />
              </label>
            </div>
            <label className="field">
              <span>Your wish for the year ahead</span>
              <input className="input" value={toastWish} onChange={(event) => setToastWish(event.target.value)} placeholder={`e.g. may ${nextYear} be your loudest, boldest year`} autoComplete="off" />
            </label>
            <blockquote className="toast-text" aria-live="polite">
              {toastText}
            </blockquote>
            <div className="game-actions">
              <button type="button" className="btn btn-ghost" onClick={() => void copyToast()}>
                <Icon name="download" size={18} /> Copy toast
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="block">
        <SectionHead kicker="Sparkler mode" title="Draw with light" text="A full-screen sparkler: drag your finger across the sky and watch the trails glow and fall." />
        <button type="button" className="btn btn-sparkler" onClick={onOpenSparkler}>
          <Icon name="sparkler" size={20} /> Open Sparkler mode
        </button>
      </section>
    </div>
  )
}
