import type { EvidenceId } from '../data/evidence'
import type { SuspectId } from '../data/caseResolution'

export type SuspectBoardId = `suspect:${SuspectId}`
export type BoardNodeId = EvidenceId | SuspectBoardId

export type BoardPosition = {
  x: number
  y: number
}

export type BoardConnectionStatus = 'corroborated' | 'contradicted'

export type BoardConnection = {
  id: string
  from: BoardNodeId
  to: BoardNodeId
  status: BoardConnectionStatus
  message: string
}

export type DeductionId = 'mara-visit' | 'theatre-incident' | 'noah-confrontation'

export type BoardFeedback = {
  status: 'neutral' | 'corroborated' | 'deduction' | 'contradicted'
  message: string
}

