import type { EvidenceId } from './evidence'
import type { TimelineAction, TimelineActor } from './timelineOptions'

export type CanonicalTimelineEvent = {
  id: string
  actors: readonly TimelineActor[]
  action: TimelineAction
  time: string
  requiredEvidence: readonly EvidenceId[]
  title: string
  context: string
}

export const CANONICAL_TIMELINE: readonly CanonicalTimelineEvent[] = [
  {
    id: 'mara-visit',
    actors: ['Mara Ellis'],
    action: "Visits Daniel's apartment and argues with him",
    time: '21:40',
    requiredEvidence: ['E2', 'E7'],
    title: 'THE FIRST VISIT',
    context: 'E2 records the planned meeting and tense exchange. E7 independently records the lobby entry and departure.',
  },
  {
    id: 'ethan-visit',
    actors: ['Ethan Reeves'],
    action: "Visits Daniel's apartment and tries to dissuade him from reopening the old theatre incident",
    time: '22:25',
    requiredEvidence: ['E7'],
    title: 'A SECOND VISITOR',
    context: 'E7 places Ethan at the building. E4 is historical context about earlier theatre access, not proof of what happened tonight.',
  },
  {
    id: 'noah-arrival',
    actors: ['Noah Sen'],
    action: 'Arrives at Daniel\'s apartment after Daniel contacts him about the recovered recording',
    time: '23:32',
    requiredEvidence: ['E6', 'E7'],
    title: 'THE LATE ARRIVAL',
    context: 'E6 shows Daniel contacted Noah at 11:18 PM. E7 records Noah entering the building later that night.',
  },
  {
    id: 'noah-confrontation',
    actors: ['Daniel Reeves', 'Noah Sen'],
    action: 'Confronts Daniel about the recovered recording',
    time: '23:47',
    requiredEvidence: ['E1', 'E7', 'E8'],
    title: 'THE FINAL EXCHANGE',
    context: 'E8 captures the argument near 11:47 PM. E1 documents how the scene was initially interpreted; neither record alone explains the full event.',
  },
]

export const CANONICAL_EVENT_ORDER = CANONICAL_TIMELINE.map((event) => event.id)

export const TIMELINE_HINTS = {
  levelOne: 'Compare the visit arrangements and message times with the lobby CCTV record.',
  levelTwo: 'E2 records a planned meeting, E6 contains a later message to Noah, and E7 independently logs building entries. E8 places a conversation near the incident time. E3-E5 concern the older theatre incident, not tonight’s sequence.',
} as const