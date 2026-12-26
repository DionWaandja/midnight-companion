import { useRef, useState } from 'react'
import { useApp } from '../lib/app'
import { downloadBackup } from '../lib/storage'
import { downloadPoster } from '../lib/poster'
import { formatLocalDateTime, nextCapsuleUnlock } from '../lib/time'
import { Icon } from '../components/Icon'
import { SectionHead } from '../components/ui'

let counter = 0
function newId(prefix: string): string {
  counter += 1
  return `${prefix}-${Date.now().toString(36)}-${counter}`
}

export function Reflect() {
  const { state, update, clock, toast, importBackup, eraseAll } = useApp()
  const reflect = state.reflect
  const nextYear = clock.targetYear
  const currentYear = nextYear - 1
  const [resolution, setResolution] = useState('')
  const [wish, setWish] = useState('')
  const [letter, setLetter] = useState('')
  const [selectedStar, setSelectedStar] = useState<string | null>(null)
  const [posterBusy, setPosterBusy] = useState(false)
  const importRef = useRef<HTMLInputElement | null>(null)

  const setReflect = (patch: Partial<typeof reflect>) => update((prev) => ({ ...prev, reflect: { ...prev.reflect, ...patch } }))

  const addResolution = () => {
    const text = resolution.trim()
    if (!text) return
    setReflect({ resolutions: [...reflect.resolutions, { id: newId('r'), text }] })
    setResolution('')
  }
  const setResolutionText = (id: string, text: string) => setReflect({ resolutions: reflect.resolutions.map((item) => (item.id === id ? { ...item, text } : item)) })
  const removeResolution = (id: string) => setReflect({ resolutions: reflect.resolutions.filter((item) => item.id !== id) })

  const releaseWish = () => {
    const text = wish.trim()
    if (!text) return
    setReflect({ stars: [...reflect.stars, { id: newId('s'), text, x: 6 + Math.random() * 84, y: 12 + Math.random() * 66, createdAt: Date.now() }] })
    setWish('')
    toast('Wish released into the sky')
  }
  const removeStar = (id: string) => {
    setReflect({ stars: reflect.stars.filter((star) => star.id !== id) })
    setSelectedStar(null)
  }

  const sealCapsule = () => {
    const text = letter.trim()
    if (!text) {
      toast('Write your letter first.')
      return
    }
    setReflect({ capsule: { text, sealedAt: Date.now(), unlocksAt: nextCapsuleUnlock(Date.now()) } })
    setLetter('')
    toast('Time capsule sealed')
  }

  const savePoster = async () => {
    setPosterBusy(true)
    try {
      await downloadPoster(state)
      toast('Resolutions image saved as PNG')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save the image on this device.')
    } finally {
      setPosterBusy(false)
    }
  }

  const exportBackup = () => {
    downloadBackup(state)
    toast('Backup file saved')
  }

  const onImportFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const text = await file.text()
      importBackup(text)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'That file could not be read.')
    }
  }

  const eraseEverything = () => {
    if (!window.confirm('Erase everything? Your contacts, wishes, party plan, reflections and capsule will be deleted from this device.')) return
    eraseAll()
    toast('Everything erased from this device')
  }

  const star = reflect.stars.find((item) => item.id === selectedStar)
  const capsule = reflect.capsule
  const capsuleOpen = capsule !== null && clock.now >= capsule.unlocksAt
  const capsuleDays = capsule ? Math.max(0, Math.ceil((capsule.unlocksAt - clock.now) / 86_400_000)) : 0
  const resolutionCount = reflect.resolutions.filter((item) => item.text.trim()).length

  return (
    <div className="tab reflect-tab">
      <header className="tab-head">
        <p className="eyebrow">Reflect</p>
        <h1 className="tab-title">Look back, then look up</h1>
        <p className="tab-lede">A few honest questions, your resolutions, a wish in the sky and a letter for next December. All of it stays on this device.</p>
      </header>

      <section className="block">
        <SectionHead kicker="Your name" title="How should midnight greet you?" />
        <label className="field">
          <span>First name</span>
          <input className="input" value={state.name} onChange={(event) => update((prev) => ({ ...prev, name: event.target.value }))} placeholder="e.g. Dion" autoComplete="given-name" maxLength={40} />
        </label>
      </section>

      <section className="block">
        <SectionHead kicker="Year in review" title={`A few questions about ${currentYear}`} text="Short answers are fine. Nothing is shared anywhere." />
        <div className="prompts">
          <label className="field">
            <span>What are you most proud of?</span>
            <textarea className="input textarea" rows={3} value={reflect.proud} onChange={(event) => setReflect({ proud: event.target.value })} placeholder="A win, big or small…" />
          </label>
          <label className="field">
            <span>What was hard, and how did you get through it?</span>
            <textarea className="input textarea" rows={3} value={reflect.hard} onChange={(event) => setReflect({ hard: event.target.value })} placeholder="A challenge and what helped…" />
          </label>
          <label className="field">
            <span>Who or what are you grateful for?</span>
            <textarea className="input textarea" rows={3} value={reflect.grateful} onChange={(event) => setReflect({ grateful: event.target.value })} placeholder="People, moments, tiny joys…" />
          </label>
          <label className="field">
            <span>One word for {nextYear}</span>
            <input className="input" value={reflect.word} onChange={(event) => setReflect({ word: event.target.value })} placeholder="e.g. steady, brave, open" maxLength={24} />
          </label>
        </div>
      </section>

      <section className="block">
        <SectionHead kicker="Resolutions" title={`In ${nextYear}, I will…`} text="Small and specific beats big and vague. Add as many as you like." />
        {reflect.resolutions.length > 0 && (
          <ul className="resolution-list">
            {reflect.resolutions.map((item, index) => (
              <li key={item.id} className="resolution-row">
                <span className="resolution-num">{String(index + 1).padStart(2, '0')}</span>
                <input className="input" value={item.text} onChange={(event) => setResolutionText(item.id, event.target.value)} aria-label={`Resolution ${index + 1}`} />
                <button type="button" className="btn-icon btn-icon-quiet" onClick={() => removeResolution(item.id)} aria-label={`Delete resolution ${index + 1}`}>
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
            addResolution()
          }}
        >
          <input className="input" value={resolution} onChange={(event) => setResolution(event.target.value)} placeholder="e.g. Call one friend every Sunday" aria-label="New resolution" autoComplete="off" />
          <button type="submit" className="btn btn-ghost" disabled={!resolution.trim()}>
            <Icon name="plus" size={18} /> Add
          </button>
        </form>
        <div className="panel poster-panel">
          <div>
            <p className="panel-title">Share your resolutions</p>
            <p className="panel-text">A 1080 × 1350 image drawn on this device, ready for stories or a chat. {resolutionCount > 0 ? `${resolutionCount} resolution${resolutionCount === 1 ? '' : 's'} included.` : 'Add a resolution and it appears on the image.'}</p>
          </div>
          <button type="button" className="btn" onClick={() => void savePoster()} disabled={posterBusy}>
            <Icon name="download" size={18} /> {posterBusy ? 'Drawing…' : 'Download PNG'}
          </button>
        </div>
      </section>

      <section className="block">
        <SectionHead kicker="Wish stars" title="Release a wish into the sky" text="Your stars wait in the night sky and light up together at midnight." />
        <div className="stars-sky" aria-hidden={reflect.stars.length === 0}>
          {reflect.stars.length === 0 ? (
            <p className="stars-empty">The sky is empty. Release the first wish below.</p>
          ) : (
            reflect.stars.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`wish-star ${selectedStar === item.id ? 'is-selected' : ''}`}
                style={{ left: `${item.x}%`, top: `${item.y}%` }}
                onClick={() => setSelectedStar(selectedStar === item.id ? null : item.id)}
                aria-label={`Wish: ${item.text}`}
              >
                <Icon name="star" size={18} />
              </button>
            ))
          )}
        </div>
        {star && (
          <div className="star-quote" role="status">
            <p>“{star.text}”</p>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => removeStar(star.id)}>
              <Icon name="trash" size={16} /> Remove this wish
            </button>
          </div>
        )}
        <form
          className="inline-form"
          onSubmit={(event) => {
            event.preventDefault()
            releaseWish()
          }}
        >
          <input className="input" value={wish} onChange={(event) => setWish(event.target.value)} placeholder="I wish…" aria-label="Your wish" autoComplete="off" maxLength={120} />
          <button type="submit" className="btn" disabled={!wish.trim()}>
            <Icon name="star" size={18} /> Release
          </button>
        </form>
        {reflect.stars.length > 0 && <p className="field-hint">Tap a star to read its wish. {reflect.stars.length} in the sky.</p>}
      </section>

      <section className="block">
        <SectionHead kicker="Time capsule" title="A letter for your future self" />
        {!capsule ? (
          <div className="panel">
            <p className="panel-text">Write to the person you will be on 31 December. The letter is sealed on this device and opens on 31 December at 00:00, local time.</p>
            <label className="field">
              <span>Dear future me…</span>
              <textarea className="input textarea" rows={5} value={letter} onChange={(event) => setLetter(event.target.value)} placeholder="What do you want to remember, hope for or tell yourself?" />
            </label>
            <div className="form-actions">
              <button type="button" className="btn" onClick={sealCapsule} disabled={!letter.trim()}>
                <Icon name="sparkler" size={18} /> Seal until 31 December
              </button>
            </div>
            <p className="field-hint">Unlocks {formatLocalDateTime(nextCapsuleUnlock(clock.now))}.</p>
          </div>
        ) : capsuleOpen ? (
          <div className="panel capsule-open">
            <p className="eyebrow">Sealed {formatLocalDateTime(capsule.sealedAt)} · opened today</p>
            <blockquote className="capsule-letter">{capsule.text}</blockquote>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                if (window.confirm('Start a new capsule? The opened letter will be removed from this device.')) setReflect({ capsule: null })
              }}
            >
              Start a new capsule
            </button>
          </div>
        ) : (
          <div className="panel capsule-sealed">
            <p className="capsule-lock">
              <Icon name="star" size={20} /> Sealed
            </p>
            <p className="panel-text">
              Sealed {formatLocalDateTime(capsule.sealedAt)}. Opens {formatLocalDateTime(capsule.unlocksAt)} · in {capsuleDays} day{capsuleDays === 1 ? '' : 's'}.
            </p>
            <p className="field-hint">Your letter is hidden until it unlocks. It never leaves this device.</p>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                if (window.confirm('Delete the sealed capsule? The letter will be lost.')) setReflect({ capsule: null })
              }}
            >
              <Icon name="trash" size={16} /> Delete capsule
            </button>
          </div>
        )}
      </section>

      <section className="block">
        <SectionHead kicker="Your data" title="Backup and restore" text="Everything lives on this device. Export a backup before you clear your browser, or to move to a new phone." />
        <div className="action-grid">
          <button type="button" className="btn btn-ghost" onClick={exportBackup}>
            <Icon name="download" size={18} /> Export backup (JSON)
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => importRef.current?.click()}>
            <Icon name="upload" size={18} /> Import backup
          </button>
          <button type="button" className="btn btn-danger" onClick={eraseEverything}>
            <Icon name="trash" size={18} /> Erase everything
          </button>
        </div>
        <input
          ref={importRef}
          type="file"
          accept="application/json,.json"
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0]
            void onImportFile(file)
            event.target.value = ''
          }}
        />
      </section>
    </div>
  )
}
