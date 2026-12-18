import { RotateCcw } from 'lucide-react'
import { useInvestigationStore } from '../stores/investigationStore'
import { DECISE_EVIDENCE, FINAL_ACCOUNT, MOTIVES, SUSPECTS } from '../data/caseResolution'
import { EVIDENCE_BY_ID } from '../data/evidence'

type CaseResolutionProps = {
  onRestart: () => void
}

function CaseResolution({ onRestart }: CaseResolutionProps) {
  const resetInvestigation = useInvestigationStore((state) => state.resetInvestigation)
  const discoveredEvidence = useInvestigationStore((state) => state.discoveredEvidence)
  const timelineUnlocked = useInvestigationStore((state) => state.timelineUnlocked)
  const accusationSubmitted = useInvestigationStore((state) => state.accusation.submitted)
  const caseClosed = useInvestigationStore((state) => state.caseClosed)

  function restartCase() {
    if (!window.confirm('Restart THE 11:47 INCIDENT? All evidence, timeline work, and case-resolution progress will be erased.')) return
    resetInvestigation()
    onRestart()
  }

  if (discoveredEvidence.length !== 8 || !timelineUnlocked || !accusationSubmitted || !caseClosed) {
    return (
      <main className="screen resolution-locked-screen">
        <p className="eyebrow"><span className="eyebrow-rule" /> CASE FILE / ACCESS CONTROL</p>
        <h1>CASE STATUS<br /><span>UNAVAILABLE</span></h1>
        <p>The case must be reconstructed and the final chapters completed before closure.</p>
      </main>
    )
  }

  const suspect = SUSPECTS.find((item) => item.id === 'noah')
  const motive = MOTIVES.find((item) => item.id === 'expose-theatre-truth')
  if (!suspect || !motive) return null

  return (
    <main className="screen case-resolution-screen">
      <header className="resolution-topbar">
        <span className="topbar-mark">NORTH / 47 <i>CASE NO. 01147</i></span>
        <span className="case-closed-seal"><span /> CASE CLOSED</span>
      </header>
      <section className="case-resolution-hero">
        <p className="eyebrow"><span className="eyebrow-rule" /> FINAL REPORT / 17 OCTOBER</p>
        <h1>THE 11:47<br /><span>INCIDENT</span></h1>
        <p className="case-resolution-subtitle">The strongest attribution is supported. The physical cause remains undetermined.</p>
      </section>
      <div className="case-resolution-grid">
        <section className="resolution-culprit-panel">
          <span className="timeline-board-kicker">MOST STRONGLY IMPLICATED</span>
          <div className="resolution-suspect-mark" aria-hidden="true"><i /><b>NS</b></div>
          <h2>{suspect.name}</h2>
          <p>{suspect.description}</p>
        </section>
        <section className="resolution-facts-panel">
          <div><span>MOTIVE / INFERRED FROM THE RECORD</span><strong>{motive.label}</strong></div>
          <div><span>ESTABLISHED RECORD</span><strong>{DECISE_EVIDENCE.map((id) => `${id} · ${EVIDENCE_BY_ID[id].title}`).join('  /  ')}</strong></div>
          <div><span>CASE ACCOUNT</span><p>{FINAL_ACCOUNT}</p></div>
        </section>
      </div>
      <div className="case-resolution-actions">
        <span>FILE STATUS <strong>SEALED / CLOSED</strong></span>
        <button type="button" className="restart-case-button" onClick={restartCase}><RotateCcw size={15} /> RESTART CASE</button>
      </div>
      <footer className="resolution-footer"><span>THE 11:47 INCIDENT / NORTH 47</span><span>CASE FILE 01147 / CLOSED</span></footer>
    </main>
  )
}

export default CaseResolution
