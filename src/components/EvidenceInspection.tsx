import { X } from 'lucide-react'
import { useEffect } from 'react'
import type { EvidenceItem } from '../data/evidence'

type EvidenceInspectionProps = {
  evidence: EvidenceItem
  discovered: boolean
  onClose: () => void
}

function EvidenceInspection({ evidence, discovered, onClose }: EvidenceInspectionProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="evidence-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="evidence-dialog" role="dialog" aria-modal="true" aria-labelledby="evidence-title">
        <div className="evidence-dialog-topline">
          <span>CASE FILE / EVIDENCE {evidence.id}</span>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close evidence">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="evidence-heading-row">
          <span className="evidence-id-mark">{evidence.id}</span>
          <div>
            <p className="evidence-category">{evidence.category}</p>
            <h2 id="evidence-title">{evidence.title}</h2>
          </div>
        </div>
        <div className="evidence-metadata">
          <div><span>LOCATION FOUND</span><strong>{evidence.location}</strong></div>
          <div><span>STATUS</span><strong className="evidence-status"><i />{discovered ? 'DISCOVERED' : 'UNREVIEWED'}</strong></div>
        </div>
        <div className="evidence-body">
          <p>{evidence.description}</p>
          {evidence.content && (
            <div className="evidence-content" aria-label="Evidence contents">
              {evidence.content.map((line, index) => (
                <p key={`${evidence.id}-${index}`}>{line}</p>
              ))}
            </div>
          )}
        </div>
        <footer className="evidence-dialog-footer">
          <span><span className="status-dot" /> ADDED TO INVESTIGATION FILE</span>
          <button className="evidence-close-button" type="button" onClick={onClose}>CLOSE RECORD</button>
        </footer>
      </section>
    </div>
  )
}

export default EvidenceInspection