import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { EVIDENCE, type EvidenceId } from '../data/evidence'
import {
  getDraftEventStatus,
  minutesToTimelineString,
  parseTimelineTime,
  TIMELINE_END_MINUTES,
  TIMELINE_START_MINUTES,
  validateTimelineEvent as evaluateTimelineEvent,
  validateTimelineOrder,
} from '../utils/timelineValidation'
import type { TimelineEvent, TimelineSubmission } from '../types/timeline'
import { CANONICAL_TIMELINE } from '../data/timelineAnswerKey'
import { TIMELINE_ACTORS, UNRESOLVED_MOMENTS, type TimelineActor } from '../data/timelineOptions'
import { DECISE_EVIDENCE, MOTIVES, REVELATION_CHAPTERS, SUSPECTS } from '../data/caseResolution'
import type { MotiveId, SuspectId } from '../data/caseResolution'
import type { BoardConnection, BoardFeedback, BoardNodeId, BoardPosition } from '../types/evidenceBoard'
import { createInitialBoardPositions, evaluateBoardPair, evaluateNewConnection, makeConnectionId } from '../utils/evidenceBoard'

const INVESTIGATION_STORAGE_KEY = 'the-1147-incident-investigation'
const INVESTIGATION_STORAGE_VERSION = 2

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value)
    } catch {
      // Storage may be disabled or full; the in-memory investigation still works.
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name)
    } catch {
      // Storage may be unavailable.
    }
  },
}

const emptyTimelineSubmission = (): TimelineSubmission => ({
  status: 'unsubmitted',
  feedback: '',
  outOfOrderCards: [],
})

function createInitialTimelineEvents(): TimelineEvent[] {
  return UNRESOLVED_MOMENTS.map((moment) => {
    const canonical = CANONICAL_TIMELINE.find((item) => item.id === moment.id)
    return {
      id: moment.id,
      label: moment.label,
      actors: [],
      action: canonical?.action ?? '',
      time: '',
      placed: false,
      evidenceIds: [],
      status: 'INCOMPLETE',
      feedback: '',
    }
  })
}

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
  boardPositions: Record<BoardNodeId, BoardPosition>
  boardConnections: BoardConnection[]
  boardFeedback: BoardFeedback
  moveBoardNode: (id: BoardNodeId, position: BoardPosition) => void
  connectBoardNodes: (from: BoardNodeId, to: BoardNodeId) => void
  removeBoardConnection: (id: string) => void
  setBoardFeedback: (feedback: BoardFeedback) => void
  resetBoardLayout: () => void
  timelineEvents: TimelineEvent[]
  timelineSubmission: TimelineSubmission
  timelineUnlocked: boolean
  nextTimelineEventId: number
  accusation: AccusationState
  completedChapters: number[]
  currentChapter: number
  chapterFeedback: string
  caseClosed: boolean
  placeTimelineEvent: (id: string, time: string) => void
  setTimelineEventActors: (id: string, actors: TimelineActor[]) => void
  unplaceTimelineEvent: (id: string) => void
  adjustTimelineEventTime: (id: string, deltaMinutes: number) => void
  attachTimelineEvidence: (id: string, evidenceId: EvidenceId) => void
  removeTimelineEvidence: (id: string, evidenceId: EvidenceId) => void
  toggleTimelineEvidence: (id: string, evidenceId: EvidenceId) => void
  validateTimelineEvent: (id: string) => void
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

type PersistedTimelineEvent = Pick<TimelineEvent, 'id' | 'actors' | 'time' | 'placed' | 'evidenceIds'>
type PersistedAccusation = Pick<AccusationState, 'selectedSuspect' | 'selectedMotive' | 'selectedEvidence' | 'submitted'>
type PersistedInvestigationState = {
  discoveredEvidence: EvidenceId[]
  boardPositions: Record<BoardNodeId, BoardPosition>
  boardConnections: BoardConnection[]
  timelineEvents: PersistedTimelineEvent[]
  timelineUnlocked: boolean
  accusation: PersistedAccusation
  completedChapters: number[]
  currentChapter: number
  caseClosed: boolean
}

