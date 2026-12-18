import type { EvidenceId } from '../data/evidence'
import type { SuspectId } from '../data/caseResolution'
import type {
  BoardConnection,
  BoardFeedback,
  BoardNodeId,
  BoardPosition,
  DeductionId,
  SuspectBoardId,
} from '../types/evidenceBoard'

export type SuspectBoardCard = {
  id: SuspectBoardId
  suspectId: SuspectId
  name: string
  role: string
  initials: string
  accent: 'copper' | 'blue' | 'amber'
}

export const SUSPECT_BOARD_CARDS: readonly SuspectBoardCard[] = [
  {
    id: 'suspect:mara',
    suspectId: 'mara',
    name: 'MARA ELLIS',
    role: 'FORMER PARTNER',
    initials: 'ME',
    accent: 'copper',
  },
  {
    id: 'suspect:ethan',
    suspectId: 'ethan',
    name: 'ETHAN REEVES',
    role: "DANIEL'S BROTHER",
    initials: 'ER',
    accent: 'blue',
  },
  {
    id: 'suspect:noah',
    suspectId: 'noah',
    name: 'NOAH SEN',
    role: 'THEATRE GROUP',
    initials: 'NS',
    accent: 'amber',
  },
]

export type CanonicalDeduction = {
  id: DeductionId
  code: string
  title: string
  evidenceIds: readonly EvidenceId[]
  summary: string
}

export const CANONICAL_DEDUCTIONS: readonly CanonicalDeduction[] = [
  {
    id: 'mara-visit',
    code: '01',
    title: "MARA'S CONCEALED VISIT",
    evidenceIds: ['E2', 'E7'],
    summary: 'E2 + E7: Mara concealed her visit, but her visit ended before the murder.',
  },
  {
    id: 'theatre-incident',
    code: '02',
    title: 'THE THEATRE INCIDENT',
    evidenceIds: ['E3', 'E4', 'E5'],
    summary: 'E3 + E4 + E5: The group concealed the old abandoned-theatre incident.',
  },
  {
    id: 'noah-confrontation',
    code: '03',
    title: "NOAH'S CONFRONTATION",
    evidenceIds: ['E6', 'E7', 'E8'],
    summary: "E6 + E7 + E8: Noah received Daniel's message, arrived at the apartment and confronted him around 11:47 PM.",
  },
]

export function createInitialBoardPositions(): Record<BoardNodeId, BoardPosition> {
  return {
    'suspect:mara': { x: 0.18, y: 0.13 },
    'suspect:ethan': { x: 0.50, y: 0.13 },
    'suspect:noah': { x: 0.82, y: 0.13 },
    E7: { x: 0.18, y: 0.37 },
    E3: { x: 0.50, y: 0.37 },
    E2: { x: 0.82, y: 0.37 },
    E6: { x: 0.18, y: 0.61 },
    E1: { x: 0.50, y: 0.61 },
    E4: { x: 0.82, y: 0.61 },
    E5: { x: 0.30, y: 0.85 },
    E8: { x: 0.70, y: 0.85 },
  }
}

export function isSuspectNode(id: BoardNodeId): id is SuspectBoardId {
  return id.startsWith('suspect:')
}

export function makeConnectionId(a: BoardNodeId, b: BoardNodeId): string {
  return a < b ? `${a}--${b}` : `${b}--${a}`
}

function pairKey(a: BoardNodeId, b: BoardNodeId): string {
  return makeConnectionId(a, b)
}

