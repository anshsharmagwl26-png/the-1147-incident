import { lazy, Suspense, useState } from 'react'
import { useInvestigationStore } from './stores/investigationStore'
import { getUnlockedDeductions } from './utils/evidenceBoard'
import './App.css'

type Screen = 'menu' | 'briefing' | 'apartment' | 'timeline' | 'accusation' | 'revelation' | 'closed'
const ApartmentGame = lazy(() => import('./components/ApartmentGame'))
const TimelineBoard = lazy(() => import('./components/TimelineBoard'))
const FinalAccusation = lazy(() => import('./components/FinalAccusation'))
const RevelationChapter = lazy(() => import('./components/RevelationChapter'))
const CaseResolution = lazy(() => import('./components/CaseResolution'))

function CrimeScene() {
  return (
    <div className="scene-art" role="img" aria-label="A dim apartment doorway under a cone of light, with a clock showing 11:47">
      <div className="scene-window" />
      <div className="scene-light" />
      <div className="scene-wall-line" />
      <div className="scene-clock">
        <span className="clock-hour-hand" />
        <span className="clock-minute-hand" />
        <span className="clock-pin" />
        <span className="clock-time">11:47</span>
      </div>
      <div className="doorway">
        <div className="door">
          <span className="door-panel door-panel--top" />
          <span className="door-panel door-panel--bottom" />
          <span className="door-handle" />
        </div>
      </div>
      <div className="scene-floor" />
      <div className="scene-shadow" />
      <span className="scene-marker scene-marker--one">01</span>
      <span className="scene-marker scene-marker--two">?</span>
      <span className="scene-caption">REEVES RESIDENCE / EAST HALL</span>
    </div>
  )
}

function ActionButton({ children, onClick, secondary = false }: {
  children: React.ReactNode
  onClick: () => void
  secondary?: boolean
}) {
  return (
    <button
      type="button"
      className={`action-button${secondary ? ' action-button--secondary' : ''}`}
      onClick={onClick}
    >
      <span>{children}</span>
      <span className="button-arrow" aria-hidden="true" />
    </button>
  )
}

function MainMenu({ onStart, onResume, hasProgress }: { onStart: () => void; onResume: () => void; hasProgress: boolean }) {
  return (
    <main className="screen menu-screen">
      <header className="topbar">
        <span className="topbar-mark">NORTH / 47</span>
        <span className="case-id">CASE NO. 01147</span>
      </header>

      <div className="menu-layout">
        <section className="menu-copy" aria-labelledby="game-title">
          <p className="eyebrow"><span className="eyebrow-rule" /> A DETECTIVE MYSTERY</p>
          <h1 id="game-title">THE 11:47<br /><span>INCIDENT</span></h1>
          <p className="tagline">Every visitor left something behind.</p>
          <p className="teaser">
            An apparent accident. A room full of contradictions. Reconstruct the final night and uncover what really happened.
          </p>
          <ActionButton onClick={hasProgress ? onResume : onStart}>
            {hasProgress ? 'CONTINUE INVESTIGATION' : 'START INVESTIGATION'}
          </ActionButton>
          <p className="menu-note"><span className="status-dot" /> {hasProgress ? 'CASE FILE / PROGRESS SAVED' : 'A CASE FILE / 10—15 MINUTES'}</p>
        </section>

        <div className="scene-wrap">
          <div className="scene-index"><span>SCENE 01</span><span>THE APARTMENT</span></div>
          <CrimeScene />
          <div className="scene-coordinate">40° 43' N&nbsp; / &nbsp;73° 59' W</div>
        </div>
      </div>

      <footer className="incident-strip">
        <div className="incident-item">
          <span className="meta-label">INCIDENT TIME</span>
          <span className="meta-value">11:47 <small>PM</small></span>
        </div>
        <span className="strip-divider" />
        <div className="incident-item">
          <span className="meta-label">VICTIM IDENTIFIED</span>
          <span className="meta-value">DANIEL REEVES</span>
        </div>
        <div className="strip-classification">UNSOLVED <span>—</span> ACTIVE FILE</div>
      </footer>
    </main>
  )
}

function CaseBriefing({ onReturn, onEnterApartment }: { onReturn: () => void; onEnterApartment: () => void }) {
  return (
    <main className="screen briefing-screen">
      <header className="topbar">
        <span className="topbar-mark">NORTH / 47</span>
        <span className="case-id">CASE NO. 01147 <span className="case-divider">/</span> BRIEFING</span>
      </header>

      <div className="briefing-layout">
        <section className="briefing-heading" aria-labelledby="briefing-title">
          <p className="eyebrow"><span className="eyebrow-rule" /> INITIAL REPORT</p>
          <h1 id="briefing-title">THE<br /><span>CASE</span></h1>
          <div className="briefing-file-number">FILE 01147<br />NEW YORK CITY</div>
        </section>

        <section className="briefing-document" aria-label="Case briefing">
          <div className="document-topline">
            <span>DETECTIVE'S BRIEFING</span>
            <span>17 OCT / 23:47</span>
          </div>
          <div className="briefing-copy">
            <p>Daniel Reeves, a former investigative journalist, has been found dead in his apartment.</p>
            <p>The scene suggests an accident. However, several details do not fit the initial explanation.</p>
            <p>Daniel had recently begun investigating an incident from his past. Three people connected to that incident may know more than they have admitted.</p>
            <p>Your assignment is to examine the apartment, collect evidence and reconstruct the events of the night.</p>
            <p className="briefing-warning">Do not guess. Build a case that proves what happened.</p>
          </div>
          <div className="document-footer">
            <span><span className="status-dot status-dot--red" /> INVESTIGATION AUTHORIZED</span>
            <span>DETECTIVE / ACTIVE</span>
          </div>
          <div className="briefing-actions">
            <ActionButton onClick={onEnterApartment}>ENTER APARTMENT</ActionButton>
            <ActionButton onClick={onReturn} secondary>RETURN TO MAIN MENU</ActionButton>
          </div>
        </section>
      </div>

      <footer className="briefing-footer">
        <span>THE 11:47 INCIDENT</span>
        <span>CONFIDENTIAL / CASE MATERIAL</span>
      </footer>
    </main>
  )
}

