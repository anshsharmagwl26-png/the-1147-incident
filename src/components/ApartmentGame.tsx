import { ArrowLeft } from 'lucide-react'
import Phaser from 'phaser'
import { useEffect, useRef, useState } from 'react'
import { ApartmentScene, type ApartmentArea } from '../game/ApartmentScene'

let activeGame: Phaser.Game | undefined

type ApartmentGameProps = {
  onReturn: () => void
}

function ApartmentGame({ onReturn }: ApartmentGameProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [area, setArea] = useState<ApartmentArea>('ENTRY HALLWAY')

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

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

    return () => {
      game.events.off('apartment-area-change', setArea)
      if (activeGame === game) activeGame = undefined
      game.destroy(true)
    }
  }, [])

  return (
    <main className="screen apartment-screen" aria-label="Daniel's apartment">
      <header className="apartment-header">
        <div className="apartment-brand">
          <span className="topbar-mark">THE 11:47 INCIDENT</span>
          <span className="apartment-location">LOCATION: DANIEL'S APARTMENT</span>
        </div>
        <button className="apartment-return" type="button" onClick={onReturn}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>RETURN TO BRIEFING</span>
        </button>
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
        <span className="apartment-coordinate">REEVES RESIDENCE / NEW YORK CITY</span>
      </section>
    </main>
  )
}

export default ApartmentGame