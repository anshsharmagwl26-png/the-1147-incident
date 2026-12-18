import { ArrowLeft, BookOpen, Check, GripVertical, Minus, Plus, RotateCcw, Send, Undo2, ArrowUpRight } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { EVIDENCE, EVIDENCE_BY_ID, type EvidenceId } from '../data/evidence'
import { TIMELINE_HINTS } from '../data/timelineAnswerKey'
import { TIMELINE_ACTORS, UNRESOLVED_MOMENTS } from '../data/timelineOptions'
import { useInvestigationStore } from '../stores/investigationStore'
import {
  formatTimelineTime,
  getClampedCardPercent,
  getTimelinePercent,
  minutesToTimelineString,
  parseTimelineTime,
  TIMELINE_SPAN_MINUTES,
  TIMELINE_START_MINUTES,
} from '../utils/timelineValidation'
import EvidenceCollection from './EvidenceCollection'
import EvidenceInspection from './EvidenceInspection'
import TimelineEventCard from './TimelineEventCard'

type TimelineBoardProps = {
  onReturn: () => void
  onOpenAccusation: () => void
}

type MomentDragState = {
  momentId: string
  label: string
  pointerId: number
  startX: number
  startY: number
  clientX: number
  clientY: number
  moved: boolean
  previewTime: string | null
}

type EvidenceDragState = {
  evidenceId: EvidenceId
  pointerId: number
  startX: number
  startY: number
  clientX: number
  clientY: number
  moved: boolean
  targetEventId: string | null
}

const RULER_TICKS = [
  { offset: 0, label: '9:00 PM', major: true },
  { offset: 15, label: '', major: false },
  { offset: 30, label: '9:30', major: false },
  { offset: 45, label: '', major: false },
  { offset: 60, label: '10:00 PM', major: true },
  { offset: 75, label: '', major: false },
  { offset: 90, label: '10:30', major: false },
  { offset: 105, label: '', major: false },
  { offset: 120, label: '11:00 PM', major: true },
  { offset: 135, label: '', major: false },
  { offset: 150, label: '11:30', major: false },
  { offset: 165, label: '', major: false },
  { offset: 180, label: '12:00 AM', major: true },
] as const

const INCIDENT_OFFSET_PERCENT = ((23 * 60 + 47 - TIMELINE_START_MINUTES) / TIMELINE_SPAN_MINUTES) * 100
const RULER_ANCHOR_Y = 88
const LANE_HEIGHT = 80

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function findTimelineDropId(clientX: number, clientY: number): string | null {
  const elements = document.elementsFromPoint(clientX, clientY)
  for (const element of elements) {
    const dropElement = element.closest<HTMLElement>('[data-timeline-drop-id]')
    const dropId = dropElement?.dataset.timelineDropId
    if (dropId) return dropId
  }
  return null
}

