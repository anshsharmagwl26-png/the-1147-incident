import { ArrowLeft, BookOpen, Plus, RotateCcw, Send } from 'lucide-react'
import { useState } from 'react'
import { EVIDENCE, EVIDENCE_BY_ID, type EvidenceId } from '../data/evidence'
import { TIMELINE_HINTS } from '../data/timelineAnswerKey'
import { useInvestigationStore } from '../stores/investigationStore'
import EvidenceCollection from './EvidenceCollection'
import EvidenceInspection from './EvidenceInspection'
import TimelineEventCard from './TimelineEventCard'

type TimelineBoardProps = {
  onReturn: () => void
  onOpenAccusation: () => void
}

function TimelineBoard({ onReturn, onOpenAccusation }: TimelineBoardProps) {
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0)
  const [collectionOpen, setCollectionOpen] = useState(false)
  const [reviewingEvidenceId, setReviewingEvidenceId] = useState<EvidenceId | null>(null)
  const discoveredEvidence = useInvestigationStore((state) => state.discoveredEvidence)
  const timelineEvents = useInvestigationStore((state) => state.timelineEvents)
  const timelineSubmission = useInvestigationStore((state) => state.timelineSubmission)
  const timelineUnlocked = useInvestigationStore((state) => state.timelineUnlocked)
  const addTimelineEvent = useInvestigationStore((state) => state.addTimelineEvent)
  const updateTimelineEvent = useInvestigationStore((state) => state.updateTimelineEvent)
  const toggleTimelineEvidence = useInvestigationStore((state) => state.toggleTimelineEvidence)
  const validateEvent = useInvestigationStore((state) => state.validateTimelineEvent)
  const deleteTimelineEvent = useInvestigationStore((state) => state.deleteTimelineEvent)
  const moveTimelineEvent = useInvestigationStore((state) => state.moveTimelineEvent)
  const submitTimeline = useInvestigationStore((state) => state.submitTimeline)
  const supportedCount = timelineEvents.filter((event) => event.status === 'SUPPORTED').length

  function closeInspection() {
    setReviewingEvidenceId(null)
  }

  function reviewEvidence(id: EvidenceId) {
    setCollectionOpen(false)
    setReviewingEvidenceId(id)
  }

  return (
    <main className="screen timeline-screen">
      <header className="timeline-topbar">
        <div className="timeline-brand-lockup">
          <span className="topbar-mark">THE 11:47 INCIDENT</span>
          <span className="timeline-case-mark">CASE NO. 01147 <i>/</i> RECONSTRUCTION</span>
        </div>
        <div className="timeline-top-actions">
          <button className="timeline-register-button" type="button" onClick={() => setCollectionOpen(true)}>
            <BookOpen size={15} aria-hidden="true" />
            REVIEW EVIDENCE / {discoveredEvidence.length}
          </button>
          <button className="timeline-return-button" type="button" onClick={onReturn}>
            <ArrowLeft size={15} aria-hidden="true" />
            RETURN TO APARTMENT
          </button>
        </div>
      </header>

      <section className="timeline-heading-row">
        <div>
          <p className="eyebrow"><span className="eyebrow-rule" /> CASE FILE / FINAL NIGHT</p>
          <h1>RECONSTRUCT<br /><span>THE NIGHT</span></h1>
          <p className="timeline-deck">Build four event cards from the records. Validate each claim, then submit their order.</p>
        </div>
        <div className="timeline-progress-stamp" aria-label={`${supportedCount} of 4 events supported`}>
          <span>SUPPORTED</span>
          <strong>{String(supportedCount).padStart(2, '0')}<i>/</i>04</strong>
          <div className="timeline-progress-track"><span style={{ width: `${supportedCount * 25}%` }} /></div>
          <small>{timelineEvents.length}/4 CARDS BUILT</small>
        </div>
      </section>

      <div className="timeline-workspace">
        <section className="timeline-board" aria-labelledby="timeline-board-title">
          <header className="timeline-board-header">
            <div>
              <span className="timeline-board-kicker">17 OCTOBER / NEW YORK CITY</span>
              <h2 id="timeline-board-title">CHRONOLOGY BOARD</h2>
            </div>
            <button
              className="timeline-add-button"
              type="button"
              onClick={addTimelineEvent}
              disabled={timelineEvents.length >= 4}
            >
              <Plus size={15} aria-hidden="true" /> ADD EVENT
            </button>
          </header>

          <div className="timeline-event-list">
            {Array.from({ length: 4 }, (_, index) => {
              const event = timelineEvents[index]
              const isOutOfOrder = timelineSubmission.outOfOrderCards.includes(index + 1)
              if (!event) {
                return (
                  <div className="timeline-empty-slot" key={`slot-${index}`}>
                    <span className="timeline-empty-node">{String(index + 1).padStart(2, '0')}</span>
                    <div className="timeline-empty-copy">
                      <strong>EVENT SLOT OPEN</strong>
                      <span>{index === timelineEvents.length ? 'Add a claim to begin reconstructing this moment.' : 'Available for another point in the night.'}</span>
                    </div>
                    {index === timelineEvents.length && timelineEvents.length < 4 && (
                      <button type="button" className="timeline-slot-add" onClick={addTimelineEvent}>BUILD EVENT</button>
                    )}
                  </div>
                )
              }

              return (
                <TimelineEventCard
                  key={event.id}
                  event={event}
                  position={index + 1}
                  totalEvents={timelineEvents.length}
                  discoveredEvidence={discoveredEvidence}
                  outOfOrder={isOutOfOrder}
                  onUpdate={(changes) => updateTimelineEvent(event.id, changes)}
                  onToggleEvidence={(id) => toggleTimelineEvidence(event.id, id)}
                  onValidate={() => validateEvent(event.id)}
                  onMove={(direction) => moveTimelineEvent(event.id, direction)}
                  onDelete={() => deleteTimelineEvent(event.id)}
                />
              )
            })}
          </div>
        </section>

        <aside className="timeline-side-column">
          <section className="timeline-side-panel timeline-hints-panel" aria-labelledby="timeline-hints-title">
            <div className="timeline-panel-title-row">
              <div>
                <span className="timeline-board-kicker">FIELD NOTES</span>
                <h2 id="timeline-hints-title">EVIDENCE LEADS</h2>
              </div>
              <RotateCcw size={15} aria-hidden="true" />
            </div>
            <div className="timeline-hint-tabs" role="group" aria-label="Hint level">
              <button type="button" className={hintLevel === 1 ? 'is-active' : ''} onClick={() => setHintLevel(1)}>HINT 01</button>
              <button type="button" className={hintLevel === 2 ? 'is-active' : ''} onClick={() => setHintLevel(2)}>HINT 02</button>
            </div>
            <p className="timeline-hint-copy" aria-live="polite">
              {hintLevel === 0
                ? 'Two levels of guidance are available. They point to records; the event cards remain yours to build.'
                : hintLevel === 1
                  ? TIMELINE_HINTS.levelOne
                  : TIMELINE_HINTS.levelTwo}
            </p>
          </section>

          <section className="timeline-side-panel timeline-register-panel">
            <span className="timeline-board-kicker">CASE MATERIAL</span>
            <strong>{discoveredEvidence.length} / {EVIDENCE.length} RECORDS REVIEWED</strong>
            <p>Attach only evidence already documented in the apartment file.</p>
            <button type="button" className="timeline-text-button" onClick={() => setCollectionOpen(true)}>
              OPEN EVIDENCE REGISTER <BookOpen size={14} aria-hidden="true" />
            </button>
          </section>

          <section className={`timeline-side-panel timeline-submit-panel${timelineSubmission.status === 'correct' ? ' is-complete' : ''}`}>
            <div className="timeline-panel-title-row">
              <div>
                <span className="timeline-board-kicker">FINAL CHECK</span>
                <h2>SUBMIT ORDER</h2>
              </div>
              <span className="timeline-submit-count">{supportedCount}/4</span>
            </div>
            <p className="timeline-submit-feedback" aria-live="polite">
              {timelineSubmission.feedback || 'Four supported, distinct events are required for a chronology check.'}
            </p>
            <button type="button" className="timeline-submit-button" onClick={submitTimeline}>
              <Send size={14} aria-hidden="true" /> SUBMIT TIMELINE
            </button>
            {timelineUnlocked && <span className="timeline-unlocked-note">RECONSTRUCTION VERIFIED / NEXT STAGE UNLOCKED</span>}
            {timelineUnlocked && (
              <button type="button" className="timeline-accusation-button" onClick={onOpenAccusation}>
                MAKE FINAL ACCUSATION <Send size={14} aria-hidden="true" />
              </button>
            )}
          </section>
        </aside>
      </div>

      <footer className="timeline-footer">
        <span>THE 11:47 INCIDENT <i>/</i> PRIVATE INVESTIGATION</span>
        <span>RETRIES UNLIMITED</span>
      </footer>

      {collectionOpen && (
        <EvidenceCollection
          discoveredIds={discoveredEvidence}
          onReview={reviewEvidence}
          onClose={() => setCollectionOpen(false)}
        />
      )}
      {reviewingEvidenceId && (
        <EvidenceInspection
          evidence={EVIDENCE_BY_ID[reviewingEvidenceId]}
          discovered={discoveredEvidence.includes(reviewingEvidenceId)}
          onClose={closeInspection}
        />
      )}
    </main>
  )
}

export default TimelineBoard
