import { create } from 'zustand'
import type { EvidenceId } from '../data/evidence'
import { getDraftEventStatus, validateTimelineEvent as evaluateTimelineEvent, validateTimelineOrder } from '../utils/timelineValidation'
import type { TimelineEvent, TimelineSubmission } from '../types/timeline'

const emptyTimelineSubmission = (): TimelineSubmission => ({
  status: 'unsubmitted',
  feedback: '',
  outOfOrderCards: [],
})

type TimelineFieldChanges = Partial<Pick<TimelineEvent, 'actor' | 'action' | 'time'>>

type InvestigationState = {
  discoveredEvidence: EvidenceId[]
  discoverEvidence: (id: EvidenceId) => void
  timelineEvents: TimelineEvent[]
  timelineSubmission: TimelineSubmission
  timelineUnlocked: boolean
  nextTimelineEventId: number
  addTimelineEvent: () => void
  updateTimelineEvent: (id: string, changes: TimelineFieldChanges) => void
  toggleTimelineEvidence: (id: string, evidenceId: EvidenceId) => void
  validateTimelineEvent: (id: string) => void
  deleteTimelineEvent: (id: string) => void
  moveTimelineEvent: (id: string, direction: -1 | 1) => void
  submitTimeline: () => void
}

export const useInvestigationStore = create<InvestigationState>((set) => ({
  discoveredEvidence: [],
  discoverEvidence: (id) => set((state) => (
    state.discoveredEvidence.includes(id)
      ? state
      : { discoveredEvidence: [...state.discoveredEvidence, id] }
  )),
  timelineEvents: [],
  timelineSubmission: emptyTimelineSubmission(),
  timelineUnlocked: false,
  nextTimelineEventId: 1,
  addTimelineEvent: () => set((state) => {
    if (state.timelineEvents.length >= 4) return state
    const newEvent: TimelineEvent = {
      id: `event-${state.nextTimelineEventId}`,
      actor: '',
      action: '',
      time: '',
      evidenceIds: [],
      status: 'INCOMPLETE',
      feedback: '',
    }
    return {
      timelineEvents: [...state.timelineEvents, newEvent],
      nextTimelineEventId: state.nextTimelineEventId + 1,
      timelineSubmission: emptyTimelineSubmission(),
    }
  }),
  updateTimelineEvent: (id, changes) => set((state) => ({
    timelineEvents: state.timelineEvents.map((event) => {
      if (event.id !== id) return event
      const updated = { ...event, ...changes }
      return {
        ...updated,
        status: getDraftEventStatus(updated),
        feedback: '',
        matchedEventId: undefined,
      }
    }),
    timelineSubmission: emptyTimelineSubmission(),
  })),
  toggleTimelineEvidence: (id, evidenceId) => set((state) => {
    if (!state.discoveredEvidence.includes(evidenceId)) return state
    return {
      timelineEvents: state.timelineEvents.map((event) => {
        if (event.id !== id) return event
        const evidenceIds = event.evidenceIds.includes(evidenceId)
          ? event.evidenceIds.filter((currentId) => currentId !== evidenceId)
          : [...event.evidenceIds, evidenceId]
        const updated = { ...event, evidenceIds }
        return {
          ...updated,
          status: getDraftEventStatus(updated),
          feedback: '',
          matchedEventId: undefined,
        }
      }),
      timelineSubmission: emptyTimelineSubmission(),
    }
  }),
  validateTimelineEvent: (id) => set((state) => ({
    timelineEvents: state.timelineEvents.map((event) => {
      if (event.id !== id) return event
      const result = evaluateTimelineEvent(event)
      return {
        ...event,
        status: result.status,
        feedback: result.feedback,
        matchedEventId: result.matchedEventId,
      }
    }),
    timelineSubmission: emptyTimelineSubmission(),
  })),
  deleteTimelineEvent: (id) => set((state) => ({
    timelineEvents: state.timelineEvents.filter((event) => event.id !== id),
    timelineSubmission: emptyTimelineSubmission(),
  })),
  moveTimelineEvent: (id, direction) => set((state) => {
    const index = state.timelineEvents.findIndex((event) => event.id === id)
    const targetIndex = index + direction
    if (index < 0 || targetIndex < 0 || targetIndex >= state.timelineEvents.length) return state
    const timelineEvents = [...state.timelineEvents]
    ;[timelineEvents[index], timelineEvents[targetIndex]] = [timelineEvents[targetIndex], timelineEvents[index]]
    return { timelineEvents, timelineSubmission: emptyTimelineSubmission() }
  }),
  submitTimeline: () => set((state) => {
    if (state.timelineEvents.length !== 4) {
      return {
        timelineSubmission: {
          status: 'unsubmitted',
          feedback: 'Create four event cards before submitting the chronology.',
          outOfOrderCards: [],
        },
      }
    }
    if (state.timelineEvents.some((event) => event.status !== 'SUPPORTED')) {
      return {
        timelineSubmission: {
          status: 'unsubmitted',
          feedback: 'Validate all four cards as SUPPORTED before submitting the chronology.',
          outOfOrderCards: [],
        },
      }
    }

    const result = validateTimelineOrder(state.timelineEvents)
    return {
      timelineSubmission: result,
      timelineUnlocked: state.timelineUnlocked || result.status === 'correct',
    }
  }),
}))