const PAIR_EVALUATIONS: Record<string, { status: 'corroborated' | 'contradicted'; message: string }> = {
  // Canonical Group 1: E2 + E7
  [pairKey('E2', 'E7')]: {
    status: 'corroborated',
    message: 'Mara concealed her visit, but her visit ended before the murder.',
  },

  // Canonical Group 2: E3 + E4 + E5
  [pairKey('E3', 'E4')]: {
    status: 'corroborated',
    message: 'Notice and ledger match: Ethan accessed the Orpheum Theatre despite the closed upper gallery.',
  },
  [pairKey('E3', 'E5')]: {
    status: 'corroborated',
    message: 'The upper-gallery warning in E3 aligns with the voices and impact captured in the partial recording.',
  },
  [pairKey('E4', 'E5')]: {
    status: 'corroborated',
    message: 'The archived service-key access explains how the group entered the theatre in the partial recording.',
  },

  // Canonical Group 3: E6 + E7 + E8
  [pairKey('E6', 'E7')]: {
    status: 'corroborated',
    message: "Daniel's 11:18 PM message to Noah aligns with lobby CCTV logging Noah entering at 11:32 PM.",
  },
  [pairKey('E7', 'E8')]: {
    status: 'corroborated',
    message: 'Lobby CCTV places Noah inside from 11:32 to 11:54 PM, covering the 11:47 PM voice recording.',
  },
  [pairKey('E6', 'E8')]: {
    status: 'corroborated',
    message: "Daniel's 11:18 PM message about the recovered recording directly precedes the 11:47 PM confrontation.",
  },

  // Suspect-to-evidence corroborated links
  [pairKey('suspect:mara', 'E2')]: {
    status: 'corroborated',
    message: "Daniel's phone confirms Mara arranged a brief visit at 9:40 PM and texted that she was leaving at 10:03 PM.",
  },
  [pairKey('suspect:mara', 'E7')]: {
    status: 'corroborated',
    message: 'Lobby CCTV places Mara at the building from 9:40 PM to 10:05 PM.',
  },
  [pairKey('suspect:mara', 'E5')]: {
    status: 'corroborated',
    message: 'Mara is identified as one of the four voices on the archived theatre tape.',
  },
  [pairKey('suspect:ethan', 'E4')]: {
    status: 'corroborated',
    message: 'The archived service-key ledger records Ethan Reeves requesting theatre access four years ago.',
  },
  [pairKey('suspect:ethan', 'E7')]: {
    status: 'corroborated',
    message: 'Lobby CCTV places Ethan at the building from 10:25 PM to 10:46 PM.',
  },
  [pairKey('suspect:ethan', 'E5')]: {
    status: 'corroborated',
    message: 'Ethan is identified among the voices in the partial theatre recording.',
  },
  [pairKey('suspect:noah', 'E6')]: {
    status: 'corroborated',
    message: 'Daniel sent the 11:18 PM message about the recovered recording directly to Noah.',
  },
  [pairKey('suspect:noah', 'E7')]: {
    status: 'corroborated',
    message: 'Lobby CCTV logs Noah entering at 11:32 PM and leaving at 11:54 PM.',
  },
  [pairKey('suspect:noah', 'E8')]: {
    status: 'corroborated',
    message: 'The 11:47 PM voice recorder captures Noah arguing with Daniel right before the impact.',
  },
  [pairKey('suspect:noah', 'E5')]: {
    status: 'corroborated',
    message: 'In the partial theatre tape, Noah urged Daniel to move closer to the gallery.',
  },

  // Contextual contradictions (never reveal unrelated answers)
  [pairKey('suspect:mara', 'E6')]: {
    status: 'contradicted',
    message: 'Recipient conflict: Daniel sent the 11:18 PM message in E6 to Noah, not Mara.',
  },
  [pairKey('suspect:mara', 'E8')]: {
    status: 'contradicted',
    message: 'The 11:47 PM voice recording captures Daniel and Noah; Mara is not heard on the tape.',
  },
  [pairKey('suspect:mara', 'E3')]: {
    status: 'contradicted',
    message: 'The maintenance notice documents a closed theatre gallery, not Mara’s personal involvement.',
  },
  [pairKey('suspect:mara', 'E4')]: {
    status: 'contradicted',
    message: 'The service-key record names Ethan Reeves, not Mara.',
  },
  [pairKey('suspect:ethan', 'E2')]: {
    status: 'contradicted',
    message: "Speaker conflict: the phone thread in E2 is between Daniel and Mara, not Ethan.",
  },
  [pairKey('suspect:ethan', 'E3')]: {
    status: 'contradicted',
    message: 'The maintenance notice records a gallery closure, without naming Ethan.',
  },
  [pairKey('suspect:ethan', 'E6')]: {
    status: 'contradicted',
    message: 'Recipient conflict: Daniel addressed the 11:18 PM message to Noah, not Ethan.',
  },
  [pairKey('suspect:ethan', 'E8')]: {
    status: 'contradicted',
    message: 'The 11:47 PM voice recording captures Daniel and Noah; Ethan is not heard on it.',
  },
  [pairKey('suspect:noah', 'E2')]: {
    status: 'contradicted',
    message: "Sender conflict: E2 is Daniel's message thread with Mara, not Noah.",
  },
  [pairKey('suspect:noah', 'E3')]: {
    status: 'contradicted',
    message: 'The facilities notice documents an unsafe gallery without naming Noah.',
  },
  [pairKey('suspect:noah', 'E4')]: {
    status: 'contradicted',
    message: 'The service-key log records Ethan Reeves requesting access, not Noah.',
  },
}

