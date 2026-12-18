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
    title: "THE ACCIDENT THAT WASN'T",
    narration: 'The overturned stool, open archive box and scattered documents initially suggest Daniel fell while retrieving something from a high shelf. But the apparent accident does not explain the complete sequence of events.',
    evidenceIds: ['E1'],
    question: 'What should a detective question first?',
    choices: [
      { id: 'ordinary-fall', label: 'Accept the fall as accidental because the room is disturbed.' },
      { id: 'staged-scene', label: 'Whether the apparent accident scene could have been staged.' },
      { id: 'archive-content', label: 'Assume the open archive box identifies who entered the room.' },
    ],
    correctChoiceId: 'staged-scene',
    feedback: 'The arrangement raises a question; E1 alone does not prove murder. The scene must be compared with the visitor record and later recording.',
  },
  {
    number: 2,
    title: 'THE FIRST LIE',
    narration: 'Mara denied visiting Daniel that night. Her messages and the lobby footage establish that she did visit, but she left well before the fatal confrontation.',
    evidenceIds: ['E2', 'E7'],
    question: 'What does the combined record support?',
    choices: [
      { id: 'mara-concealed-visit', label: 'Mara concealed a visit, then left before the later confrontation.' },
      { id: 'mara-present-late', label: 'Mara remained in the apartment at the time of the recording.' },
      { id: 'mara-caused-fall', label: 'Mara’s argument proves she caused Daniel’s fall.' },
    ],
    correctChoiceId: 'mara-concealed-visit',
    feedback: 'The message and lobby times establish a concealed visit, not her presence at the fatal confrontation.',
  },
  {
    number: 3,
    title: 'THE BURIED PAST',
    narration: 'Four years earlier, the group entered an abandoned theatre. The maintenance notice reveals the upper gallery’s danger. The service-key record connects Ethan to the unauthorized entry. The partial recording exposes the group’s concealed account of the accident.',
    evidenceIds: ['E3', 'E4', 'E5'],
    dialogue: [
      { speaker: 'DETECTIVE', line: 'Noah encouraged Daniel to move closer to the gallery railing.' },
      { speaker: 'DETECTIVE', line: 'The recording does not establish that Noah knew the railing was unsafe. The old accident was not an intentional murder attempt.' },
    ],
    question: 'What can the historical evidence establish without overstating it?',
    choices: [
      { id: 'old-murder-plan', label: 'Noah planned to kill Daniel at the theatre.' },
      { id: 'concealed-accident', label: 'The group concealed a dangerous accident, giving Noah a reason to fear the recording’s exposure.' },
      { id: 'ethan-present-tonight', label: 'Ethan’s old key record proves he was present during tonight’s confrontation.' },
    ],
    correctChoiceId: 'concealed-accident',
    feedback: 'The old recording establishes a concealed past and a possible motive. It does not prove a planned attack then or identify who was present tonight.',
  },
  {
    number: 4,
    title: 'THE MESSAGE AT 11:18',
    narration: 'Daniel had recovered the missing recording. At 11:18 PM, he specifically contacted Noah and asked to speak.',
    evidenceIds: ['E6'],
    question: 'What does Daniel’s message connect?',
    choices: [
      { id: 'noah-contact', label: 'The recovered recording to a direct reason for Noah to come to the apartment.' },
      { id: 'noah-alibi', label: 'Noah’s message to proof that he was already inside at 11:18 PM.' },
      { id: 'mara-message', label: 'The old theatre recording to Mara’s later departure.' },
    ],
    correctChoiceId: 'noah-contact',
    feedback: 'The message establishes contact and context. CCTV is needed to place Noah at the building.',
  },
  {
    number: 5,
    title: '11:47 PM',
    narration: 'Lobby CCTV shows Noah entering at 11:32 PM and leaving at 11:54 PM. Daniel’s voice recorder captures their confrontation around 11:47 PM.',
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
      { id: 'exact-mechanism', label: 'The recording identifies exactly how Daniel received his fatal injury.' },
    ],
    correctChoiceId: 'noah-opportunity',
    feedback: 'The log establishes opportunity and the recorder captures the dispute. The recording ends before it identifies the precise cause of the impact.',
  },
  {
    number: 6,
    title: 'THE FINAL DEDUCTION',
    narration: 'The pieces now meet: a concealed theatre accident, Daniel’s recovered recording, his message to Noah, Noah’s late visit, and the argument at 11:47. The first report described the room as an accident scene, but the timeline shows what happened before the scene was found.',
    evidenceIds: ['E1', 'E5', 'E6', 'E7', 'E8'],
    dialogue: [
      { speaker: 'DETECTIVE', line: 'Noah wanted Daniel to keep the recording buried. He did not arrive planning a murder.' },
      { speaker: 'DETECTIVE', line: 'The argument escalated. Noah pushed Daniel; the fall caused a fatal head injury. Then he staged the room to resemble an accident.' },
    ],
    question: 'Which account best fits the complete evidence chain?',
    choices: [
      { id: 'premeditated', label: 'Noah planned the murder before arriving and staged the scene exactly as intended.' },
      { id: 'escalation-and-staging', label: 'The confrontation escalated; Noah pushed Daniel, then staged the fatal fall as an accident.' },
      { id: 'unrelated-fall', label: 'Daniel fell accidentally, and the argument was unrelated to the injury.' },
    ],
    correctChoiceId: 'escalation-and-staging',
    feedback: 'The records support an escalation, not a preplanned killing. The confrontation, impact, and staged scene complete the present-night sequence.',
  },
]

export const FINAL_ACCOUNT = 'Daniel recovered the missing theatre recording and contacted Noah. When they confronted each other at 11:47 PM, Noah tried to stop Daniel from exposing the group’s concealed past. The argument escalated; Noah pushed Daniel, who suffered a fatal head injury. Noah then staged the apartment to resemble an accident and left before midnight.'

export const DECISE_EVIDENCE: readonly EvidenceId[] = ['E6', 'E7', 'E8']