const initialBoardFeedback = (): BoardFeedback => ({
  status: 'neutral',
  message: 'Drag cards to organize the case. Drag from one pin to another to link records.',
})

const initialInvestigationState = () => ({
  discoveredEvidence: [],
  boardPositions: createInitialBoardPositions(),
  boardConnections: [],
  boardFeedback: initialBoardFeedback(),
  timelineEvents: createInitialTimelineEvents(),
  timelineSubmission: emptyTimelineSubmission(),
  timelineUnlocked: false,
  nextTimelineEventId: 1,
  ...initialProgress(),
})

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isEvidenceId(value: unknown): value is EvidenceId {
  return typeof value === 'string' && EVIDENCE.some((item) => item.id === value)
}

function isTimelineActor(value: unknown): value is TimelineActor {
  return typeof value === 'string' && TIMELINE_ACTORS.includes(value as TimelineActor)
}

function restorePersistedState(persisted: unknown, current: InvestigationState): InvestigationState {
  if (!isRecord(persisted) || ![
    'discoveredEvidence', 'boardPositions', 'boardConnections', 'timelineEvents',
    'timelineUnlocked', 'accusation', 'completedChapters', 'currentChapter', 'caseClosed',
  ].some((key) => key in persisted)) {
    safeStorage.removeItem(INVESTIGATION_STORAGE_KEY)
    return current
  }

  const discoveredEvidence = Array.isArray(persisted.discoveredEvidence)
    ? [...new Set(persisted.discoveredEvidence.filter(isEvidenceId))]
    : []
  const discoveredSet = new Set(discoveredEvidence)
  const initialPositions = createInitialBoardPositions()
  const positions = isRecord(persisted.boardPositions) ? persisted.boardPositions : {}
  const boardPositions = { ...initialPositions }
  for (const id of Object.keys(initialPositions) as BoardNodeId[]) {
    const position = positions[id]
    if (!isRecord(position) || typeof position.x !== 'number' || typeof position.y !== 'number') continue
    if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) continue
    boardPositions[id] = {
      x: clampNormalized(position.x, 0.06, 0.94),
      y: clampNormalized(position.y, 0.08, 0.92),
    }
  }

  const validNodes = new Set(Object.keys(initialPositions))
  const boardConnections: BoardConnection[] = []
  const connectionIds = new Set<string>()
  if (Array.isArray(persisted.boardConnections)) {
    for (const value of persisted.boardConnections) {
      if (!isRecord(value) || typeof value.from !== 'string' || typeof value.to !== 'string') continue
      if (!validNodes.has(value.from) || !validNodes.has(value.to) || value.from === value.to) continue
      if (!value.from.startsWith('suspect:') && !discoveredSet.has(value.from as EvidenceId)) continue
      if (!value.to.startsWith('suspect:') && !discoveredSet.has(value.to as EvidenceId)) continue
      const id = makeConnectionId(value.from as BoardNodeId, value.to as BoardNodeId)
      if (connectionIds.has(id)) continue
      connectionIds.add(id)
      const evaluated = evaluateBoardPair(value.from as BoardNodeId, value.to as BoardNodeId)
      boardConnections.push({ id, from: value.from as BoardNodeId, to: value.to as BoardNodeId, ...evaluated })
    }
  }

  const savedEvents = Array.isArray(persisted.timelineEvents) ? persisted.timelineEvents : []
  const timelineEvents = createInitialTimelineEvents().map((initialEvent) => {
    const savedEvent = savedEvents.find((value) => isRecord(value) && value.id === initialEvent.id)
    const time = isRecord(savedEvent) && typeof savedEvent.time === 'string' ? savedEvent.time : ''
    const minutes = parseTimelineTime(time)
    const placed = isRecord(savedEvent)
      && savedEvent.placed === true
      && minutes !== undefined
      && minutes >= TIMELINE_START_MINUTES
      && minutes <= TIMELINE_END_MINUTES
    const evidenceIds = isRecord(savedEvent) && Array.isArray(savedEvent.evidenceIds)
      ? [...new Set(savedEvent.evidenceIds.filter(isEvidenceId).filter((id) => discoveredSet.has(id)))]
      : []
    const actors = isRecord(savedEvent) && Array.isArray(savedEvent.actors)
      ? [...new Set(savedEvent.actors.filter(isTimelineActor))]
      : []
    const restored = { ...initialEvent, actors, time: placed ? time : '', placed, evidenceIds }
    const result = placed ? evaluateTimelineEvent(restored) : undefined
    return {
      ...restored,
      status: result?.status ?? 'INCOMPLETE',
      feedback: '',
      matchedEventId: result?.matchedEventId,
    }
  })

  const savedAccusation = isRecord(persisted.accusation) ? persisted.accusation : {}
  const selectedSuspect = SUSPECTS.some((suspect) => suspect.id === savedAccusation.selectedSuspect)
    ? savedAccusation.selectedSuspect as SuspectId
    : null
  const selectedMotive = MOTIVES.some((motive) => motive.id === savedAccusation.selectedMotive)
    ? savedAccusation.selectedMotive as MotiveId
    : null
  const selectedEvidence = Array.isArray(savedAccusation.selectedEvidence)
    ? [...new Set(savedAccusation.selectedEvidence.filter(isEvidenceId).filter((id) => discoveredSet.has(id)))]
    : []
  const timelineUnlocked = persisted.timelineUnlocked === true
  const accusationSubmitted = savedAccusation.submitted === true
    && timelineUnlocked
    && selectedSuspect === 'noah'
    && selectedMotive === MOTIVES[0].id
    && DECISE_EVIDENCE.every((id) => selectedEvidence.includes(id))
  const completedChapters = Array.isArray(persisted.completedChapters)
    ? [...new Set(persisted.completedChapters.filter((chapter): chapter is number => (
      typeof chapter === 'number'
      && Number.isInteger(chapter)
      && REVELATION_CHAPTERS.some((item) => item.number === chapter)
    )))]
    : []
  const currentChapter = typeof persisted.currentChapter === 'number'
    && Number.isInteger(persisted.currentChapter)
    && persisted.currentChapter >= 0
    && persisted.currentChapter < REVELATION_CHAPTERS.length
    ? persisted.currentChapter
    : 0
  const caseClosed = persisted.caseClosed === true
    && accusationSubmitted
    && completedChapters.includes(REVELATION_CHAPTERS[REVELATION_CHAPTERS.length - 1].number)

  return {
    ...current,
    discoveredEvidence,
    boardPositions,
    boardConnections,
    boardFeedback: initialBoardFeedback(),
    timelineEvents,
    timelineSubmission: {
      status: timelineUnlocked ? 'correct' : 'unsubmitted',
      feedback: '',
      outOfOrderCards: [],
    },
    timelineUnlocked,
    accusation: {
      selectedSuspect,
      selectedMotive,
      selectedEvidence,
      feedback: '',
      submitted: accusationSubmitted,
    },
    completedChapters,
    currentChapter,
    chapterFeedback: '',
    caseClosed,
  }
}

