import { CANONICAL_EVENT_ORDER, CANONICAL_TIMELINE } from '../data/timelineAnswerKey'
import type { TimelineEvent, TimelineEventStatus } from '../types/timeline'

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
  if (hours > 23 || minutes > 59) return undefined
  return hours * 60 + minutes
}

export function formatTimelineTime(value: string): string {
  const minutes = parseTimelineTime(value)
  if (minutes === undefined) return 'TIME NOT SET'
  const hours = Math.floor(minutes / 60)
  const displayHour = hours % 12 || 12
  return `${displayHour}:${String(minutes % 60).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`
}

export function getDraftEventStatus(event: Pick<TimelineEvent, 'actor' | 'action' | 'time' | 'evidenceIds'>): TimelineEventStatus {
  return event.actor && event.action && parseTimelineTime(event.time) !== undefined && event.evidenceIds.length > 0
    ? 'PROPOSED'
    : 'INCOMPLETE'
}

export function validateTimelineEvent(event: TimelineEvent): EventValidationResult {
  if (!event.actor || !event.action || !event.time) {
    return { status: 'INCOMPLETE', feedback: 'Add an actor, action, and exact time before validating this event.' }
  }

  const minutes = parseTimelineTime(event.time)
  if (minutes === undefined) {
    return { status: 'CONTRADICTED', feedback: 'This is not a valid clock time. Enter an exact time and compare it with the original records.' }
  }

  const canonicalEvent = CANONICAL_TIMELINE.find((candidate) => candidate.action === event.action)
  if (!canonicalEvent) {
    return { status: 'CONTRADICTED', feedback: 'That action is not established for this moment. Compare the message, visitor, and recording details.' }
  }

  if (event.actor !== canonicalEvent.actor) {
    return { status: 'CONTRADICTED', feedback: 'The attribution conflicts with the available records. Recheck who the messages and lobby log place at the apartment.' }
  }

  if (event.time !== canonicalEvent.time || minutes !== parseTimelineTime(canonicalEvent.time)) {
    return { status: 'CONTRADICTED', feedback: 'The submitted time conflicts with the available record. Check the original timestamps; they are not rounded.' }
  }

  const hasRequiredEvidence = canonicalEvent.requiredEvidence.every((id) => event.evidenceIds.includes(id))
  if (!hasRequiredEvidence) {
    return {
      status: 'INCOMPLETE',
      feedback: 'The evidence chain is insufficient. Attach records that directly corroborate this event; E3-E5 describe the older theatre incident, not tonight.',
    }
  }

  return {
    status: 'SUPPORTED',
    feedback: 'Supported. The attached records corroborate this event.',
    matchedEventId: canonicalEvent.id,
  }
}

export function validateTimelineOrder(events: readonly TimelineEvent[]): ChronologyValidationResult {
  if (events.length !== CANONICAL_EVENT_ORDER.length) {
    return {
      status: 'incorrect',
      feedback: 'Four supported event cards are needed before the sequence can be checked.',
      outOfOrderCards: [],
    }
  }

  const matchedIds = events.map((event) => event.matchedEventId)
  const uniqueMatchedIds = new Set(matchedIds)
  if (uniqueMatchedIds.size !== CANONICAL_EVENT_ORDER.length || matchedIds.some((id) => !id)) {
    return {
      status: 'incorrect',
      feedback: 'The four cards must account for four distinct moments. Compare the visitor log and message records, then revise the cards.',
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
      feedback: cards.length > 0
        ? `Cards ${cards.join(' and ')} are out of sequence. Compare the visitor times in E7 with the message and recording timestamps.`
        : 'The sequence conflicts with the records. Compare the visitor times in E7 with the message and recording timestamps.',
      outOfOrderCards: cards,
    }
  }

  return {
    status: 'correct',
    feedback: 'The sequence is consistent with the collected evidence. Reconstruction complete; the next investigation stage is unlocked.',
    outOfOrderCards: [],
  }
}