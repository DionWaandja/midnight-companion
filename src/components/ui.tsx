import type { ReactNode } from 'react'

interface SwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  id?: string
}

export function Switch({ checked, onChange, label, id }: SwitchProps) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`switch ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="switch-thumb" />
    </button>
  )
}

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  text: string
  children?: ReactNode
}

export function EmptyState({ icon, title, text, children }: EmptyStateProps) {
  return (
    <div className="empty">
      {icon && <div className="empty-icon">{icon}</div>}
      <p className="empty-title">{title}</p>
      <p className="empty-text">{text}</p>
      {children}
    </div>
  )
}

interface SectionHeadProps {
  kicker?: string
  title: string
  text?: string
  children?: ReactNode
}

export function SectionHead({ kicker, title, text, children }: SectionHeadProps) {
  return (
    <div className="section-head">
      <div>
        {kicker && <p className="eyebrow">{kicker}</p>}
        <h2 className="section-title">{title}</h2>
        {text && <p className="section-text">{text}</p>}
      </div>
      {children && <div className="section-actions">{children}</div>}
    </div>
  )
}