const ARCHIVE_IDS = new Set<BoardNodeId>(['E3', 'E4', 'E5'])
const TONIGHT_RECORD_IDS = new Set<BoardNodeId>(['E2', 'E6', 'E7', 'E8'])

export function evaluateBoardPair(from: BoardNodeId, to: BoardNodeId): {
  status: 'corroborated' | 'contradicted'
  message: string
} {
  const direct = PAIR_EVALUATIONS[pairKey(from, to)]
  if (direct) return direct

  if (isSuspectNode(from) && isSuspectNode(to)) {
    return {
      status: 'contradicted',
      message: 'Connect a suspect dossier to a specific record rather than linking two suspects directly.',
    }
  }

  if (from === 'E1' || to === 'E1') {
    const other = from === 'E1' ? to : from
    if (isSuspectNode(other)) {
      return {
        status: 'contradicted',
        message: 'The initial scene report documents a disturbed room and fall, not who was present.',
      }
    }
    return {
      status: 'contradicted',
      message: 'The initial scene report lacks timestamps or names and does not directly corroborate this record.',
    }
  }

  if (
    (ARCHIVE_IDS.has(from) && TONIGHT_RECORD_IDS.has(to))
    || (ARCHIVE_IDS.has(to) && TONIGHT_RECORD_IDS.has(from))
  ) {
    return {
      status: 'contradicted',
      message: 'Timeframe mismatch: the Orpheum Theatre records date back four years, while this record logs tonight’s events.',
    }
  }

  return {
    status: 'contradicted',
    message: 'These two records describe different hours or participants and do not directly corroborate each other.',
  }
}

function isEvidenceSetConnected(
  targetIds: readonly EvidenceId[],
  connections: readonly BoardConnection[],
): boolean {
  if (targetIds.length < 2) return false
  const allowed = new Set<BoardNodeId>(targetIds)
  const adjacency = new Map<BoardNodeId, Set<BoardNodeId>>()

  for (const id of targetIds) {
    adjacency.set(id, new Set())
  }

  for (const edge of connections) {
    if (edge.status !== 'corroborated') continue
    if (!allowed.has(edge.from) || !allowed.has(edge.to)) continue
    adjacency.get(edge.from)?.add(edge.to)
    adjacency.get(edge.to)?.add(edge.from)
  }

  const visited = new Set<BoardNodeId>()
  const queue: BoardNodeId[] = [targetIds[0]]
  visited.add(targetIds[0])

  while (queue.length > 0) {
    const current = queue.shift()
    if (!current) continue
    for (const neighbor of adjacency.get(current) ?? []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor)
        queue.push(neighbor)
      }
    }
  }

  return targetIds.every((id) => visited.has(id))
}

export function getUnlockedDeductions(connections: readonly BoardConnection[]): DeductionId[] {
  return CANONICAL_DEDUCTIONS
    .filter((deduction) => isEvidenceSetConnected(deduction.evidenceIds, connections))
    .map((deduction) => deduction.id)
}

export function evaluateNewConnection(
  from: BoardNodeId,
  to: BoardNodeId,
  existingConnections: readonly BoardConnection[],
): { connection: BoardConnection; feedback: BoardFeedback } {
  const id = makeConnectionId(from, to)
  const pairResult = evaluateBoardPair(from, to)
  const connection: BoardConnection = {
    id,
    from,
    to,
    status: pairResult.status,
    message: pairResult.message,
  }

  if (pairResult.status === 'contradicted') {
    return {
      connection,
      feedback: { status: 'contradicted', message: pairResult.message },
    }
  }

  const previousUnlocked = new Set(getUnlockedDeductions(existingConnections))
  const nextConnections = [...existingConnections.filter((item) => item.id !== id), connection]
  const newlyUnlocked = CANONICAL_DEDUCTIONS.find(
    (deduction) => !previousUnlocked.has(deduction.id) && isEvidenceSetConnected(deduction.evidenceIds, nextConnections),
  )

  if (newlyUnlocked) {
    return {
      connection,
      feedback: {
        status: 'deduction',
        message: `Deduction established — ${newlyUnlocked.summary}`,
      },
    }
  }

  return {
    connection,
    feedback: {
      status: 'corroborated',
      message: pairResult.message,
    },
  }
}
