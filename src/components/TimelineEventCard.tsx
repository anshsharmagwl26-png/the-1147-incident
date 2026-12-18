import { X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { EvidenceId } from '../data/evidence'
import type { TimelineEvent } from '../types/timeline'
import {
  formatTimelineTime,
  getClampedCardPercent,
  getTimelinePercent,
  minutesToTimelineString,
  parseTimelineTime,
  TIMELINE_SPAN_MINUTES,
} from '../utils/timelineValidation'

type TimelineEventCardProps = {
  event: TimelineEvent
  chronologicalIndex: number | null
  isSelected: boolean
  isDropTarget: boolean
  outOfOrder: boolean
  trackRef: React.RefObject<HTMLDivElement | null>
  onSelect: () => void
  onMoveTime: (time: string) => void
  onAdjustMinutes: (delta: number) => void
  onUnplace: () => void
  onRemoveEvidence: (evidenceId: EvidenceId) => void
}

function TimelineEventCard({
  event,
  chronologicalIndex,
  isSelected,
  isDropTarget,
  outOfOrder,
  trackRef,
  onSelect,
  onMoveTime,
  onAdjustMinutes,
  onUnplace,
  onRemoveEvidence,
}: TimelineEventCardProps) {
  const dragRef = useRef<{
    pointerId: number
    startClientX: number
    startMinutes: number
    moved: boolean
  } | null>(null)
  const [dragging, setDragging] = useState(false)

  const truePercent = getTimelinePercent(event.time)
  const cardPercent = getClampedCardPercent(truePercent)
  const statusKey = event.status.toLowerCase()

  function handlePointerDown(pointerEvent: React.PointerEvent<HTMLElement>) {
    if (pointerEvent.button !== 0 && pointerEvent.pointerType === 'mouse') return
    if ((pointerEvent.target as HTMLElement).closest('button')) return

    const startMinutes = parseTimelineTime(event.time)
    if (startMinutes === undefined) return

    pointerEvent.preventDefault()
    pointerEvent.stopPropagation()
    pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId)

    dragRef.current = {
      pointerId: pointerEvent.pointerId,
      startClientX: pointerEvent.clientX,
      startMinutes,
      moved: false,
    }
    onSelect()
  }

  function handlePointerMove(pointerEvent: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== pointerEvent.pointerId) return
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return

    const deltaX = pointerEvent.clientX - drag.startClientX
    if (!drag.moved && Math.abs(deltaX) <= 4) return

    if (!drag.moved) {
      drag.moved = true
      setDragging(true)
    }

    const deltaMinutes = Math.round((deltaX / rect.width) * TIMELINE_SPAN_MINUTES)
    const nextTime = minutesToTimelineString(drag.startMinutes + deltaMinutes)
    if (nextTime !== event.time) {
      onMoveTime(nextTime)
    }
  }

  function handlePointerUp(pointerEvent: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== pointerEvent.pointerId) return
    if (pointerEvent.currentTarget.hasPointerCapture(pointerEvent.pointerId)) {
      pointerEvent.currentTarget.releasePointerCapture(pointerEvent.pointerId)
    }
    dragRef.current = null
    setDragging(false)
  }

  function handleKeyDown(keyEvent: React.KeyboardEvent<HTMLElement>) {
    if ((keyEvent.target as HTMLElement).closest('button')) return
    const step = keyEvent.shiftKey ? 5 : 1
    if (keyEvent.key === 'ArrowLeft') {
      keyEvent.preventDefault()
      onAdjustMinutes(-step)
    } else if (keyEvent.key === 'ArrowRight') {
      keyEvent.preventDefault()
      onAdjustMinutes(step)
    } else if (keyEvent.key === 'Delete' || keyEvent.key === 'Backspace') {
      keyEvent.preventDefault()
      onUnplace()
    } else if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
      keyEvent.preventDefault()
      onSelect()
    }
  }

  return (
    <article
      role="button"
      tabIndex={0}
      data-timeline-drop-id={event.id}
      aria-label={`${event.label}, placed at ${formatTimelineTime(event.time)}, status ${event.status}. Use Left and Right arrow keys to adjust time.`}
      aria-pressed={isSelected}
      className={`night-marker night-marker--${statusKey}${isSelected ? ' is-selected' : ''}${dragging ? ' is-dragging' : ''}${isDropTarget ? ' is-drop-target' : ''}${outOfOrder ? ' is-out-of-order' : ''}`}
      style={{ left: `${cardPercent}%` }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      onClick={(clickEvent) => {
        if ((clickEvent.target as HTMLElement).closest('button')) return
        onSelect()
      }}
    >
      <div className="night-marker-topline">
        <span className="night-marker-order">
          {chronologicalIndex !== null ? String(chronologicalIndex + 1).padStart(2, '0') : '--'}
        </span>
        <span className="night-marker-time">{formatTimelineTime(event.time)}</span>
        <span className={`night-marker-status night-marker-status--${statusKey}`}>
          {event.status === 'SUPPORTED'
            ? 'SUPPORTED'
            : event.status === 'CONTRADICTED'
              ? 'CONFLICT'
              : event.evidenceIds.length === 0
                ? 'NEEDS PROOF'
                : 'UNVERIFIED'}
        </span>
      </div>

      <strong className="night-marker-title">{event.label}</strong>

      <div className="night-marker-evidence" aria-label="Attached evidence">
        {event.evidenceIds.length === 0 ? (
          <span className="night-marker-drop-hint">Drop evidence here</span>
        ) : (
          event.evidenceIds.map((evidenceId) => (
            <button
              key={evidenceId}
              type="button"
              className="night-evidence-chip"
              title={`Remove ${evidenceId}`}
              aria-label={`Remove ${evidenceId} from ${event.label}`}
              onClick={(clickEvent) => {
                clickEvent.stopPropagation()
                onRemoveEvidence(evidenceId)
              }}
            >
              <span>{evidenceId}</span>
              <X size={10} aria-hidden="true" />
            </button>
          ))
        )}
      </div>
    </article>
  )
}

export default TimelineEventCard
