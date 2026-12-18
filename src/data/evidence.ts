export type EvidenceId = 'E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E6' | 'E7' | 'E8'
export type EvidenceArea = 'ENTRY HALLWAY' | 'LIVING ROOM' | 'STUDY'
export type EvidenceCategory = 'SCENE REPORT' | 'DIGITAL MESSAGE' | 'ARCHIVAL RECORD' | 'AUDIO RECORDING' | 'SURVEILLANCE'
export type EvidenceVisual = 'report' | 'phone' | 'notice' | 'key-record' | 'tape' | 'message' | 'cctv' | 'recorder'

export type EvidenceItem = {
  id: EvidenceId
  title: string
  category: EvidenceCategory
  location: EvidenceArea
  description: string
  content?: string[]
  visual: EvidenceVisual
  position: { x: number; y: number }
}

export const EVIDENCE: readonly EvidenceItem[] = [
  {
    id: 'E1',
    title: 'CRIME-SCENE REPORT',
    category: 'SCENE REPORT',
    location: 'LIVING ROOM',
    description: 'The responding officers recorded an apparent accidental fall. Their initial account focuses on the room as it was found, but notes that the scene was not secured until after the building concierge called for assistance.',
    content: [
      'OBSERVED: overturned stool near the east side of the room.',
      'OBSERVED: archive box open; papers scattered across the floor.',
      'INITIAL ASSESSMENT: injuries consistent with a fall. No further determination recorded in the first response summary.',
    ],
    visual: 'report',
    position: { x: 600, y: 500 },
  },
  {
    id: 'E2',
    title: "DANIEL'S PHONE",
    category: 'DIGITAL MESSAGE',
    location: 'LIVING ROOM',
    description: 'Daniel’s phone was found beside the couch. The message thread with Mara places her at the apartment that evening and shows the conversation becoming strained.',
    content: [
      'MARA · 9:34 PM: I can come by. We should talk in person.',
      'DANIEL · 9:36 PM: 9:40. Keep it brief.',
      'MARA · 9:38 PM: You always say that when you have already made up your mind.',
      'MARA · 10:03 PM: I am leaving. This is not over.',
    ],
    visual: 'phone',
    position: { x: 1050, y: 390 },
  },
  {
    id: 'E3',
    title: 'THEATRE MAINTENANCE NOTICE',
    category: 'ARCHIVAL RECORD',
    location: 'STUDY',
    description: 'A faded facilities notice from the abandoned Orpheum Theatre. The notice predates the reported incident and documents a safety restriction in the upper gallery.',
    content: [
      'ORPHEUM THEATRE · FACILITIES NOTICE',
      'UPPER GALLERY CLOSED UNTIL FURTHER NOTICE.',
      'Railing inspection and repairs required before public access is restored.',
    ],
    visual: 'notice',
    position: { x: 1370, y: 470 },
  },
  {
    id: 'E4',
    title: 'SERVICE-KEY RECORD',
    category: 'ARCHIVAL RECORD',
    location: 'STUDY',
    description: 'An archived access ledger from the theatre. One entry records Ethan arranging use of a service key four years ago. The ledger records access, not what happened inside.',
    content: [
      'ORPHEUM THEATRE · SERVICE ACCESS LOG',
      'DATE: 14 OCT / FOUR YEARS PRIOR',
      'REQUESTED BY: ETHAN REEVES',
      'ACCESS: SERVICE KEY · APPROVED',
    ],
    visual: 'key-record',
    position: { x: 1480, y: 590 },
  },
  {
    id: 'E5',
    title: 'PARTIAL THEATRE RECORDING',
    category: 'AUDIO RECORDING',
    location: 'STUDY',
    description: 'A damaged recording recovered from Daniel’s archive. Several sections are missing. The surviving fragments corroborate who was present and preserve part of a tense exchange, but do not establish what happened afterward.',
    content: [
      'FRAGMENT 01 · Voices identified as Daniel, Mara, Ethan and Noah. Background acoustics are consistent with a large interior space.',
      'FRAGMENT 02 · Argument partly obscured by static. Noah: “Move closer. You can see the whole gallery from there.”',
      'FRAGMENT 03 · Metallic sound, followed by an impact. An unidentified voice: “We can’t tell them about upstairs.”',
      'NOTE: recording is incomplete. No reliable sequence survives between fragments.',
    ],
    visual: 'tape',
    position: { x: 1660, y: 455 },
  },
  {
    id: 'E6',
    title: "DANIEL'S MESSAGE TO NOAH",
    category: 'DIGITAL MESSAGE',
    location: 'STUDY',
    description: 'A message from Daniel to Noah sent shortly before midnight. The recovered message contains no reply.',
    content: [
      'SENT · 11:18 PM',
      'TO: NOAH',
      '“I recovered the recording. We need to talk tonight.”',
      'DELIVERY STATUS: delivered · reply not found',
    ],
    visual: 'message',
    position: { x: 1640, y: 650 },
  },
  {
    id: 'E7',
    title: 'LOBBY CCTV RECORD',
    category: 'SURVEILLANCE',
    location: 'ENTRY HALLWAY',
    description: 'A printed summary transcribed from the building lobby camera. The times establish recorded arrivals and departures, but the camera does not show what took place inside the apartment.',
    content: [
      'LOBBY CAMERA · VISITOR LOG',
      'MARA · ENTERED 9:40 PM · LEFT 10:05 PM',
      'ETHAN · ENTERED 10:25 PM · LEFT 10:46 PM',
      'NOAH · ENTERED 11:32 PM · LEFT 11:54 PM',
      'SOURCE: concierge transcription · camera clock checked against building system',
    ],
    visual: 'cctv',
    position: { x: 280, y: 720 },
  },
  {
    id: 'E8',
    title: "DANIEL'S VOICE RECORDER",
    category: 'AUDIO RECORDING',
    location: 'STUDY',
    description: 'A short recording from approximately 11:47 PM. It captures a conversation about the recovered theatre recording before a sudden disturbance and impact. The device does not identify what caused either sound.',
    content: [
      'APPROX. 11:47 PM · TRANSCRIPT',
      'DANIEL: “You told us that recording was gone.”',
      'NOAH: “You promised you wouldn’t bring it back.”',
      'DANIEL: “People deserve to know.”',
      '[DISTURBANCE] [IMPACT] · recording ends',
    ],
    visual: 'recorder',
    position: { x: 1370, y: 660 },
  },
] as const

export const EVIDENCE_BY_ID = Object.fromEntries(
  EVIDENCE.map((item) => [item.id, item]),
) as Record<EvidenceId, EvidenceItem>