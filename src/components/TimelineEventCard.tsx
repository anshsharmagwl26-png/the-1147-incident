import { ArrowDown, ArrowUp, Check, Trash2 } from 'lucide-react'
import { EVIDENCE, type EvidenceId } from '../data/evidence'
import { TIMELINE_ACTIONS, TIMELINE_ACTORS } from '../data/timelineOptions'
import type { TimelineEvent } from '../types/timeline'
import { formatTimelineTime } from '../utils/timelineValidation'

type TimelineEventCardProps = {
  event: TimelineEvent
  position: number
  totalEvents: number
  discoveredEvidence: EvidenceId[]
  outOfOrder: boolean
  onUpdate: (changes: Partial<Pick<TimelineEvent, 'actor' | 'action' | 'time'>>) => void
  onToggleEvidence: (id: EvidenceId) => void
  onValidate: () => void
  onMove: (direction: -1 | 1) => void
  onDelete: () => void
}

function TimelineEventCard({
  event,
  position,
  totalEvents,
  discoveredEvidence,
  outOfOrder,
  onUpdate,
  onToggleEvidence,
  onValidate,
  onMove,
  onDelete,
}: TimelineEventCardProps) {
  const availableEvidence = EVIDENCE.filter((item) => discoveredEvidence.includes(item.id))
  const statusClass = event.status.toLowerCase()

  return (
    <article className={`timeline-event-card${outOfOrder ? ' timeline-event-card--out-of-order' : ''}`}>
      <header className="timeline-card-header">
        <div className="timeline-card-index">
          <span className="timeline-node" />
          <span>EVENT {String(position).padStart(2, '0')}</span>
          <span className="timeline-card-time">{formatTimelineTime(event.time)}</span>
        </div>
        <div className="timeline-card-actions">
          <span className={`timeline-status timeline-status--${statusClass}`}>{event.status}</span>
          <button type="button" className="timeline-icon-button" aria-label={`Move event ${position} earlier`} disabled={position === 1} onClick={() => onMove(-1)}>
            <ArrowUp size={15} aria-hidden="true" />
          </button>
          <button type="button" className="timeline-icon-button" aria-label={`Move event ${position} later`} disabled={position === totalEvents} onClick={() => onMove(1)}>
            <ArrowDown size={15} aria-hidden="true" />
          </button>
          <button type="button" className="timeline-icon-button timeline-icon-button--delete" aria-label={`Delete event ${position}`} onClick={onDelete}>
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="timeline-fields">
        <label className="timeline-field">
          <span>ACTOR</span>
          <select value={event.actor} onChange={(change) => onUpdate({ actor: change.target.value as TimelineEvent['actor'] })}>
            <option value="">SELECT PERSON</option>
            {TIMELINE_ACTORS.map((actor) => <option key={actor} value={actor}>{actor}</option>)}
          </select>
        </label>
        <label className="timeline-field timeline-field--action">
          <span>ACTION</span>
          <select value={event.action} onChange={(change) => onUpdate({ action: change.target.value as TimelineEvent['action'] })}>
            <option value="">SELECT ACTION</option>
            {TIMELINE_ACTIONS.map((action) => <option key={action} value={action}>{action}</option>)}
          </select>
        </label>
        <label className="timeline-field timeline-field--time">
          <span>TIME</span>
          <input type="time" step="60" value={event.time} onChange={(change) => onUpdate({ time: change.target.value })} aria-label={`Time for event ${position}`} />
        </label>
      </div>

      <fieldset className="timeline-evidence-fieldset">
        <legend>SUPPORTING EVIDENCE <small>SELECT ALL THAT APPLY</small></legend>
        {availableEvidence.length === 0 ? (
          <p className="timeline-no-evidence">No evidence is available in the investigation file.</p>
        ) : (
          <div className="timeline-evidence-choices">
            {availableEvidence.map((item) => (
              <label className={`timeline-evidence-choice${event.evidenceIds.includes(item.id) ? ' is-selected' : ''}`} key={item.id}>
                <input
                  type="checkbox"
                  checked={event.evidenceIds.includes(item.id)}
                  onChange={() => onToggleEvidence(item.id)}
                />
                <span className="timeline-evidence-choice-id">{item.id}</span>
                <span>{item.title}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <footer className="timeline-card-footer">
        <p className={`timeline-feedback${event.status === 'CONTRADICTED' ? ' timeline-feedback--contradicted' : ''}`} aria-live="polite">
          {event.feedback || 'Build a claim from the records, then validate it.'}
        </p>
        <button type="button" className="timeline-validate-button" onClick={onValidate}>
          <Check size={14} aria-hidden="true" />
          VALIDATE EVENT
        </button>
      </footer>
    </article>
  )
}

export default TimelineEventCard
