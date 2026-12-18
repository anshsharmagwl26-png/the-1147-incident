import type { EvidenceId } from './evidence'

export const SUSPECTS = [
  {
    id: 'mara',
    name: 'Mara Ellis',
    description: 'Daniel’s former partner. Her messages show a strained relationship; lobby footage records her departure at 10:05 PM.',
    initials: 'ME',
    accent: 'copper',
  },
  {
    id: 'ethan',
    name: 'Ethan Reeves',
    description: 'Daniel’s brother. The old service-key record connects him to the theatre, and CCTV places his visit earlier that night.',
    initials: 'ER',
    accent: 'blue',
  },
  {
    id: 'noah',
    name: 'Noah Sen',
    description: 'A friend from the theatre group. Daniel’s recovered recording prompted a late-night meeting.',
    initials: 'NS',
    accent: 'amber',
  },
] as const

export type SuspectId = (typeof SUSPECTS)[number]['id']

export const MOTIVES = [
  { id: 'expose-theatre-truth', label: 'Prevent Daniel from exposing the truth about the abandoned theatre incident.' },
  { id: 'financial-disagreement', label: 'A financial disagreement over Daniel’s recent work.' },
  { id: 'relationship-conflict', label: 'A personal relationship conflict that escalated.' },
  { id: 'unrelated-revenge', label: 'Revenge over an unrelated dispute.' },
] as const

export type MotiveId = (typeof MOTIVES)[number]['id']

export type RevelationChapterData = {
  number: number
  title: string
  narration: string
  evidenceIds: readonly EvidenceId[]
  dialogue?: readonly { speaker: string; line: string }[]
  question: string
  choices: readonly { id: string; label: string }[]
  correctChoiceId: string
  feedback: string
}

