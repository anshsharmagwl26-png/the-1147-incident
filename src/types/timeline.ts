import type { EvidenceId } from '../data/evidence'
import type { TimelineAction, TimelineActor } from '../data/timelineOptions'

export type TimelineEventStatus = 'INCOMPLETE' | 'PROPOSED' | 'SUPPORTED' | 'CONTRADICTED'
export type TimelineSubmissionStatus = 'unsubmitted' | 'incorrect' | 'correct'

export type TimelineEvent = {
  id: string
  label: string
  actor: TimelineActor | ''
  action: TimelineAction | ''
  time: string
  placed: boolean
  evidenceIds: EvidenceId[]
  status: TimelineEventStatus
  feedback: string
  matchedEventId?: string
}

export type TimelineSubmission = {
  status: TimelineSubmissionStatus
  feedback: string
  outOfOrderCards: number[]
}
