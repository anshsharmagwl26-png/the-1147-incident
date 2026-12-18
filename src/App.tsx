import { lazy, Suspense, useState } from 'react'
import './App.css'

type Screen = 'menu' | 'briefing' | 'apartment' | 'timeline'
const ApartmentGame = lazy(() => import('./components/ApartmentGame'))
const TimelineBoard = lazy(() => import('./components/TimelineBoard'))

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

function MainMenu({ onStart }: { onStart: () => void }) {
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
          <ActionButton onClick={onStart}>START INVESTIGATION</ActionButton>
          <p className="menu-note"><span className="status-dot" /> A CASE FILE / 10—15 MINUTES</p>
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

  return (
    <div className="app-shell">
      {screen === 'menu' && <MainMenu onStart={() => setScreen('briefing')} />}
      {screen === 'briefing' && (
        <CaseBriefing
          onReturn={() => setScreen('menu')}
          onEnterApartment={() => setScreen('apartment')}
        />
      )}
      {screen === 'apartment' && (
        <Suspense fallback={<main className="screen apartment-loading">OPENING APARTMENT</main>}>
          <ApartmentGame
            onReturn={() => setScreen('briefing')}
            onOpenTimeline={() => setScreen('timeline')}
          />
        </Suspense>
      )}
      {screen === 'timeline' && (
        <Suspense fallback={<main className="screen apartment-loading">OPENING CASE BOARD</main>}>
          <TimelineBoard onReturn={() => setScreen('apartment')} />
        </Suspense>
      )}
    </div>
  )
}

export default App