function TimelineBoard({ onReturn, onOpenAccusation }: TimelineBoardProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const suppressClickRef = useRef(false)
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0)
  const [collectionOpen, setCollectionOpen] = useState(false)
  const [reviewingEvidenceId, setReviewingEvidenceId] = useState<EvidenceId | null>(null)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [armedMomentId, setArmedMomentId] = useState<string | null>(null)
  const [momentDrag, setMomentDrag] = useState<MomentDragState | null>(null)
  const [evidenceDrag, setEvidenceDrag] = useState<EvidenceDragState | null>(null)

  const discoveredEvidence = useInvestigationStore((state) => state.discoveredEvidence)
  const timelineEvents = useInvestigationStore((state) => state.timelineEvents)
  const timelineSubmission = useInvestigationStore((state) => state.timelineSubmission)
  const timelineUnlocked = useInvestigationStore((state) => state.timelineUnlocked)
  const placeTimelineEvent = useInvestigationStore((state) => state.placeTimelineEvent)
  const setTimelineEventActors = useInvestigationStore((state) => state.setTimelineEventActors)
  const unplaceTimelineEvent = useInvestigationStore((state) => state.unplaceTimelineEvent)
  const adjustTimelineEventTime = useInvestigationStore((state) => state.adjustTimelineEventTime)
  const attachTimelineEvidence = useInvestigationStore((state) => state.attachTimelineEvidence)
  const removeTimelineEvidence = useInvestigationStore((state) => state.removeTimelineEvidence)
  const toggleTimelineEvidence = useInvestigationStore((state) => state.toggleTimelineEvidence)
  const validateTimelineEvent = useInvestigationStore((state) => state.validateTimelineEvent)
  const submitTimeline = useInvestigationStore((state) => state.submitTimeline)

  const placedChronological = useMemo(
    () => timelineEvents
      .filter((event) => event.placed && parseTimelineTime(event.time) !== undefined)
      .sort((a, b) => (parseTimelineTime(a.time) ?? 0) - (parseTimelineTime(b.time) ?? 0)),
    [timelineEvents],
  )

  const chronologicalIndexById = useMemo(() => {
    const map = new Map<string, number>()
    placedChronological.forEach((event, index) => map.set(event.id, index))
    return map
  }, [placedChronological])

  const supportedCount = timelineEvents.filter((event) => event.status === 'SUPPORTED').length
  const placedCount = timelineEvents.filter((event) => event.placed).length
  const reconstructionComplete = timelineSubmission.status === 'correct'
  const selectedEvent = timelineEvents.find((event) => event.id === selectedEventId && event.placed)
    ?? placedChronological[0]
    ?? null

  const availableEvidence = useMemo(
    () => EVIDENCE.filter((item) => discoveredEvidence.includes(item.id)),
    [discoveredEvidence],
  )

  const evidenceUsageCount = useMemo(() => {
    const counts = new Map<EvidenceId, number>()
    for (const event of timelineEvents) {
      for (const id of event.evidenceIds) {
        counts.set(id, (counts.get(id) ?? 0) + 1)
      }
    }
    return counts
  }, [timelineEvents])

  function getTimeAtClientPoint(clientX: number, clientY: number, allowOutsideY = false): string | null {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return null
    if (clientX < rect.left || clientX > rect.right) return null
    if (!allowOutsideY && (clientY < rect.top || clientY > rect.bottom)) return null
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1)
    const minutes = Math.round(TIMELINE_START_MINUTES + ratio * TIMELINE_SPAN_MINUTES)
    return minutesToTimelineString(minutes)
  }

  function handleMomentPointerDown(
    event: React.PointerEvent<HTMLElement>,
    momentId: string,
    label: string,
    fromHandle: boolean,
  ) {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    if (!fromHandle && event.pointerType === 'touch') return
    if (!fromHandle && (event.target as HTMLElement).closest('.tray-evidence-inspect, .token-drag-grip')) return

    event.preventDefault()
    if (fromHandle) event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)

    setMomentDrag({
      momentId,
      label,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      clientX: event.clientX,
      clientY: event.clientY,
      moved: false,
      previewTime: null,
    })
  }

  function handleMomentPointerMove(event: React.PointerEvent<HTMLElement>) {
    if (!momentDrag || momentDrag.pointerId !== event.pointerId) return
    const moved = momentDrag.moved || Math.hypot(event.clientX - momentDrag.startX, event.clientY - momentDrag.startY) > 6
    const previewTime = moved ? getTimeAtClientPoint(event.clientX, event.clientY) : null
    setMomentDrag((current) => (current ? {
      ...current,
      clientX: event.clientX,
      clientY: event.clientY,
      moved,
      previewTime,
    } : null))
  }

  function handleMomentPointerUp(event: React.PointerEvent<HTMLElement>, momentId: string) {
    if (!momentDrag || momentDrag.pointerId !== event.pointerId) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    const dropTime = momentDrag.moved ? getTimeAtClientPoint(event.clientX, event.clientY) : null
    const wasMoved = momentDrag.moved
    setMomentDrag(null)
    suppressClickRef.current = true

    if (wasMoved) {
      if (dropTime) {
        placeTimelineEvent(momentId, dropTime)
        setSelectedEventId(momentId)
        setArmedMomentId(null)
      }
      return
    }

    const existing = timelineEvents.find((item) => item.id === momentId)
    if (existing?.placed) {
      setSelectedEventId(momentId)
      setArmedMomentId(null)
    } else {
      setArmedMomentId((current) => (current === momentId ? null : momentId))
    }
  }

  function handleEvidencePointerDown(
    event: React.PointerEvent<HTMLElement>,
    evidenceId: EvidenceId,
    fromHandle: boolean,
  ) {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    if (!fromHandle && event.pointerType === 'touch') return
    if (!fromHandle && (event.target as HTMLElement).closest('.tray-evidence-inspect, .token-drag-grip')) return

    event.preventDefault()
    if (fromHandle) event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)

    setEvidenceDrag({
      evidenceId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      clientX: event.clientX,
      clientY: event.clientY,
      moved: false,
      targetEventId: null,
    })
  }

  function handleEvidencePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (!evidenceDrag || evidenceDrag.pointerId !== event.pointerId) return
    const moved = evidenceDrag.moved || Math.hypot(event.clientX - evidenceDrag.startX, event.clientY - evidenceDrag.startY) > 6
    const candidateId = moved ? findTimelineDropId(event.clientX, event.clientY) : null
    const validTarget = candidateId && timelineEvents.some((item) => item.id === candidateId && item.placed)
      ? candidateId
      : null

    setEvidenceDrag((current) => (current ? {
      ...current,
      clientX: event.clientX,
      clientY: event.clientY,
      moved,
      targetEventId: validTarget,
    } : null))
  }

  function handleEvidencePointerUp(event: React.PointerEvent<HTMLElement>, evidenceId: EvidenceId) {
    if (!evidenceDrag || evidenceDrag.pointerId !== event.pointerId) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    const wasMoved = evidenceDrag.moved
    const targetEventId = wasMoved ? findTimelineDropId(event.clientX, event.clientY) : null
    setEvidenceDrag(null)
    suppressClickRef.current = true

    if (wasMoved) {
      if (targetEventId && timelineEvents.some((item) => item.id === targetEventId && item.placed)) {
        attachTimelineEvidence(targetEventId, evidenceId)
        setSelectedEventId(targetEventId)
      }
      return
    }

    if (selectedEvent) {
      toggleTimelineEvidence(selectedEvent.id, evidenceId)
    }
  }

  function handleTrackClick(event: React.MouseEvent<HTMLDivElement>, laneEventId?: string) {
    if ((event.target as HTMLElement).closest('article, button')) return
    const clickedTime = getTimeAtClientPoint(event.clientX, event.clientY, true)
    if (!clickedTime) return

    const targetMomentId = armedMomentId ?? (laneEventId && !timelineEvents.find((item) => item.id === laneEventId)?.placed ? laneEventId : null)
    if (!targetMomentId) return

    placeTimelineEvent(targetMomentId, clickedTime)
    setSelectedEventId(targetMomentId)
    setArmedMomentId(null)
  }

  function reviewEvidence(id: EvidenceId) {
    setCollectionOpen(false)
    setReviewingEvidenceId(id)
  }

  const previewPercent = momentDrag?.previewTime ? getTimelinePercent(momentDrag.previewTime) : null

  return (
    <main className="screen timeline-screen">
      <header className="timeline-topbar">
        <div className="timeline-brand-lockup">
          <span className="topbar-mark">THE 11:47 INCIDENT</span>
          <span className="timeline-case-mark">CASE NO. 01147 <i>/</i> RECONSTRUCTION</span>
        </div>
        <div className="timeline-top-actions">
          <button className="timeline-register-button" type="button" onClick={() => setCollectionOpen(true)}>
            <BookOpen size={15} aria-hidden="true" />
            OPEN EVIDENCE BOARD / {discoveredEvidence.length}
          </button>
          <button className="timeline-return-button" type="button" onClick={onReturn}>
            <ArrowLeft size={15} aria-hidden="true" />
            RETURN TO APARTMENT
          </button>
        </div>
      </header>

      <section className="timeline-heading-row">
        <div>
          <p className="eyebrow"><span className="eyebrow-rule" /> CASE FILE / FINAL NIGHT</p>
          <h1>RECONSTRUCT<br /><span>THE NIGHT</span></h1>
          <p className="timeline-deck">
            Place all four moments on the 9:00 PM – 12:00 AM track, align their timestamps, and attach corroborating records.
          </p>
        </div>
        <div className="timeline-progress-stamp" aria-label={`${supportedCount} of 4 events supported`}>
          <span>SUPPORTED</span>
          <strong>{String(supportedCount).padStart(2, '0')}<i>/</i>04</strong>
          <div className="timeline-progress-track"><span style={{ width: `${supportedCount * 25}%` }} /></div>
          <small>{placedCount}/4 PLACED ON TRACK</small>
        </div>
      </section>

      <section className="timeline-instructions" aria-label="Timeline reconstruction instructions">
        <p>Four key moments are missing their identities. Use the evidence you collected to identify who was involved and when each event happened. Select the correct participants, set the times, attach supporting evidence, then reconstruct the night.</p>
        <ol>
          <li><span>01</span> Identify who was involved.</li>
          <li><span>02</span> Set the time and attach evidence.</li>
          <li><span>03</span> Reconstruct the night to reveal the sequence.</li>
        </ol>
      </section>

      <div className="timeline-workspace-visual">
        <section className="night-track-panel" aria-labelledby="night-track-title">
          <header className="night-track-header">
            <div>
              <span className="timeline-board-kicker">A · THE NIGHT TRACK / 9:00 PM → 12:00 AM</span>
              <h2 id="night-track-title">CHRONOLOGY RULER</h2>
            </div>
            <div className="night-legend" aria-label="Marker status legend">
              <span><i className="legend-dot legend-dot--amber" />UNVERIFIED</span>
              <span><i className="legend-dot legend-dot--red" />CONFLICT</span>
              <span><i className="legend-dot legend-dot--sage" />SUPPORTED</span>
            </div>
          </header>

          <div className="night-track-scroll">
            <div className="night-track-canvas" ref={trackRef}>
              <div className="night-positions-strip" aria-label="Chronological event positions">
                {Array.from({ length: 4 }, (_, index) => {
                  const placedEvent = placedChronological[index]
                  const statusClass = placedEvent ? placedEvent.status.toLowerCase() : 'open'
                  return (
                    <button
                      key={`pos-${index}`}
                      type="button"
                      className={`night-position-slot night-position-slot--${statusClass}${placedEvent && selectedEvent?.id === placedEvent.id ? ' is-selected' : ''}`}
                      onClick={(clickEvent) => {
                        if (placedEvent) {
                          setSelectedEventId(placedEvent.id)
                        } else if (armedMomentId) {
                          const defaultMinutes = TIMELINE_START_MINUTES + Math.round(((index + 0.5) / 4) * TIMELINE_SPAN_MINUTES)
                          placeTimelineEvent(armedMomentId, minutesToTimelineString(defaultMinutes))
                          setSelectedEventId(armedMomentId)
                          setArmedMomentId(null)
                        }
                        clickEvent.stopPropagation()
                      }}
                    >
                      <span className="night-position-index">{String(index + 1).padStart(2, '0')}</span>
                      <span className="night-position-copy">
                        {placedEvent ? (
                          <>
                            <strong>{formatTimelineTime(placedEvent.time)}</strong>
                            <small>
                              {reconstructionComplete
                                ? `${placedEvent.actors.join(' + ')} · ${placedEvent.label}`
                                : placedEvent.label}
                            </small>
                          </>
                        ) : (
                          <>
                            <strong>SLOT OPEN</strong>
                            <small>{armedMomentId ? 'Tap to place' : 'Awaiting moment'}</small>
                          </>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div
                className="night-ruler"
                onClick={(clickEvent) => handleTrackClick(clickEvent)}
              >
                {RULER_TICKS.map((tick) => {
                  const leftPercent = (tick.offset / TIMELINE_SPAN_MINUTES) * 100
                  return (
                    <div
                      key={tick.offset}
                      className={`night-tick${tick.major ? ' night-tick--major' : ''}`}
                      style={{ left: `${leftPercent}%` }}
                    >
                      <span className="night-tick-line" />
                      {tick.label && <span className="night-tick-label">{tick.label}</span>}
                    </div>
                  )
                })}

                <div
                  className={`night-incident-marker${reconstructionComplete ? ' is-verified' : ''}`}
                  style={{
                    left: `${INCIDENT_OFFSET_PERCENT}%`,
                    ...(reconstructionComplete ? {
                      filter: 'brightness(1.5)',
                      transform: 'translateX(-50%) scale(1.08)',
                    } : {}),
                  }}
                  aria-label="11:47 PM incident focal marker"
                >
                  <span className="night-incident-tag">11:47 PM · {reconstructionComplete ? 'VERIFIED' : 'INCIDENT'}</span>
                </div>

                {previewPercent !== null && momentDrag?.previewTime && (
                  <div className="night-preview-guide" style={{ left: `${previewPercent}%` }}>
                    <span>{formatTimelineTime(momentDrag.previewTime)}</span>
                  </div>
                )}
              </div>

              <svg className="night-track-svg" aria-hidden="true">
                <line
                  x1={`${INCIDENT_OFFSET_PERCENT}%`}
                  y1={RULER_ANCHOR_Y}
                  x2={`${INCIDENT_OFFSET_PERCENT}%`}
                  y2={RULER_ANCHOR_Y + LANE_HEIGHT * 4}
                  className="night-incident-line"
                />
                {previewPercent !== null && (
                  <line
                    x1={`${previewPercent}%`}
                    y1={RULER_ANCHOR_Y}
                    x2={`${previewPercent}%`}
                    y2={RULER_ANCHOR_Y + LANE_HEIGHT * 4}
                    className="night-preview-line"
                  />
                )}
                {timelineEvents.map((event, laneIndex) => {
                  if (!event.placed) return null
                  const truePercent = getTimelinePercent(event.time)
                  const cardPercent = getClampedCardPercent(truePercent)
                  const laneCenterY = RULER_ANCHOR_Y + laneIndex * LANE_HEIGHT + LANE_HEIGHT / 2
                  const statusClass = event.status.toLowerCase()
                  return (
                    <g key={`svg-${event.id}`}>
                      <line
                        x1={`${truePercent}%`}
                        y1={RULER_ANCHOR_Y}
                        x2={`${cardPercent}%`}
                        y2={laneCenterY}
                        className={`night-stem night-stem--${statusClass}`}
                      />
                      <circle
                        cx={`${truePercent}%`}
                        cy={RULER_ANCHOR_Y}
                        r={4.5}
                        className={`night-pin-dot night-pin-dot--${statusClass}`}
                      />
                    </g>
                  )
                })}
              </svg>

              <div className="night-lanes">
                {timelineEvents.map((event) => {
                  const isLaneDropTarget = evidenceDrag?.moved && evidenceDrag.targetEventId === event.id
                  const isLaneArmed = armedMomentId === event.id
                  return (
                    <div
                      key={`lane-${event.id}`}
                      className={`night-lane${isLaneArmed ? ' is-armed' : ''}`}
                      data-timeline-drop-id={event.placed ? event.id : undefined}
                      onClick={(clickEvent) => handleTrackClick(clickEvent, event.id)}
                    >
                      {!event.placed ? (
                        <div className="night-lane-empty">
                          <span><strong>{event.label}</strong><small>Identify the participant, then place this moment at its recorded time.</small></span>
                          <small>
                            {isLaneArmed
                              ? 'Tap the ruler to place'
                              : 'Select a token to place'}
                          </small>
                        </div>
                      ) : (
                        <TimelineEventCard
                          event={event}
                          chronologicalIndex={chronologicalIndexById.get(event.id) ?? null}
                          isSelected={selectedEvent?.id === event.id}
                          isDropTarget={Boolean(isLaneDropTarget)}
                          outOfOrder={timelineSubmission.outOfOrderCards.includes((chronologicalIndexById.get(event.id) ?? -1) + 1)}
                          trackRef={trackRef}
                          onSelect={() => setSelectedEventId(event.id)}
                          onMoveTime={(nextTime) => placeTimelineEvent(event.id, nextTime)}
                          onAdjustMinutes={(delta) => adjustTimelineEventTime(event.id, delta)}
                          onUnplace={() => unplaceTimelineEvent(event.id)}
                          onRemoveEvidence={(evidenceId) => removeTimelineEvidence(event.id, evidenceId)}
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="night-inspector-bar" aria-live="polite">
            {selectedEvent ? (
              <>
                <div className="night-inspector-copy">
                  <div className="night-inspector-topline">
                    <span className={`timeline-status timeline-status--${selectedEvent.status.toLowerCase()}`}>
                      {selectedEvent.status}
                    </span>
                    <strong>{selectedEvent.label}</strong>
                    <span className="night-inspector-time">{formatTimelineTime(selectedEvent.time)}</span>
                  </div>
                  <p>
                    {selectedEvent.feedback
                      || (selectedEvent.evidenceIds.length === 0
                        ? 'Drag or tap evidence cards below to support this placement.'
                        : 'Fine-tune the minute position or verify the reconstruction.')}
                  </p>
                  <span className="timeline-board-kicker">PARTICIPANTS / SELECT WHO WAS INVOLVED</span>
                  <small className="timeline-control-hint">Use the visitor log, messages, and recorder. Select every person supported by the record.</small>
                  <div className="night-inspector-controls" role="group" aria-label={`Select people involved in ${selectedEvent.label}`}>
                    {TIMELINE_ACTORS.map((actor) => {
                      const selected = selectedEvent.actors.includes(actor)
                      return (
                        <button
                          key={actor}
                          type="button"
                          aria-pressed={selected}
                          className={`night-action-button${selected ? '' : ' night-action-button--muted'}`}
                          onClick={() => {
                            const actors = selectedEvent.id === 'noah-confrontation'
                              ? selected
                                ? selectedEvent.actors.filter((person) => person !== actor)
                                : [...selectedEvent.actors, actor]
                              : selected
                                ? []
                                : [actor]
                            setTimelineEventActors(selectedEvent.id, actors)
                          }}
                        >
                          {actor}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div className="night-inspector-controls">
                  <div className="night-nudge-group" role="group" aria-label="Adjust placed time">
                    <button type="button" onClick={() => adjustTimelineEventTime(selectedEvent.id, -5)}>-5M</button>
                    <button type="button" onClick={() => adjustTimelineEventTime(selectedEvent.id, -1)} aria-label="Back 1 minute">
                      <Minus size={12} aria-hidden="true" />1M
                    </button>
                    <button type="button" onClick={() => adjustTimelineEventTime(selectedEvent.id, 1)} aria-label="Forward 1 minute">
                      <Plus size={12} aria-hidden="true" />1M
                    </button>
                    <button type="button" onClick={() => adjustTimelineEventTime(selectedEvent.id, 5)}>+5M</button>
                  </div>
                  <button
                    type="button"
                    className="night-action-button"
                    onClick={() => validateTimelineEvent(selectedEvent.id)}
                  >
                    <Check size={13} aria-hidden="true" /> VERIFY
                  </button>
                  <button
                    type="button"
                    className="night-action-button night-action-button--muted"
                    onClick={() => unplaceTimelineEvent(selectedEvent.id)}
                    title="Return moment to tray"
                  >
                    <Undo2 size={13} aria-hidden="true" /> UNPLACE
                  </button>
                </div>
              </>
            ) : (
              <p className="night-inspector-empty">
                Drag an unresolved moment onto the 9:00 PM – 12:00 AM track, or tap a token and tap the ruler to place it.
              </p>
            )}
          </div>
        </section>

        <div className="timeline-trays-row">
          <section className="timeline-tray-panel" aria-labelledby="unresolved-moments-title">
            <header className="timeline-panel-title-row">
              <div>
                <span className="timeline-board-kicker">B · UNRESOLVED MOMENTS</span>
                <h2 id="unresolved-moments-title">EVENT TOKENS</h2>
              </div>
              <span className="timeline-tray-count">{placedCount}/4 PLACED</span>
            </header>
            <div className="unresolved-token-list">
              {UNRESOLVED_MOMENTS.map((moment) => {
                const eventState = timelineEvents.find((item) => item.id === moment.id)
                const isPlaced = Boolean(eventState?.placed)
                const isArmed = armedMomentId === moment.id
                const isSelected = selectedEvent?.id === moment.id
                const statusKey = eventState ? eventState.status.toLowerCase() : 'incomplete'

                return (
                  <div
                    key={moment.id}
                    className={`unresolved-token${isPlaced ? ` is-placed is-${statusKey}` : ''}${isArmed ? ' is-armed' : ''}${isSelected ? ' is-selected' : ''}`}
                    onPointerDown={(event) => handleMomentPointerDown(event, moment.id, moment.label, false)}
                    onPointerMove={handleMomentPointerMove}
                    onPointerUp={(event) => handleMomentPointerUp(event, moment.id)}
                    onPointerCancel={() => setMomentDrag(null)}
                  >
                    <button
                      type="button"
                      className="token-drag-grip"
                      aria-label={`Drag ${moment.label} onto timeline`}
                      onPointerDown={(event) => handleMomentPointerDown(event, moment.id, moment.label, true)}
                      onPointerMove={handleMomentPointerMove}
                      onPointerUp={(event) => handleMomentPointerUp(event, moment.id)}
                      onPointerCancel={() => setMomentDrag(null)}
                    >
                      <GripVertical size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="unresolved-token-body"
                      onClick={() => {
                        if (suppressClickRef.current) {
                          suppressClickRef.current = false
                          return
                        }
                        if (isPlaced) {
                          setSelectedEventId(moment.id)
                          setArmedMomentId(null)
                        } else {
                          setArmedMomentId((current) => (current === moment.id ? null : moment.id))
                        }
                      }}
                    >
                      <strong>{moment.label}</strong>
                      <small>
                        {isPlaced && eventState
                          ? `${formatTimelineTime(eventState.time)} · ${eventState.evidenceIds.length} record${eventState.evidenceIds.length === 1 ? '' : 's'}`
                          : isArmed
                            ? 'Armed — tap the night track to place'
                            : moment.prompt}
                      </small>
                    </button>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="timeline-tray-panel" aria-labelledby="evidence-tray-title">
            <header className="timeline-panel-title-row">
              <div>
                <span className="timeline-board-kicker">C · COLLECTED RECORDS</span>
                <h2 id="evidence-tray-title">EVIDENCE TRAY</h2>
              </div>
              <span className="timeline-tray-count">
                {selectedEvent ? `PINNING TO: ${selectedEvent.label}` : 'DRAG TO MARKER'}
              </span>
            </header>
            <p className="timeline-evidence-context-note"><strong>HISTORICAL CONTEXT:</strong> E3, E4, and E5 concern the earlier theatre incident. They do not prove tonight’s event times.</p>
            <div className="evidence-tray-grid">
              {availableEvidence.map((item) => {
                const pinnedToSelected = selectedEvent?.evidenceIds.includes(item.id) ?? false
                const usageCount = evidenceUsageCount.get(item.id) ?? 0
                const historicalContext = ['E3', 'E4', 'E5'].includes(item.id)

                return (
                  <div
                    key={item.id}
                    className={`tray-evidence-card${pinnedToSelected ? ' is-pinned-selected' : ''}${historicalContext ? ' is-historical-context' : ''}`}
                    onPointerDown={(event) => handleEvidencePointerDown(event, item.id, false)}
                    onPointerMove={handleEvidencePointerMove}
                    onPointerUp={(event) => handleEvidencePointerUp(event, item.id)}
                    onPointerCancel={() => setEvidenceDrag(null)}
                  >
                    <button
                      type="button"
                      className="token-drag-grip"
                      aria-label={`Drag ${item.id} ${item.title} onto an event`}
                      onPointerDown={(event) => handleEvidencePointerDown(event, item.id, true)}
                      onPointerMove={handleEvidencePointerMove}
                      onPointerUp={(event) => handleEvidencePointerUp(event, item.id)}
                      onPointerCancel={() => setEvidenceDrag(null)}
                    >
                      <GripVertical size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="tray-evidence-body"
                      onClick={() => {
                        if (suppressClickRef.current) {
                          suppressClickRef.current = false
                          return
                        }
                        if (selectedEvent) toggleTimelineEvidence(selectedEvent.id, item.id)
                      }}
                    >
                      <span className="tray-evidence-topline">
                        <span className="tray-evidence-id">{item.id}</span>
                        {usageCount > 0 && <span className="tray-evidence-usage">×{usageCount}</span>}
                      </span>
                      <strong>{item.title}</strong>
                      <small>{historicalContext ? 'HISTORICAL CONTEXT / NOT TONIGHT' : `${item.category} / TONIGHT`}</small>
                    </button>
                    <button
                      type="button"
                      className="tray-evidence-inspect"
                      aria-label={`Inspect ${item.title}`}
                      title="Inspect full record"
                      onClick={(clickEvent) => {
                        clickEvent.stopPropagation()
                        setReviewingEvidenceId(item.id)
                      }}
                    >
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <section className="timeline-bottom-strip">
          <div className="timeline-side-panel timeline-hints-panel" aria-labelledby="timeline-hints-title">
            <div className="timeline-panel-title-row">
              <div>
                <span className="timeline-board-kicker">FIELD NOTES</span>
                <h2 id="timeline-hints-title">EVIDENCE LEADS</h2>
              </div>
              <RotateCcw size={15} aria-hidden="true" />
            </div>
            <div className="timeline-hint-tabs" role="group" aria-label="Hint level">
              <button type="button" className={hintLevel === 1 ? 'is-active' : ''} onClick={() => setHintLevel(1)}>HINT 01</button>
              <button type="button" className={hintLevel === 2 ? 'is-active' : ''} onClick={() => setHintLevel(2)}>HINT 02</button>
            </div>
            <p className="timeline-hint-copy" aria-live="polite">
              {hintLevel === 0
                ? 'Two levels of guidance are available if you want help cross-referencing records.'
                : hintLevel === 1
                  ? TIMELINE_HINTS.levelOne
                  : TIMELINE_HINTS.levelTwo}
            </p>
          </div>

          <div className={`timeline-side-panel timeline-submit-panel${timelineSubmission.status === 'correct' ? ' is-complete' : ''}`}>
            <div className="timeline-panel-title-row">
              <div>
                <span className="timeline-board-kicker">FINAL CHECK</span>
                <h2>VERIFY TIMELINE</h2>
              </div>
              <span className="timeline-submit-count">{supportedCount}/4</span>
            </div>
            <p className="timeline-submit-feedback" aria-live="polite">
              {timelineSubmission.feedback || 'Place all four moments with supporting records, then submit your reconstruction.'}
            </p>
            <div className="timeline-submit-actions">
              <button type="button" className="timeline-submit-button" onClick={submitTimeline}>
                <Send size={14} aria-hidden="true" /> SUBMIT TIMELINE
              </button>
              {timelineUnlocked && (
                <button type="button" className="timeline-accusation-button" onClick={onOpenAccusation}>
                  MAKE FINAL ACCUSATION <Send size={14} aria-hidden="true" />
                </button>
              )}
            </div>
            {timelineUnlocked && <span className="timeline-unlocked-note">RECONSTRUCTION VERIFIED / NEXT STAGE UNLOCKED</span>}
          </div>
        </section>
      </div>

      <footer className="timeline-footer">
        <span>THE 11:47 INCIDENT <i>/</i> PRIVATE INVESTIGATION</span>
        <span>RETRIES UNLIMITED</span>
      </footer>

      {momentDrag?.moved && (
        <div
          className="timeline-drag-ghost"
          style={{ left: momentDrag.clientX, top: momentDrag.clientY }}
          aria-hidden="true"
        >
          <strong>{momentDrag.label}</strong>
          <span>{momentDrag.previewTime ? formatTimelineTime(momentDrag.previewTime) : 'Drop on track'}</span>
        </div>
      )}

      {evidenceDrag?.moved && (
        <div
          className="timeline-drag-ghost"
          style={{ left: evidenceDrag.clientX, top: evidenceDrag.clientY }}
          aria-hidden="true"
        >
          <strong>{evidenceDrag.evidenceId}</strong>
          <span>{EVIDENCE_BY_ID[evidenceDrag.evidenceId].title}</span>
        </div>
      )}

      {collectionOpen && (
        <EvidenceCollection
          discoveredIds={discoveredEvidence}
          onReview={reviewEvidence}
          onClose={() => setCollectionOpen(false)}
        />
      )}
      {reviewingEvidenceId && (
        <EvidenceInspection
          evidence={EVIDENCE_BY_ID[reviewingEvidenceId]}
          discovered={discoveredEvidence.includes(reviewingEvidenceId)}
          onClose={() => setReviewingEvidenceId(null)}
        />
      )}
    </main>
  )
}

export default TimelineBoard
