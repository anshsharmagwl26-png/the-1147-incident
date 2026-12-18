import { ArrowUpRight, X } from 'lucide-react'
import { EVIDENCE, type EvidenceId } from '../data/evidence'

type EvidenceCollectionProps = {
  discoveredIds: EvidenceId[]
  onReview: (id: EvidenceId) => void
  onClose: () => void
}

function EvidenceCollection({ discoveredIds, onReview, onClose }: EvidenceCollectionProps) {
  const discovered = EVIDENCE.filter((item) => discoveredIds.includes(item.id))

  return (
    <div className="evidence-backdrop evidence-backdrop--collection" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="collection-panel" role="dialog" aria-modal="true" aria-labelledby="collection-title">
        <header className="collection-header">
          <div>
            <p className="evidence-category">INVESTIGATION FILE / CASE 01147</p>
            <h2 id="collection-title">EVIDENCE REGISTER</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close evidence register">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="collection-countline">
          <span>DOCUMENTED ITEMS</span>
          <strong>{discoveredIds.length.toString().padStart(2, '0')} <i>/</i> {EVIDENCE.length.toString().padStart(2, '0')}</strong>
        </div>
        <div className="collection-list">
          {discovered.length === 0 ? (
            <p className="collection-empty">No evidence has been documented yet.</p>
          ) : discovered.map((item) => (
            <button className="collection-item" key={item.id} type="button" onClick={() => onReview(item.id)}>
              <span className="collection-item-id">{item.id}</span>
              <span className="collection-item-copy">
                <strong>{item.title}</strong>
                <small>{item.category} <i>/</i> {item.location}</small>
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
        <footer className="collection-footer">THE 11:47 INCIDENT <span>FIELD NOTES / PRIVATE</span></footer>
      </section>
    </div>
  )
}

export default EvidenceCollection