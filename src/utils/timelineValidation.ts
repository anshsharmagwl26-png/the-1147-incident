import { EVIDENCE_BY_ID, type EvidenceId } from '../data/evidence'
import { CANONICAL_EVENT_ORDER, CANONICAL_TIMELINE } from '../data/timelineAnswerKey'
import type { TimelineEvent, TimelineEventStatus } from '../types/timeline'

export const TIMELINE_START_MINUTES = 21 * 60
export const TIMELINE_END_MINUTES = 24 * 60
export const TIMELINE_SPAN_MINUTES = TIMELINE_END_MINUTES - TIMELINE_START_MINUTES

const ARCHIVE_EVIDENCE_IDS = new Set<EvidenceId>(['E3', 'E4', 'E5'])

export type EventValidationResult = {
  status: TimelineEventStatus
  feedback: string
  matchedEventId?: string
}

export type ChronologyValidationResult = {
  status: 'correct' | 'incorrect'
  feedback: string
  outOfOrderCards: number[]
}

export function parseTimelineTime(value: string): number | undefined {
  const match = /^(\d{2}):(\d{2})$/.exec(value)
  if (!match) return undefined
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours === 24 && minutes === 0) return TIMELINE_END_MINUTES
  if (hours > 23 || minutes > 59) return undefined
  return hours * 60 + minutes
}

