import { useApp } from '../lib/app'

// One short wish prompt per chime (the Spanish tradition: twelve grapes, twelve wishes).
const PROMPTS = [
  'Grape one: a wish for your health.',
  'Grape two: a wish for the people you love.',
  'Grape three: a wish for your home.',
  'Grape four: a wish for your work or studies.',
  'Grape five: a wish for more laughter.',
  'Grape six: a wish for a place you want to see.',
  'Grape seven: a wish for something you want to learn.',
  'Grape eight: a wish for peace of mind.',
  'Grape nine: a wish for a friendship.',
  'Grape ten: a wish for courage.',
  'Grape eleven: a wish for rest.',
  'Grape twelve: a wish for the whole new year.',
]

/** 12 Grapes: twelve chimes, one grape and one wish each, before the music starts. */
export function GrapesOverlay() {
  const { grapes, eatGrape, skipGrapes, clock } = useApp()
  if (!grapes.active) return null
  const position = grapes.index + 1

  return (
    <div className="grapes" role="dialog" aria-modal="true" aria-label="12 Grapes">
      <p className="eyebrow">12 Grapes · {clock.targetYear}</p>
      <h2 className="grapes-title">
        Grape {position} of {grapes.total}
      </h2>
      <p className="grapes-prompt">{PROMPTS[grapes.index % PROMPTS.length]}</p>
      <div className="grapes-dots" aria-hidden="true">
        {Array.from({ length: grapes.total }, (_, i) => (
          <i key={i} className={i < grapes.index ? 'is-eaten' : i === grapes.index ? 'is-next' : ''} />
        ))}
      </div>
      <button type="button" className="btn btn-grape" onClick={eatGrape}>
        Eat grape {position} · chime
      </button>
      <p className="grapes-hint">One grape and one wish per chime, twelve in all. The music starts right after.</p>
      <button type="button" className="btn-link" onClick={skipGrapes}>
        Skip the grapes
      </button>
    </div>
  )
}