export const REVELATION_CHAPTERS: readonly RevelationChapterData[] = [
  {
    number: 1,
    title: 'THE FIRST ACCOUNT',
    narration: 'The overturned stool, open archive box and scattered documents led officers to record an apparent fall. But the room was not secured before the first account was made. E1 is the starting interpretation, not a reconstruction of what happened.',
    evidenceIds: ['E1'],
    question: 'What should a detective question first?',
    choices: [
      { id: 'ordinary-fall', label: 'Accept the fall as accidental because the room is disturbed.' },
      { id: 'staged-scene', label: 'Whether the apparent accident scene could have been staged.' },
      { id: 'archive-content', label: 'Assume the open archive box identifies who entered the room.' },
    ],
    correctChoiceId: 'staged-scene',
    feedback: 'E1 documents an apparent fall, not its cause. Keep that first interpretation open while comparing it with the visitor log and the recorder.',
  },
  {
    number: 2,
    title: 'THE FIRST LIE',
    narration: 'The board links E2 with E7: Daniel arranged a brief meeting with Mara, and the lobby log records her arrival and departure. The records place her visit earlier in the night, not near the 11:47 recording.',
    evidenceIds: ['E2', 'E7'],
    question: 'What does the combined record support?',
    choices: [
      { id: 'mara-concealed-visit', label: 'Mara concealed a visit, then left before the later confrontation.' },
      { id: 'mara-present-late', label: 'Mara remained in the apartment at the time of the recording.' },
      { id: 'mara-caused-fall', label: 'Mara’s argument proves she caused Daniel’s fall.' },
    ],
    correctChoiceId: 'mara-concealed-visit',
    feedback: 'The two records corroborate Mara’s visit and bound it to an earlier part of the evening. A strained exchange is not evidence that she was present at 11:47.',
  },
  {
    number: 3,
    title: 'THE BURIED PAST',
    narration: 'E3 records that the Orpheum upper gallery was closed for safety repairs. E4 places Ethan Reeves on the service-key ledger. In E5, the group’s voices and Noah’s words survive between damaged sections. Together they point to a dangerous past the group wanted kept quiet, though the fragment does not preserve the full event.',
    evidenceIds: ['E3', 'E4', 'E5'],
    dialogue: [
      { speaker: 'DETECTIVE', line: 'The ledger puts Ethan at the theatre. The fragment puts all four voices there.' },
      { speaker: 'DETECTIVE', line: 'Noah says, “Move closer.” The damaged tape cannot establish what followed or what he knew about the unsafe gallery.' },
    ],
    question: 'What can the historical evidence establish without overstating it?',
    choices: [
      { id: 'old-murder-plan', label: 'Noah planned to kill Daniel at the theatre.' },
      { id: 'concealed-accident', label: 'The fragment points to a dangerous theatre incident kept quiet, giving Noah a possible motive to fear its return.' },
      { id: 'ethan-present-tonight', label: 'Ethan’s old key record proves he was present during tonight’s confrontation.' },
    ],
    correctChoiceId: 'concealed-accident',
    feedback: 'The three records support a concealed, dangerous incident and a reason to fear its return. They do not prove an intentional attack or establish tonight’s events.',
  },
  {
    number: 4,
    title: 'THE MESSAGE AT 11:18',
    narration: 'Now the past reaches the present. E6 is a direct message from Daniel to Noah at 11:18 PM: he has recovered the recording and wants to talk. It establishes contact and context, not Noah’s location at that minute.',
    evidenceIds: ['E6'],
    question: 'What does Daniel’s message connect?',
    choices: [
      { id: 'noah-contact', label: 'The recovered recording to a direct reason for Noah to come to the apartment.' },
      { id: 'noah-alibi', label: 'Noah’s message to proof that he was already inside at 11:18 PM.' },
      { id: 'mara-message', label: 'The old theatre recording to Mara’s later departure.' },
    ],
    correctChoiceId: 'noah-contact',
    feedback: 'E6 establishes why Daniel contacted Noah. The lobby log, not the message, is what places Noah at the building later.',
  },
  {
    number: 5,
    title: '11:47 PM',
    narration: 'E7 places Noah inside the building from 11:32 to 11:54 PM. Within that window, E8 records Daniel and Noah arguing about the recovered tape at approximately 11:47. The recording ends at a disturbance and impact.',
    evidenceIds: ['E7', 'E8'],
    dialogue: [
      { speaker: 'DANIEL', line: '“You told us that recording was gone.”' },
      { speaker: 'NOAH', line: '“You promised you wouldn’t bring it back.”' },
      { speaker: 'DANIEL', line: '“People deserve to know.”' },
      { speaker: 'RECORDING', line: '[DISTURBANCE] [IMPACT] · recording ends' },
    ],
    question: 'What do these records establish together?',
    choices: [
      { id: 'noah-opportunity', label: 'Noah was present during the critical period, and the recording ties him to the dispute.' },
      { id: 'planned-murder', label: 'Noah arrived with a premeditated plan to kill Daniel.' },
      { id: 'exact-mechanism', label: 'The recording identifies exactly what caused the impact or what happened afterward.' },
    ],
    correctChoiceId: 'noah-opportunity',
    feedback: 'The log and recorder establish opportunity and a confrontation. Neither identifies the cause of the impact or the physical sequence after it.',
  },
  {
    number: 6,
    title: 'THE FINAL DEDUCTION',
    narration: 'Return to the first report. E1 records an apparent fall, but it was written before the scene was secured. The board’s three deductions, Daniel’s message, Noah’s visitor window, and the 11:47 exchange form a stronger account of why Noah was there and what they argued about. They still do not reveal exactly what happened after the impact.',
    evidenceIds: ['E1', 'E5', 'E6', 'E7', 'E8'],
    dialogue: [
      { speaker: 'DETECTIVE', line: 'The records establish Noah’s motive to keep the old incident from being exposed, his presence, and his argument with Daniel.' },
      { speaker: 'DETECTIVE', line: 'They strongly implicate Noah in the events surrounding Daniel’s death. They do not establish a push, the cause of the impact, or what happened after the recorder stopped.' },
    ],
    question: 'Which account best fits the complete evidence chain?',
    choices: [
      { id: 'premeditated', label: 'The records prove Noah planned a killing and staged the scene.' },
      { id: 'supported-inference', label: 'Noah is most strongly implicated by motive, opportunity, and the confrontation; the physical cause remains unproven.' },
      { id: 'unrelated-fall', label: 'The argument can be ruled out as unrelated to Daniel’s death.' },
    ],
    correctChoiceId: 'supported-inference',
    feedback: 'That is the strongest conclusion this file supports. Noah is implicated by the connected records, but the recording ends before it can establish the physical cause of Daniel’s death.',
  },
]

export const FINAL_ACCOUNT = 'The records establish that Daniel recovered the theatre recording and contacted Noah. Noah was in the building during the critical period, and E8 captures their argument about the recording near 11:47 PM before a disturbance and impact. Together with the concealed theatre incident, these facts make Noah the person most strongly implicated. The available evidence does not establish exactly what happened physically after the recording began to fail.'

export const DECISE_EVIDENCE: readonly EvidenceId[] = ['E5', 'E6', 'E7', 'E8']