export function minutesToTimelineString(totalMinutes: number): string {
  const clamped = Math.round(Math.min(TIMELINE_END_MINUTES, Math.max(TIMELINE_START_MINUTES, totalMinutes)))
  const hours = Math.floor(clamped / 60)
  const minutes = clamped % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function timelineStringToOffset(value: string): number | null {
  const minutes = parseTimelineTime(value)
  if (minutes === undefined) return null
  if (minutes < TIMELINE_START_MINUTES || minutes > TIMELINE_END_MINUTES) return null
  return minutes - TIMELINE_START_MINUTES
}

export function getTimelinePercent(value: string): number {
  const offset = timelineStringToOffset(value)
  if (offset === null) return 50
  return (offset / TIMELINE_SPAN_MINUTES) * 100
}

export function getClampedCardPercent(percent: number): number {
  return Math.min(89, Math.max(11, percent))
}

export function formatTimelineTime(value: string): string {
  const minutes = parseTimelineTime(value)
  if (minutes === undefined) return 'UNPLACED'
  const hours = Math.floor(minutes / 60)
  const displayHour = hours % 12 || 12
  const period = hours >= 12 && hours < 24 ? 'PM' : 'AM'
  return `${displayHour}:${String(minutes % 60).padStart(2, '0')} ${period}`
}

export function getDraftEventStatus(
  event: Pick<TimelineEvent, 'actors' | 'action' | 'time' | 'placed' | 'evidenceIds'>,
): TimelineEventStatus {
  if (!event.placed || parseTimelineTime(event.time) === undefined) return 'INCOMPLETE'
  return event.actors.length > 0 && event.action && event.evidenceIds.length > 0 ? 'PROPOSED' : 'INCOMPLETE'
}

export function validateTimelineEvent(event: TimelineEvent): EventValidationResult {
  if (!event.placed || !event.time) {
    return { status: 'INCOMPLETE', feedback: 'Place this moment on the night track and compare its time with the records.' }
  }

  if (event.actors.length === 0) {
    return { status: 'INCOMPLETE', feedback: 'Identify who was present using the messages and lobby record.' }
  }

  const minutes = parseTimelineTime(event.time)
  if (minutes === undefined || minutes < TIMELINE_START_MINUTES || minutes > TIMELINE_END_MINUTES) {
    return { status: 'CONTRADICTED', feedback: 'Placed time falls outside the 9:00 PM to 12:00 AM window.' }
  }

  const canonicalEvent = CANONICAL_TIMELINE.find((candidate) => candidate.id === event.id)
  if (!canonicalEvent) {
    return { status: 'CONTRADICTED', feedback: 'This moment does not match the case records.' }
  }

  const selectedActors = [...event.actors].sort()
  const expectedActors = [...canonicalEvent.actors].sort()
  if (selectedActors.length !== expectedActors.length || selectedActors.some((actor, index) => actor !== expectedActors[index])) {
    return {
      status: 'CONTRADICTED',
      feedback: event.id === 'noah-confrontation'
        ? 'The selected participants conflict with the speakers identified in the voice recorder.'
        : 'The selected visitor conflicts with the names and times in the message or lobby record.',
    }
  }

  if (event.evidenceIds.some((id) => ARCHIVE_EVIDENCE_IDS.has(id))) {
    return {
      status: 'CONTRADICTED',
      feedback: 'Historical theatre records (E3–E5) are background context, not proof of tonight’s timeline.',
    }
  }

  if (event.time !== canonicalEvent.time || minutes !== parseTimelineTime(canonicalEvent.time)) {
    const sources = canonicalEvent.requiredEvidence
      .map((id) => EVIDENCE_BY_ID[id].title)
      .join(' and ')
    return {
      status: 'CONTRADICTED',
      feedback: `The placement conflicts with ${sources}. Recheck whether this record marks a message, a building entry, or the recorded confrontation.`,
    }
  }

  const hasUnexpectedTonightRecord = event.evidenceIds.some((id) => !canonicalEvent.requiredEvidence.includes(id))
  if (hasUnexpectedTonightRecord) {
    return {
      status: 'CONTRADICTED',
      feedback: 'One or more attached records belong to a different moment of the night.',
    }
  }

  const hasRequiredEvidence = canonicalEvent.requiredEvidence.every((id) => event.evidenceIds.includes(id))
  if (!hasRequiredEvidence) {
    const missingIds = canonicalEvent.requiredEvidence.filter((id) => !event.evidenceIds.includes(id))
    const missingSources = missingIds.map((id) => EVIDENCE_BY_ID[id].category.toLowerCase())
    const uniqueSources = [...new Set(missingSources)].join(' and ')
    return {
      status: 'INCOMPLETE',
      feedback: `This moment is not yet supported. Look for the ${uniqueSources} that independently corroborate it.`,
    }
  }

  return {
    status: 'SUPPORTED',
    feedback: 'Supported by the attached records.',
    matchedEventId: canonicalEvent.id,
  }
}

export function validateTimelineOrder(events: readonly TimelineEvent[]): ChronologyValidationResult {
  if (events.length !== CANONICAL_EVENT_ORDER.length) {
    return {
      status: 'incorrect',
      feedback: 'Place and verify all four moments on the night track.',
      outOfOrderCards: [],
    }
  }

  const matchedIds = events.map((event) => event.matchedEventId)
  const uniqueMatchedIds = new Set(matchedIds)
  if (uniqueMatchedIds.size !== CANONICAL_EVENT_ORDER.length || matchedIds.some((id) => !id)) {
    return {
      status: 'incorrect',
      feedback: 'All four distinct moments must be verified before completing the timeline.',
      outOfOrderCards: [],
    }
  }

  const orderIndexes = matchedIds.map((id) => CANONICAL_EVENT_ORDER.indexOf(id ?? ''))
  const outOfOrderCards: number[] = []
  for (let index = 0; index < orderIndexes.length - 1; index += 1) {
    if (orderIndexes[index] > orderIndexes[index + 1]) {
      outOfOrderCards.push(index + 1, index + 2)
    }
  }

  if (outOfOrderCards.length > 0 || orderIndexes.some((orderIndex) => orderIndex < 0)) {
    const cards = [...new Set(outOfOrderCards)]
    return {
      status: 'incorrect',
      feedback: 'The event order conflicts with the lobby CCTV, message, and audio timestamps.',
      outOfOrderCards: cards,
    }
  }

  return {
    status: 'correct',
    feedback: 'The visitor windows, message, and recorded confrontation now align. Reconstruction verified; the final accusation is unlocked.',
    outOfOrderCards: [],
  }
}
