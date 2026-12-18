import { ArrowLeft, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { REVELATION_CHAPTERS } from '../data/caseResolution'
import { EVIDENCE_BY_ID } from '../data/evidence'
import { useInvestigationStore } from '../stores/investigationStore'

type RevelationChapterProps = {
  onReturnToAccusation: () => void
  onCloseCase: () => void
}

function RevelationChapter({ onReturnToAccusation, onCloseCase }: RevelationChapterProps) {
  const currentChapter = useInvestigationStore((state) => state.currentChapter)
  const completedChapters = useInvestigationStore((state) => state.completedChapters)
  const chapterFeedback = useInvestigationStore((state) => state.chapterFeedback)
  const answerChapter = useInvestigationStore((state) => state.answerChapter)
  const moveChapter = useInvestigationStore((state) => state.moveChapter)
  const chapter = REVELATION_CHAPTERS[currentChapter]

  if (!chapter) return null

  const completed = completedChapters.includes(chapter.number)
  const atFinalChapter = currentChapter === REVELATION_CHAPTERS.length - 1

  return (
    <main className="screen revelation-screen">
      <header className="resolution-topbar">
        <div><span className="topbar-mark">THE 11:47 INCIDENT</span><span className="resolution-case-id">EVIDENCE REVIEW / CHAPTER {String(chapter.number).padStart(2, '0')}</span></div>
        <button className="resolution-secondary-button" type="button" onClick={onReturnToAccusation}><ArrowLeft size={15} /> REVIEW ACCUSATION</button>
      </header>

      <section className="revelation-progress" aria-label={`Chapter ${chapter.number} of ${REVELATION_CHAPTERS.length}`}>
        <div className="revelation-progress-label"><span>DETECTIVE'S RECONSTRUCTION</span><strong>CHAPTER {String(chapter.number).padStart(2, '0')} <i>/</i> 06</strong></div>
        <div className="revelation-progress-track">
          {REVELATION_CHAPTERS.map((item, index) => <span className={index < chapter.number ? 'is-reached' : ''} key={item.number} />)}
        </div>
      </section>

      <div className="revelation-layout">
        <article className="revelation-narrative">
          <p className="eyebrow"><span className="eyebrow-rule" /> CHAPTER {String(chapter.number).padStart(2, '0')}</p>
          <h1>{chapter.title}</h1>
          <p className="revelation-narration">{chapter.narration}</p>
          {chapter.dialogue && (chapter.number !== 6 || completed) && (
            <div className="revelation-dialogue">
              {chapter.dialogue.map((line, index) => (
                <p key={`${chapter.number}-${index}`}><span>{line.speaker}</span>{line.line}</p>
              ))}
            </div>
          )}
          <div className="revelation-evidence-strip" aria-label="Evidence for this chapter">
            {chapter.evidenceIds.map((id) => {
              const evidence = EVIDENCE_BY_ID[id]
              return (
                <article className="revelation-evidence-card" key={id}>
                  <span>{id} <i>/</i> {evidence.category}</span>
                  <strong>{evidence.title}</strong>
                  <p>{evidence.content?.[0] ?? evidence.description}</p>
                </article>
              )
            })}
          </div>
        </article>

        <aside className="revelation-deduction-panel">
          <div className="deduction-panel-heading"><span>YOUR DEDUCTION</span><strong>{String(chapter.number).padStart(2, '0')}</strong></div>
          <h2>{chapter.question}</h2>
          <div className="deduction-choice-list">
            {chapter.choices.map((choice, index) => (
              <button
                className={`deduction-choice${completed && choice.id === chapter.correctChoiceId ? ' is-confirmed' : ''}`}
                key={choice.id}
                type="button"
                onClick={() => answerChapter(choice.id)}
                aria-pressed={completed && choice.id === chapter.correctChoiceId}
                disabled={completed}
              >
                <span>{String.fromCharCode(65 + index)}</span>
                <strong>{choice.label}</strong>
                {completed && choice.id === chapter.correctChoiceId && <Check size={15} aria-hidden="true" />}
              </button>
            ))}
          </div>
          <p className={`deduction-feedback${chapterFeedback && !completed ? ' is-incorrect' : ''}`} aria-live="polite">
            {chapterFeedback || (completed ? 'Deduction confirmed. You may continue or review the record.' : 'Select the explanation best supported by this chapter’s records.')}
          </p>
          <div className="revelation-navigation">
            <button type="button" className="revelation-back-button" onClick={() => currentChapter === 0 ? onReturnToAccusation() : moveChapter(-1)}>
              <ChevronLeft size={16} /> BACK
            </button>
            {completed && (atFinalChapter ? (
              <button type="button" className="resolution-primary-button" onClick={onCloseCase}>CLOSE CASE <Check size={15} /></button>
            ) : (
              <button type="button" className="resolution-primary-button" onClick={() => moveChapter(1)}>CONTINUE <ChevronRight size={15} /></button>
            ))}
          </div>
        </aside>
      </div>
      <footer className="resolution-footer"><span>THE 11:47 INCIDENT / EVIDENCE-LED RECONSTRUCTION</span><span>{completedChapters.length} / 6 DEDUCTIONS CONFIRMED</span></footer>
    </main>
  )
}

export default RevelationChapter