function App() {
  const [screen, setScreen] = useState<Screen>('menu')
  const discoveredEvidenceCount = useInvestigationStore((state) => state.discoveredEvidence.length)
  const boardConnections = useInvestigationStore((state) => state.boardConnections)
  const timelineUnlocked = useInvestigationStore((state) => state.timelineUnlocked)
  const accusationSubmitted = useInvestigationStore((state) => state.accusation.submitted)
  const caseClosed = useInvestigationStore((state) => state.caseClosed)
  const hasProgress = useInvestigationStore((state) => (
    state.discoveredEvidence.length > 0
    || state.boardConnections.length > 0
    || state.timelineEvents.some((event) => event.placed || event.evidenceIds.length > 0)
    || state.timelineUnlocked
    || state.accusation.selectedSuspect !== null
    || state.accusation.selectedMotive !== null
    || state.accusation.selectedEvidence.length > 0
    || state.accusation.submitted
    || state.completedChapters.length > 0
    || state.caseClosed
  ))

  const completedDeductions = getUnlockedDeductions(boardConnections).length
  const canAccessTimeline = discoveredEvidenceCount === 8 && completedDeductions === 3
  const canAccessAccusation = canAccessTimeline && timelineUnlocked
  const canAccessRevelation = canAccessAccusation && accusationSubmitted

  function navigateToTimeline() {
    if (canAccessTimeline) setScreen('timeline')
  }

  function navigateToAccusation() {
    if (canAccessAccusation) setScreen('accusation')
  }

  function navigateToRevelation() {
    if (canAccessRevelation) setScreen('revelation')
  }

  function navigateToClosedCase() {
    if (!canAccessRevelation) return
    useInvestigationStore.getState().closeCase()
    if (useInvestigationStore.getState().caseClosed) setScreen('closed')
  }

  function resumeInvestigation() {
    if (caseClosed) setScreen('closed')
    else if (accusationSubmitted) setScreen('revelation')
    else if (timelineUnlocked) setScreen('accusation')
    else if (canAccessTimeline) setScreen('timeline')
    else setScreen('apartment')
  }

  function renderGuardedScreen(): Screen {
    if (screen === 'timeline' && !canAccessTimeline) return 'apartment'
    if (screen === 'accusation' && !canAccessAccusation) return canAccessTimeline ? 'timeline' : 'apartment'
    if (screen === 'revelation' && !canAccessRevelation) return canAccessAccusation ? 'accusation' : canAccessTimeline ? 'timeline' : 'apartment'
    if (screen === 'closed' && (!canAccessRevelation || !caseClosed)) return canAccessRevelation ? 'revelation' : canAccessAccusation ? 'accusation' : 'apartment'
    return screen
  }

  const activeScreen = renderGuardedScreen()

  return (
    <div className="app-shell">
      {activeScreen === 'menu' && (
        <MainMenu
          onStart={() => setScreen('briefing')}
          onResume={resumeInvestigation}
          hasProgress={hasProgress}
        />
      )}
      {activeScreen === 'briefing' && (
        <CaseBriefing
          onReturn={() => setScreen('menu')}
          onEnterApartment={() => setScreen('apartment')}
        />
      )}
      {activeScreen === 'apartment' && (
        <Suspense fallback={<main className="screen apartment-loading">OPENING APARTMENT</main>}>
          <ApartmentGame
            onReturn={() => setScreen('briefing')}
            onOpenTimeline={navigateToTimeline}
          />
        </Suspense>
      )}
      {activeScreen === 'timeline' && (
        <Suspense fallback={<main className="screen apartment-loading">OPENING CASE BOARD</main>}>
          <TimelineBoard onReturn={() => setScreen('apartment')} onOpenAccusation={navigateToAccusation} />
        </Suspense>
      )}
      {activeScreen === 'accusation' && (
        <Suspense fallback={<main className="screen apartment-loading">PREPARING FINAL REVIEW</main>}>
          <FinalAccusation onReturn={() => setScreen('timeline')} onContinue={navigateToRevelation} />
        </Suspense>
      )}
      {activeScreen === 'revelation' && (
        <Suspense fallback={<main className="screen apartment-loading">ASSEMBLING EVIDENCE</main>}>
          <RevelationChapter onReturnToAccusation={() => setScreen('accusation')} onCloseCase={navigateToClosedCase} />
        </Suspense>
      )}
      {activeScreen === 'closed' && (
        <Suspense fallback={<main className="screen apartment-loading">CLOSING CASE FILE</main>}>
          <CaseResolution onRestart={() => setScreen('menu')} />
        </Suspense>
      )}
    </div>
  )
}

export default App