const clampNormalized = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export const useInvestigationStore = create<InvestigationState>()(persist((set) => ({
  ...initialInvestigationState(),
  discoverEvidence: (id) => set((state) => (
    state.discoveredEvidence.includes(id)
      ? state
      : { discoveredEvidence: [...state.discoveredEvidence, id] }
  )),
  moveBoardNode: (id, position) => set((state) => ({
    boardPositions: {
      ...state.boardPositions,
      [id]: {
        x: clampNormalized(position.x, 0.06, 0.94),
        y: clampNormalized(position.y, 0.08, 0.92),
      },
    },
  })),
  connectBoardNodes: (from, to) => set((state) => {
    if (from === to) return state
    const connectionId = makeConnectionId(from, to)
    const existing = state.boardConnections.find((item) => item.id === connectionId)
    if (existing) {
      return {
        boardFeedback: {
          status: existing.status === 'contradicted' ? 'contradicted' : 'corroborated',
          message: existing.message,
        },
      }
    }
    const { connection, feedback } = evaluateNewConnection(from, to, state.boardConnections)
    return {
      boardConnections: [...state.boardConnections, connection],
      boardFeedback: feedback,
    }
  }),
  removeBoardConnection: (id) => set((state) => {
    const nextConnections = state.boardConnections.filter((item) => item.id !== id)
    if (nextConnections.length === state.boardConnections.length) return state
    return {
      boardConnections: nextConnections,
      boardFeedback: {
        status: 'neutral',
        message: 'Thread removed from the board.',
      },
    }
  }),
  setBoardFeedback: (feedback) => set({ boardFeedback: feedback }),
  resetBoardLayout: () => set({
    boardPositions: createInitialBoardPositions(),
    boardFeedback: {
      status: 'neutral',
      message: 'Board layout restored. Existing threads preserved.',
    },
  }),
  placeTimelineEvent: (id, time) => set((state) => ({
    timelineEvents: state.timelineEvents.map((event) => {
      if (event.id !== id) return event
      const updated: TimelineEvent = { ...event, time, placed: true }
      return {
        ...updated,
        status: getDraftEventStatus(updated),
        feedback: '',
        matchedEventId: undefined,
      }
    }),
    timelineSubmission: emptyTimelineSubmission(),
  })),
  setTimelineEventActors: (id, actors) => set((state) => ({
    timelineEvents: state.timelineEvents.map((event) => {
      if (event.id !== id) return event
      const updated: TimelineEvent = { ...event, actors: [...new Set(actors)] }
      return {
        ...updated,
        status: getDraftEventStatus(updated),
        feedback: '',
        matchedEventId: undefined,
      }
    }),
    timelineSubmission: emptyTimelineSubmission(),
  })),
  unplaceTimelineEvent: (id) => set((state) => ({
    timelineEvents: state.timelineEvents.map((event) => (
      event.id !== id
        ? event
        : {
          ...event,
          time: '',
          placed: false,
          status: 'INCOMPLETE',
          feedback: '',
          matchedEventId: undefined,
        }
    )),
    timelineSubmission: emptyTimelineSubmission(),
  })),
  adjustTimelineEventTime: (id, deltaMinutes) => set((state) => ({
    timelineEvents: state.timelineEvents.map((event) => {
      if (event.id !== id || !event.placed) return event
      const currentMinutes = parseTimelineTime(event.time)
      if (currentMinutes === undefined) return event
      const nextTime = minutesToTimelineString(currentMinutes + deltaMinutes)
      if (nextTime === event.time) return event
      const updated: TimelineEvent = { ...event, time: nextTime }
      return {
        ...updated,
        status: getDraftEventStatus(updated),
        feedback: '',
        matchedEventId: undefined,
      }
    }),
    timelineSubmission: emptyTimelineSubmission(),
  })),
  attachTimelineEvidence: (id, evidenceId) => set((state) => {
    if (!state.discoveredEvidence.includes(evidenceId)) return state
    return {
      timelineEvents: state.timelineEvents.map((event) => {
        if (event.id !== id || event.evidenceIds.includes(evidenceId)) return event
        const updated: TimelineEvent = { ...event, evidenceIds: [...event.evidenceIds, evidenceId] }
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
  removeTimelineEvidence: (id, evidenceId) => set((state) => ({
    timelineEvents: state.timelineEvents.map((event) => {
      if (event.id !== id || !event.evidenceIds.includes(evidenceId)) return event
      const updated: TimelineEvent = {
        ...event,
        evidenceIds: event.evidenceIds.filter((currentId) => currentId !== evidenceId),
      }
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
        const updated: TimelineEvent = { ...event, evidenceIds }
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
  submitTimeline: () => set((state) => {
    const evaluatedEvents = state.timelineEvents.map((event) => {
      if (!event.placed) {
        return {
          ...event,
          status: 'INCOMPLETE' as const,
          feedback: '',
          matchedEventId: undefined,
        }
      }
      const result = evaluateTimelineEvent(event)
      return {
        ...event,
        status: result.status,
        feedback: result.feedback,
        matchedEventId: result.matchedEventId,
      }
    })

    if (evaluatedEvents.some((event) => !event.placed)) {
      return {
        timelineEvents: evaluatedEvents,
        timelineSubmission: {
          status: 'incorrect',
          feedback: 'Place all four unresolved moments onto the night track before submitting.',
          outOfOrderCards: [],
        },
      }
    }

    const sortedPlaced = [...evaluatedEvents].sort((a, b) => {
      const timeA = parseTimelineTime(a.time) ?? Number.MAX_SAFE_INTEGER
      const timeB = parseTimelineTime(b.time) ?? Number.MAX_SAFE_INTEGER
      return timeA - timeB
    })

    if (evaluatedEvents.some((event) => event.status !== 'SUPPORTED')) {
      const unsupportedEvent = evaluatedEvents.find((event) => event.status !== 'SUPPORTED')
      return {
        timelineEvents: evaluatedEvents,
        timelineSubmission: {
          status: 'incorrect',
          feedback: unsupportedEvent
            ? `${unsupportedEvent.label}: ${unsupportedEvent.feedback}`
            : 'One or more moments conflict with the collected records.',
          outOfOrderCards: [],
        },
      }
    }

    const result = validateTimelineOrder(sortedPlaced)
    return {
      timelineEvents: evaluatedEvents,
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
      return { accusation: { ...state.accusation, feedback: 'The visitor log and recorded exchange place Noah, not the selected suspect, in the critical window.' } }
    }
    if (state.accusation.selectedMotive !== MOTIVES[0].id) {
      return { accusation: { ...state.accusation, feedback: 'That motive does not account for the dispute captured in the recovered recording.' } }
    }
    if (!DECISE_EVIDENCE.every((id) => state.accusation.selectedEvidence.includes(id))) {
      return { accusation: { ...state.accusation, feedback: 'Include the historical recording and the present-night records that establish contact, opportunity, and confrontation.' } }
    }
    return {
      accusation: { ...state.accusation, feedback: 'Strongest supported attribution: Noah. The record establishes motive context, presence, and confrontation, but not the physical cause of death.', submitted: true },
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
  resetInvestigation: () => {
    set(() => initialInvestigationState())
    safeStorage.removeItem(INVESTIGATION_STORAGE_KEY)
  },
}), {
  name: INVESTIGATION_STORAGE_KEY,
  version: INVESTIGATION_STORAGE_VERSION,
  storage: createJSONStorage(() => safeStorage),
  partialize: (state): PersistedInvestigationState => ({
    discoveredEvidence: state.discoveredEvidence,
    boardPositions: state.boardPositions,
    boardConnections: state.boardConnections,
    timelineEvents: state.timelineEvents.map(({ id, actors, time, placed, evidenceIds }) => ({
      id,
      actors,
      time,
      placed,
      evidenceIds,
    })),
    timelineUnlocked: state.timelineUnlocked,
    accusation: {
      selectedSuspect: state.accusation.selectedSuspect,
      selectedMotive: state.accusation.selectedMotive,
      selectedEvidence: state.accusation.selectedEvidence,
      submitted: state.accusation.submitted,
    },
    completedChapters: state.completedChapters,
    currentChapter: state.currentChapter,
    caseClosed: state.caseClosed,
  }),
  migrate: (persistedState, version) => {
    if (version === 1 && isRecord(persistedState)) {
      return {
        ...persistedState,
        timelineEvents: [],
        timelineUnlocked: false,
        accusation: {
          selectedSuspect: null,
          selectedMotive: null,
          selectedEvidence: [],
          submitted: false,
        },
        completedChapters: [],
        currentChapter: 0,
        caseClosed: false,
      } as unknown as PersistedInvestigationState
    }
    safeStorage.removeItem(INVESTIGATION_STORAGE_KEY)
    return {} as PersistedInvestigationState
  },
  merge: (persistedState, currentState) => restorePersistedState(persistedState, currentState),
  onRehydrateStorage: () => (_state, error) => {
    if (error) safeStorage.removeItem(INVESTIGATION_STORAGE_KEY)
  },
}))