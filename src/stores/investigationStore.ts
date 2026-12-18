import { create } from 'zustand'
import type { EvidenceId } from '../data/evidence'

type InvestigationState = {
  discoveredEvidence: EvidenceId[]
  discoverEvidence: (id: EvidenceId) => void
}

export const useInvestigationStore = create<InvestigationState>((set) => ({
  discoveredEvidence: [],
  discoverEvidence: (id) => set((state) => (
    state.discoveredEvidence.includes(id)
      ? state
      : { discoveredEvidence: [...state.discoveredEvidence, id] }
  )),
}))