import { create } from 'zustand'
import type { EvidenceId } from '../data/evidence'
import { getDraftEventStatus, validateTimelineEvent as evaluateTimelineEvent, validateTimelineOrder } from '../utils/timelineValidation'
import type { TimelineEvent, TimelineSubmission } from '../types/timeline'
import { DECISE_EVIDENCE, MOTIVES, REVELATION_CHAPTERS } from '../data/caseResolution'
import type { MotiveId, SuspectId } from '../data/caseResolution'

const emptyTimelineSubmission = (): TimelineSubmission => ({
  status: 'unsubmitted',
  feedback: '',
  outOfOrderCards: [],
})

type TimelineFieldChanges = Partial<Pick<TimelineEvent, 'actor' | 'action' | 'time'>>

type AccusationState = {
  selectedSuspect: SuspectId | null
  selectedMotive: MotiveId | null
  selectedEvidence: EvidenceId[]
  feedback: string
  submitted: boolean
}

type InvestigationProgressState = {
  accusation: AccusationState
  completedChapters: number[]
  currentChapter: number
  chapterFeedback: string
  caseClosed: boolean
}

const initialAccusation = (): AccusationState => ({
  selectedSuspect: null,
  selectedMotive: null,
  selectedEvidence: [],
  feedback: '',
  submitted: false,
})

const initialProgress = (): InvestigationProgressState => ({
  accusation: initialAccusation(),
  completedChapters: [],
  currentChapter: 0,
  chapterFeedback: '',
  caseClosed: false,
})

type InvestigationState = {
  discoveredEvidence: EvidenceId[]
  discoverEvidence: (id: EvidenceId) => void
  timelineEvents: TimelineEvent[]
  timelineSubmission: TimelineSubmission
  timelineUnlocked: boolean
  nextTimelineEventId: number
  accusation: AccusationState
  completedChapters: number[]
  currentChapter: number
  chapterFeedback: string
  caseClosed: boolean
  addTimelineEvent: () => void
  updateTimelineEvent: (id: string, changes: TimelineFieldChanges) => void
  toggleTimelineEvidence: (id: string, evidenceId: EvidenceId) => void
  validateTimelineEvent: (id: string) => void
  deleteTimelineEvent: (id: string) => void
  moveTimelineEvent: (id: string, direction: -1 | 1) => void
  submitTimeline: () => void
  selectAccusationSuspect: (id: SuspectId) => void
  selectAccusationMotive: (id: MotiveId) => void
  toggleAccusationEvidence: (id: EvidenceId) => void
  submitAccusation: () => void
  answerChapter: (choiceId: string) => void
  moveChapter: (direction: -1 | 1) => void
  closeCase: () => void
  resetInvestigation: () => void
}

const initialInvestigationState = () => ({
  discoveredEvidence: [],
  timelineEvents: [],
  timelineSubmission: emptyTimelineSubmission(),
  timelineUnlocked: false,
  nextTimelineEventId: 1,
  ...initialProgress(),
})

export const useInvestigationStore = create<InvestigationState>((set) => ({
  ...initialInvestigationState(),
  discoverEvidence: (id) => set((state) => (
    state.discoveredEvidence.includes(id)
      ? state
      : { discoveredEvidence: [...state.discoveredEvidence, id] }
  )),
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
  selectAccusationSuspect: (id) => set((state) => (state.accusation.submitted ? state : {
    accusation: { ...state.accusation, selectedSuspect: id, feedback: '' },
  })),
  selectAccusationMotive: (id) => set((state) => (state.accusation.submitted ? state : {
    accusation: { ...state.accusation, selectedMotive: id, feedback: '' },
  })),
  toggleAccusationEvidence: (id) => set((state) => {
    if (!state.discoveredEvidence.includes(id) || state.accusation.submitted) return state
    const selectedEvidence = state.accusation.selectedEvidence.includes(id)
      ? state.accusation.selectedEvidence.filter((currentId) => currentId !== id)
      : [...state.accusation.selectedEvidence, id]
    return { accusation: { ...state.accusation, selectedEvidence, feedback: '' } }
  }),
  submitAccusation: () => set((state) => {
    if (state.discoveredEvidence.length !== 8 || !state.timelineUnlocked) {
      return { accusation: { ...state.accusation, feedback: 'The case file is not ready for a final accusation.' } }
    }
    if (!state.accusation.selectedSuspect || !state.accusation.selectedMotive || state.accusation.selectedEvidence.length === 0) {
      return { accusation: { ...state.accusation, feedback: 'Complete the suspect, motive, and evidence chain before submitting.' } }
    }
    if (state.accusation.selectedSuspect !== 'noah') {
      return { accusation: { ...state.accusation, feedback: 'The selected attribution is not supported by the direct contact and recorded confrontation.' } }
    }
    if (state.accusation.selectedMotive !== MOTIVES[0].id) {
      return { accusation: { ...state.accusation, feedback: 'That motive does not account for the dispute captured in the recovered recording.' } }
    }
    if (!DECISE_EVIDENCE.every((id) => state.accusation.selectedEvidence.includes(id))) {
      return { accusation: { ...state.accusation, feedback: 'The submitted records do not yet establish contact, opportunity, and the confrontation together.' } }
    }
    return {
      accusation: { ...state.accusation, feedback: 'The accusation is supported. The evidence chain is consistent.', submitted: true },
      currentChapter: 0,
      chapterFeedback: '',
    }
  }),
  answerChapter: (choiceId) => set((state) => {
    if (!state.accusation.submitted || state.caseClosed) return state
    const chapter = REVELATION_CHAPTERS[state.currentChapter]
    if (!chapter) return state
    if (choiceId !== chapter.correctChoiceId) {
      return { chapterFeedback: 'That explanation goes beyond what these records establish. Reconsider the evidence shown in this chapter.' }
    }
    const alreadyCompleted = state.completedChapters.includes(chapter.number)
    return {
      completedChapters: alreadyCompleted ? state.completedChapters : [...state.completedChapters, chapter.number],
      chapterFeedback: chapter.feedback,
    }
  }),
  moveChapter: (direction) => set((state) => {
    if (!state.accusation.submitted || state.caseClosed) return state
    const nextChapter = state.currentChapter + direction
    if (nextChapter < 0 || nextChapter >= REVELATION_CHAPTERS.length) return state
    if (direction > 0 && !state.completedChapters.includes(REVELATION_CHAPTERS[state.currentChapter].number)) return state
    return { currentChapter: nextChapter, chapterFeedback: '' }
  }),
  closeCase: () => set((state) => {
    const finalChapter = REVELATION_CHAPTERS[REVELATION_CHAPTERS.length - 1]
    if (!state.accusation.submitted || !state.completedChapters.includes(finalChapter.number)) return state
    return { caseClosed: true }
  }),
  resetInvestigation: () => set(() => ({
    ...initialInvestigationState(),
    discoverEvidence: (id) => set((state) => (
      state.discoveredEvidence.includes(id)
        ? state
        : { discoveredEvidence: [...state.discoveredEvidence, id] }
    )),
  })),
}))