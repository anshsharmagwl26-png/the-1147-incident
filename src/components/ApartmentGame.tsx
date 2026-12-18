import { ArrowLeft, FileSearch } from 'lucide-react'
import Phaser from 'phaser'
import { useEffect, useRef, useState } from 'react'
import { ApartmentScene, type ApartmentArea } from '../game/ApartmentScene'
import { EVIDENCE_BY_ID, type EvidenceId } from '../data/evidence'
import { useInvestigationStore } from '../stores/investigationStore'
import EvidenceCollection from './EvidenceCollection'
import EvidenceInspection from './EvidenceInspection'

let activeGame: Phaser.Game | undefined

type ApartmentGameProps = {
  onReturn: () => void
  onOpenTimeline: () => void
}

function ApartmentGame({ onReturn, onOpenTimeline }: ApartmentGameProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [area, setArea] = useState<ApartmentArea>('ENTRY HALLWAY')
  const [nearbyEvidenceId, setNearbyEvidenceId] = useState<EvidenceId | null>(null)
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<EvidenceId | null>(null)
  const [collectionOpen, setCollectionOpen] = useState(false)
  const discoveredEvidence = useInvestigationStore((state) => state.discoveredEvidence)
  const discoverEvidence = useInvestigationStore((state) => state.discoverEvidence)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const handleEvidenceInspect = (id: EvidenceId) => {
      discoverEvidence(id)
      setCollectionOpen(false)
      setSelectedEvidenceId(id)
    }

    activeGame?.destroy(true)
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: host,
      backgroundColor: '#101719',
      physics: {
        default: 'arcade',
        arcade: { debug: false },
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 1280,
        height: 720,
      },
      render: {
        antialias: true,
        pixelArt: false,
        roundPixels: true,
      },
      scene: [ApartmentScene],
    })
    activeGame = game
    game.events.on('apartment-area-change', setArea)
    game.events.on('evidence-nearby', setNearbyEvidenceId)
    game.events.on('evidence-inspect', handleEvidenceInspect)

    return () => {
      game.events.off('apartment-area-change', setArea)
      game.events.off('evidence-nearby', setNearbyEvidenceId)
      game.events.off('evidence-inspect', handleEvidenceInspect)
      if (activeGame === game) activeGame = undefined
      game.destroy(true)
    }
  }, [discoverEvidence])

  function closeInspection() {
    setSelectedEvidenceId(null)
    activeGame?.events.emit('evidence-inspection-close')
  }

  function openCollection() {
    setCollectionOpen(true)
    activeGame?.events.emit('evidence-inspection-open')
  }

  function closeCollection() {
    setCollectionOpen(false)
    activeGame?.events.emit('evidence-inspection-close')
  }

  function reviewEvidence(id: EvidenceId) {
    setCollectionOpen(false)
    setSelectedEvidenceId(id)
  }

  return (
    <main className="screen apartment-screen" aria-label="Daniel's apartment">
      <header className="apartment-header">
        <div className="apartment-brand">
          <span className="topbar-mark">THE 11:47 INCIDENT</span>
          <span className="apartment-location">LOCATION: DANIEL'S APARTMENT</span>
        </div>
        <div className="apartment-header-actions">
          <button className="evidence-register-button" type="button" onClick={openCollection}>
            <FileSearch size={16} aria-hidden="true" />
            <span>EVIDENCE COLLECTED: {discoveredEvidence.length}/{8}</span>
          </button>
          <button className="apartment-return" type="button" onClick={onReturn}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>RETURN TO BRIEFING</span>
          </button>
        </div>
      </header>

      <section className="apartment-viewport" aria-label="Apartment exploration game">
        <div className="apartment-canvas-host" ref={hostRef} />
        <div className="apartment-hud apartment-hud--top" aria-live="polite">
          <span className="hud-label">CURRENT AREA</span>
          <span className="hud-area">{area}</span>
        </div>
        <div className="apartment-hud apartment-hud--bottom">
          <span>MOVE</span>
          <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>
          <span className="hud-or">OR</span>
          <span className="arrow-keys" aria-label="Arrow keys">↑ ← ↓ →</span>
        </div>
        {nearbyEvidenceId && !selectedEvidenceId && !collectionOpen && (
          <div className="evidence-prompt" role="status">
            <span className="evidence-prompt-name">{EVIDENCE_BY_ID[nearbyEvidenceId].title}</span>
            <span className="evidence-prompt-key"><kbd>E</kbd> — INSPECT</span>
          </div>
        )}
        <span className="apartment-coordinate">REEVES RESIDENCE / NEW YORK CITY</span>
      </section>
      {selectedEvidenceId && (
        <EvidenceInspection
          evidence={EVIDENCE_BY_ID[selectedEvidenceId]}
          discovered={discoveredEvidence.includes(selectedEvidenceId)}
          onClose={closeInspection}
        />
      )}
      {collectionOpen && (
        <EvidenceCollection
          discoveredIds={discoveredEvidence}
          onReview={reviewEvidence}
          onClose={closeCollection}
          onOpenTimeline={onOpenTimeline}
        />
      )}
    </main>
  )
}

export default ApartmentGame