import { ArrowLeft, ArrowRight, Check, Fingerprint } from 'lucide-react'
import { DECISE_EVIDENCE, MOTIVES, SUSPECTS } from '../data/caseResolution'
import { EVIDENCE, type EvidenceId } from '../data/evidence'
import { useInvestigationStore } from '../stores/investigationStore'

type FinalAccusationProps = {
  onReturn: () => void
  onContinue: () => void
}

function FinalAccusation({ onReturn, onContinue }: FinalAccusationProps) {
  const discoveredEvidence = useInvestigationStore((state) => state.discoveredEvidence)
  const timelineUnlocked = useInvestigationStore((state) => state.timelineUnlocked)
  const accusation = useInvestigationStore((state) => state.accusation)
  const selectSuspect = useInvestigationStore((state) => state.selectAccusationSuspect)
  const selectMotive = useInvestigationStore((state) => state.selectAccusationMotive)
  const toggleEvidence = useInvestigationStore((state) => state.toggleAccusationEvidence)
  const submitAccusation = useInvestigationStore((state) => state.submitAccusation)
  const availableEvidence = EVIDENCE.filter((item) => discoveredEvidence.includes(item.id))
  const evidenceComplete = DECISE_EVIDENCE.every((id) => accusation.selectedEvidence.includes(id))

  function toggleEvidenceItem(id: EvidenceId) {
    toggleEvidence(id)
  }

  if (discoveredEvidence.length !== EVIDENCE.length || !timelineUnlocked) {
    return (
      <main className="screen resolution-locked-screen">
        <p className="eyebrow"><span className="eyebrow-rule" /> CASE FILE / ACCESS CONTROL</p>
        <h1>THE CASE IS<br /><span>NOT READY</span></h1>
        <p>Complete the evidence collection and timeline reconstruction before making a final accusation.</p>
        <button className="resolution-secondary-button" type="button" onClick={onReturn}><ArrowLeft size={15} /> RETURN TO CASE BOARD</button>
      </main>
    )
  }

  return (
    <main className="screen accusation-screen">
      <header className="resolution-topbar">
        <div><span className="topbar-mark">THE 11:47 INCIDENT</span><span className="resolution-case-id">CASE 01147 / FINAL ACCUSATION</span></div>
        <button className="resolution-secondary-button" type="button" onClick={onReturn}><ArrowLeft size={15} /> BACK TO TIMELINE</button>
      </header>

      <section className="accusation-intro">
        <p className="eyebrow"><span className="eyebrow-rule" /> INVESTIGATION AUTHORIZED / FINAL REVIEW</p>
        <h1>MAKE YOUR<br /><span>ACCUSATION</span></h1>
        <p>Weigh the established record against the strongest explanation. The evidence supports an attribution; it does not establish exactly what happened after the impact.</p>
        <div className="accusation-stage-track"><span className="is-active">01 / SUSPECT</span><i /><span className="is-active">02 / MOTIVE</span><i /><span className="is-active">03 / EVIDENCE</span></div>
        <p className="evidence-chain-note"><Fingerprint size={14} /> ESTABLISHED: message, visitor window, confrontation. INFERRED: why Noah feared the recovered recording.</p>
      </section>

      <div className="accusation-form">
        <section className="accusation-section" aria-labelledby="suspect-heading">
          <header className="accusation-section-heading"><span>01</span><div><h2 id="suspect-heading">IDENTIFY THE RESPONSIBLE SUSPECT</h2><p>Who is most strongly implicated by the records around Daniel’s death?</p></div></header>
          <div className="suspect-grid">
            {SUSPECTS.map((suspect) => (
              <button
                className={`suspect-choice suspect-choice--${suspect.accent}${accusation.selectedSuspect === suspect.id ? ' is-selected' : ''}`}
                key={suspect.id}
                type="button"
                aria-pressed={accusation.selectedSuspect === suspect.id}
                disabled={accusation.submitted}
                onClick={() => selectSuspect(suspect.id)}
              >
                <span className="suspect-portrait" aria-hidden="true"><i /><b>{suspect.initials}</b></span>
                <span className="suspect-choice-copy"><strong>{suspect.name}</strong><small>{suspect.description}</small></span>
                <span className="suspect-check"><Check size={14} /></span>
              </button>
            ))}
          </div>
        </section>

        <section className="accusation-section" aria-labelledby="motive-heading">
          <header className="accusation-section-heading"><span>02</span><div><h2 id="motive-heading">ESTABLISH THE MOTIVE</h2><p>Which pressure brought the old case into the present?</p></div></header>
          <div className="motive-list">
            {MOTIVES.map((motive, index) => (
              <label className={`motive-choice${accusation.selectedMotive === motive.id ? ' is-selected' : ''}`} key={motive.id}>
                <input type="radio" name="motive" checked={accusation.selectedMotive === motive.id} disabled={accusation.submitted} onChange={() => selectMotive(motive.id)} />
                <span className="motive-index">0{index + 1}</span>
                <span>{motive.label}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="accusation-section" aria-labelledby="decisive-heading">
          <header className="accusation-section-heading"><span>03</span><div><h2 id="decisive-heading">PRESENT THE EVIDENCE</h2><p>Connect the concealed past to contact, opportunity, and the confrontation.</p></div></header>
          <div className="decisive-evidence-grid">
            {availableEvidence.map((item) => {
              const selected = accusation.selectedEvidence.includes(item.id)
              const decisive = DECISE_EVIDENCE.includes(item.id)
              const historicalMotiveRecord = item.id === 'E5'
              return (
                <label className={`decisive-evidence-choice${selected ? ' is-selected' : ''}`} key={item.id}>
                  <input type="checkbox" checked={selected} onChange={() => toggleEvidenceItem(item.id)} disabled={accusation.submitted} />
                  <span className="decisive-evidence-id">{item.id}</span>
                  <span className="decisive-evidence-copy"><strong>{item.title}</strong><small>{item.category}{historicalMotiveRecord ? ' / HISTORICAL MOTIVE CONTEXT' : decisive ? ' / PRESENT-NIGHT RECORD' : ' / CONTEXT'}</small></span>
                  <span className="decisive-evidence-check"><Check size={13} /></span>
                </label>
              )
            })}
          </div>
          <p className="evidence-chain-note"><Fingerprint size={14} /> E5 supports motive context. E6, E7, and E8 establish contact, presence, and confrontation; none establishes the physical cause.</p>
        </section>

        <footer className="accusation-submit-row">
          <p className={accusation.feedback && !accusation.submitted ? 'has-error' : ''} aria-live="polite">
            {accusation.feedback || `${availableEvidence.length} records available · ${accusation.selectedEvidence.length} selected`}
          </p>
          {accusation.submitted ? (
            <button type="button" className="resolution-primary-button" onClick={onContinue}>OPEN REVELATION <ArrowRight size={15} /></button>
          ) : (
            <button type="button" className="resolution-primary-button" onClick={submitAccusation}>
              SUBMIT ACCUSATION <ArrowRight size={15} />
            </button>
          )}
        </footer>
        {!evidenceComplete && <span className="accusation-evidence-hint">Select the records that support your conclusion. No single guess closes the case.</span>}
      </div>
      <footer className="resolution-footer"><span>THE 11:47 INCIDENT / ACTIVE FILE</span><span>RETRIES UNLIMITED</span></footer>
    </main>
  )
}

export default FinalAccusation
